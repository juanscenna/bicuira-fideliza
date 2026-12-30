-- Limites dos planos (docs/PLANOS-SAAS.md). Casa sem plano (acordo antigo) não tem limite nenhum.

alter table public.estabelecimentos
  add column limite_passou_em timestamptz, -- desde quando há mais clientes ativos do que o plano inclui
  add column plano_novo text check (plano_novo in ('gratis', 'essencial', 'profissional')),
  add column plano_muda_em timestamptz,    -- quando plano_novo passa a valer (descer é no mês seguinte)
  add column plano_visto text,             -- último plano já refletido nos cartões salvos (tarefa agendada)
  add constraint estabelecimentos_plano_novo_data check ((plano_novo is null) = (plano_muda_em is null));

/** Plano que vale agora: no teste, o Profissional. Igual a planoAtual() em src/temas/editavel/visual.ts. */
create function public.plano_atual(e public.estabelecimentos) returns text
language sql stable set search_path = '' as $$
  select case when e.plano is not null and e.teste_ate > now() then 'profissional' else e.plano end
$$;

/** Clientes ativos que cada plano inclui. Igual a LIMITE_CLIENTES em src/lib/dominio/planos.ts. */
create function public.limite_de_clientes(p_plano text) returns integer
language sql immutable set search_path = '' as $$
  select case p_plano when 'gratis' then 50 when 'essencial' then 300 when 'profissional' then 2000 end
$$;

/** Cliente ativo: pelo menos uma visita nos últimos 90 dias. */
create function public.clientes_ativos(p_estab uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.clientes
  where estabelecimento_id = p_estab and anonimizado_em is null and ultima_visita_em > now() - interval '90 days'
$$;

/** Recebe clientes novos? Só para de receber 15 dias depois de passar do limite. Quem já tem cartão segue normal. */
create function public.aceita_clientes(p_estab uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    e.plano is null or e.limite_passou_em is null or e.limite_passou_em > now() - interval '15 days'
    or public.clientes_ativos(e.id) < public.limite_de_clientes(public.plano_atual(e)), true)
  from public.estabelecimentos e where e.id = p_estab
$$;

/**
 * Tarefa agendada: aplica a troca de plano marcada, começa ou zera a contagem dos 15 dias e devolve as casas em que
 * o plano mudou (inclusive por fim do teste), para atualizar os cartões salvos no Wallet.
 */
create function public.conferir_planos() returns setof uuid
language plpgsql security definer set search_path = '' as $$
begin
  update public.estabelecimentos set plano = plano_novo, plano_novo = null, plano_muda_em = null
  where plano_muda_em <= now();

  update public.estabelecimentos e set limite_passou_em = case when c.ativos > c.limite then now() end
  from (
    select x.id, public.clientes_ativos(x.id) as ativos, public.limite_de_clientes(public.plano_atual(x)) as limite
    from public.estabelecimentos x where x.plano is not null
  ) c
  where e.id = c.id and ((e.limite_passou_em is null and c.ativos > c.limite) or (e.limite_passou_em is not null and c.ativos < c.limite));

  return query
  update public.estabelecimentos e set plano_visto = public.plano_atual(e)
  where e.plano_visto is distinct from public.plano_atual(e) returning e.id;
end $$;

revoke all on function public.plano_atual(public.estabelecimentos), public.clientes_ativos(uuid), public.aceita_clientes(uuid), public.conferir_planos() from public, anon, authenticated;
grant execute on function public.plano_atual(public.estabelecimentos), public.clientes_ativos(uuid), public.aceita_clientes(uuid), public.conferir_planos() to service_role;

-- Cadastro do cliente: respeita o limite e só separa morador de turista quando o plano inclui.
CREATE OR REPLACE FUNCTION public.cadastrar_cliente(p_slug text, p_nome text, p_telefone text, p_plano text, p_ip_hash text, p_aceita_novidades boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_estab public.estabelecimentos;
  v_planos_ativos text[];
  v_plano text;
  v_cliente public.clientes;
begin
  select * into v_estab from public.estabelecimentos where slug = p_slug;
  if not found then
    return jsonb_build_object('status', 'nao_encontrado');
  end if;
  if not v_estab.ativo then
    return jsonb_build_object('status', 'inativo');
  end if;

  -- o plano vem primeiro: um plano inválido responde igual para qualquer celular (não dá para testar quem é cliente)
  select array_agg(tipo order by tipo) into v_planos_ativos
  from public.planos where estabelecimento_id = v_estab.id and ativo;

  -- separar morador e turista é do Profissional; nos outros, todo cliente novo entra na regra única.
  -- Quem já era turista continua na regra dele.
  if array_length(v_planos_ativos, 1) = 2 and public.plano_atual(v_estab) in ('gratis', 'essencial') then
    v_planos_ativos := array['morador'];
  end if;

  -- um só plano ativo: a pergunta nem aparece, usa esse
  if array_length(v_planos_ativos, 1) = 1 then
    v_plano := v_planos_ativos[1];
  elsif p_plano = any (v_planos_ativos) then
    v_plano := p_plano;
  else
    return jsonb_build_object('status', 'plano_invalido');
  end if;

  -- já tem cartão? devolve o mesmo, sem mudar nada: quem pede ainda não provou que é o dono do cartão
  -- (o site confere o primeiro nome depois; ligar novidades só acontece após essa conferência)
  select * into v_cliente from public.clientes
  where estabelecimento_id = v_estab.id and telefone = p_telefone and anonimizado_em is null;
  if found then
    return jsonb_build_object('status', 'existente', 'token', v_cliente.token_cartao, 'codigo', v_cliente.codigo);
  end if;

  if not public.aceita_clientes(v_estab.id) then
    return jsonb_build_object('status', 'limite');
  end if;

  begin
    insert into public.clientes (estabelecimento_id, nome, telefone, codigo, plano_tipo, novidades_aceitas_em)
    values (v_estab.id, btrim(p_nome), p_telefone, public.gerar_codigo_cartao(v_estab.id), v_plano,
            case when coalesce(p_aceita_novidades, false) then now() end)
    returning * into v_cliente;
  exception when unique_violation then
    -- dois envios ao mesmo tempo com o mesmo telefone: devolve o que ficou gravado
    select * into v_cliente from public.clientes
    where estabelecimento_id = v_estab.id and telefone = p_telefone and anonimizado_em is null;
    if found then
      return jsonb_build_object('status', 'existente', 'token', v_cliente.token_cartao, 'codigo', v_cliente.codigo);
    end if;
    raise;
  end;

  insert into public.passes (estabelecimento_id, cliente_id) values (v_estab.id, v_cliente.id);
  insert into public.consentimentos (estabelecimento_id, cliente_id, versao_texto, ip_hash, novidades)
  values (v_estab.id, v_cliente.id, v_estab.versao_politica, p_ip_hash, coalesce(p_aceita_novidades, false));
  insert into public.auditoria (estabelecimento_id, acao, alvo_tipo, alvo_id, depois, ip_hash)
  values (v_estab.id, 'cliente.cadastro', 'cliente', v_cliente.id::text,
          jsonb_build_object('codigo', v_cliente.codigo, 'plano', v_plano, 'novidades', coalesce(p_aceita_novidades, false)), p_ip_hash);

  return jsonb_build_object('status', 'criado', 'token', v_cliente.token_cartao, 'codigo', v_cliente.codigo);
end $function$

;
