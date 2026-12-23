-- Endurecimento (auditoria de segurança de dez/2026, 2ª rodada):
--  1. cadastro: confere o plano antes do celular e nunca altera um cliente que já existe;
--  2. auditoria: o dono não lê o navegador nem o IP (hash) gravados, e o hash só entra no formato certo;
--  3. envios: a decisão de mandar e o registro viram um passo só (dois envios ao mesmo tempo não passam do limite);
--  4. dois cliques em "desfazer"/"remover" uma visita não tiram dois selos;
--  5. remover lançamento de pousada não corre junto com o fechamento do mês;
--  6. permissões que sobraram do padrão do Supabase.
-- As funções mantêm nome e parâmetros: pode ser aplicada antes da nova versão do site.

-- ---------------------------------------------------------------------------
-- 1. Cadastro
-- ---------------------------------------------------------------------------
create or replace function public.cadastrar_cliente(
  p_slug text,
  p_nome text,
  p_telefone text,
  p_plano text,
  p_ip_hash text,
  p_aceita_novidades boolean default false
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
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
end $$;

-- ---------------------------------------------------------------------------
-- 2. Auditoria: navegador e IP (hash) só para o servidor. Sem ler os valores dos outros,
--    o dono não consegue copiá-los para as próprias operações chamando a API direto.
-- ---------------------------------------------------------------------------
revoke select on public.auditoria from authenticated;
grant select (id, estabelecimento_id, user_id, acao, alvo_tipo, alvo_id, antes, depois, criado_em) on public.auditoria to authenticated;

create or replace function public._auditar(
  p_estab uuid, p_acao text, p_alvo_tipo text, p_alvo_id text, p_antes jsonb, p_depois jsonb,
  p_user_agent text, p_ip_hash text
) returns void
language sql security definer set search_path = '' as $$
  insert into public.auditoria (estabelecimento_id, user_id, acao, alvo_tipo, alvo_id, antes, depois, user_agent, ip_hash)
  values (p_estab, (select auth.uid()), p_acao, p_alvo_tipo, p_alvo_id,
          -- a auditoria não pode ser apagada: texto gigante mandado direto ao banco não fica guardado
          case when octet_length(p_antes::text) > 8000 then '{"cortado": true}'::jsonb else p_antes end,
          case when octet_length(p_depois::text) > 8000 then '{"cortado": true}'::jsonb else p_depois end,
          left(p_user_agent, 300),
          -- formato do hash gravado pelo servidor (src/lib/auditoria.ts); qualquer outra coisa não entra
          case when p_ip_hash ~ '^[0-9a-f]{32}$' then p_ip_hash end)
$$;

-- ---------------------------------------------------------------------------
-- 3. Envio de mensagens: trava o cliente, confere a regra e registra, tudo no mesmo passo.
--    Devolve null (pode enviar, já registrado) ou o motivo do pulo.
-- ---------------------------------------------------------------------------
create function public.reservar_envio(
  p_estab uuid, p_cliente uuid, p_origem text, p_texto text,
  p_campanha uuid default null, p_automacao text default null, p_canais text[] default '{}'
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes;
  v_max int;
  v_motivo text;
begin
  select max_personalizadas_semana into v_max from public.estabelecimentos where id = p_estab and ativo;
  if not found then return 'inativo'; end if;
  select * into c from public.clientes
  where id = p_cliente and estabelecimento_id = p_estab and anonimizado_em is null
  for no key update;
  if not found then return 'cliente não encontrado'; end if;

  if p_origem = 'personalizada' or p_automacao = 'sentimos_falta' then
    -- novidade/promoção: o cliente pode ter desligado enquanto o envio rodava
    if c.novidades_aceitas_em is null then return 'novidades desligadas'; end if;
  end if;

  if p_origem = 'personalizada' then
    if (select count(*) from public.envios e
        where e.cliente_id = c.id and e.origem = 'personalizada' and e.status = 'enviado'
          and e.criado_em > now() - interval '7 days') >= v_max then
      v_motivo := format('limite de %s por semana', v_max);
      insert into public.envios (estabelecimento_id, cliente_id, campanha_id, origem, texto, ciclo, status, motivo)
      values (p_estab, c.id, p_campanha, p_origem, p_texto, c.ciclo, 'pulado', v_motivo);
      return v_motivo;
    end if;
  elsif exists (
    select 1 from public.envios e
    where e.cliente_id = c.id and e.automacao_tipo = p_automacao and e.status = 'enviado'
      and case p_automacao
        when 'sentimos_falta' then e.criado_em > coalesce(c.ultima_visita_em, c.criado_em)
        when 'recompensa_esquecida' then e.criado_em > c.recompensa_desde
        else e.ciclo = c.ciclo
      end
  ) then
    return 'já enviada';
  end if;

  insert into public.envios (estabelecimento_id, cliente_id, campanha_id, automacao_tipo, origem, texto, ciclo, status, canais)
  values (p_estab, c.id, p_campanha, p_automacao, p_origem, p_texto, c.ciclo, 'enviado', p_canais);
  return null;
end $$;
revoke all on function public.reservar_envio(uuid, uuid, text, text, uuid, text, text[]) from public, anon, authenticated;
grant execute on function public.reservar_envio(uuid, uuid, text, text, uuid, text, text[]) to service_role;

-- ---------------------------------------------------------------------------
-- 4. Desfazer/remover visita: confere de novo depois da trava do cliente
-- ---------------------------------------------------------------------------
create or replace function public.desfazer_visita(p_visita uuid, p_user_agent text default null, p_ip_hash text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v public.visitas;
  c public.clientes;
  v_meta int;
  v_evento uuid;
begin
  select * into v from public.visitas where id = p_visita and estabelecimento_id = public.meu_estabelecimento();
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;
  c := public._cliente_para_operar(v.cliente_id);
  -- outro clique pode ter desfeito esta visita enquanto esperava a trava
  select * into v from public.visitas where id = p_visita;
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;
  if v.criado_em < now() - interval '10 minutes' or v.ciclo < c.ciclo then
    perform public._erro('expirado', 'Não dá mais para desfazer esta visita');
  end if;
  v_meta := public._meta_do_plano(c.estabelecimento_id, c.plano_tipo);

  update public.visitas set desfeita_em = now() where id = v.id;
  update public.clientes set ultima_visita_em = (
    select max(criado_em) from public.visitas where cliente_id = c.id and desfeita_em is null
  ) where id = c.id;

  if v.gerou_carimbo and c.carimbos_atuais > 0 then
    select id into v_evento from public.eventos_carimbo where visita_id = v.id and tipo = 'visita';
    insert into public.eventos_carimbo (estabelecimento_id, cliente_id, tipo, delta, saldo_apos, ciclo, visita_id, evento_desfeito_id, criado_por)
    values (c.estabelecimento_id, c.id, 'desfazer', -1, c.carimbos_atuais - 1, c.ciclo, v.id, v_evento, (select auth.uid()));
    perform public._aplicar_saldo(c, c.carimbos_atuais - 1, v_meta);
  end if;

  perform public._auditar(c.estabelecimento_id, 'visita.desfazer', 'visita', v.id::text,
    jsonb_build_object('valor_centavos', v.valor_centavos, 'gerou_carimbo', v.gerou_carimbo), null, p_user_agent, p_ip_hash);
  return public._estado(c.id);
end $$;

create or replace function public.remover_visita(p_visita uuid, p_user_agent text default null, p_ip_hash text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v public.visitas;
  c public.clientes;
  v_meta int;
  v_evento uuid;
  v_delta int := 0;
  v_aviso text := null;
begin
  select * into v from public.visitas where id = p_visita and estabelecimento_id = public.meu_estabelecimento();
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;
  c := public._cliente_para_operar(v.cliente_id);
  -- outro clique pode ter desfeito esta visita enquanto esperava a trava
  select * into v from public.visitas where id = p_visita;
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;
  v_meta := public._meta_do_plano(c.estabelecimento_id, c.plano_tipo);

  update public.visitas set desfeita_em = now() where id = v.id;
  update public.clientes set ultima_visita_em = (
    select max(criado_em) from public.visitas where cliente_id = c.id and desfeita_em is null
  ) where id = c.id;

  if v.gerou_carimbo then
    if v.ciclo < c.ciclo then
      v_aviso := 'resgate_posterior';
    elsif c.carimbos_atuais > 0 then
      select id into v_evento from public.eventos_carimbo where visita_id = v.id and tipo = 'visita';
      insert into public.eventos_carimbo (estabelecimento_id, cliente_id, tipo, delta, saldo_apos, ciclo, visita_id, evento_desfeito_id, motivo, criado_por)
      values (c.estabelecimento_id, c.id, 'desfazer', -1, c.carimbos_atuais - 1, c.ciclo, v.id, v_evento, 'visita removida', (select auth.uid()));
      perform public._aplicar_saldo(c, c.carimbos_atuais - 1, v_meta);
      v_delta := -1;
    end if;
  end if;

  perform public._auditar(c.estabelecimento_id, 'visita.remover', 'visita', v.id::text,
    jsonb_build_object('valor_centavos', v.valor_centavos, 'gerou_carimbo', v.gerou_carimbo, 'criado_em', v.criado_em),
    jsonb_build_object('carimbo_removido', v_delta = -1), p_user_agent, p_ip_hash);
  return public._estado(c.id, jsonb_build_object('delta', v_delta, 'aviso', v_aviso));
end $$;

create or replace function public.remover_visita_pontos(p_visita uuid, p_user_agent text default null, p_ip_hash text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v public.visitas;
  c public.clientes;
  v_tirar int;
  v_aviso text := null;
begin
  select * into v from public.visitas where id = p_visita and estabelecimento_id = public.meu_estabelecimento();
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;
  c := public._cliente_pontos(v.cliente_id);
  -- outro clique pode ter desfeito esta visita enquanto esperava a trava
  select * into v from public.visitas where id = p_visita;
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;

  update public.visitas set desfeita_em = now() where id = v.id;
  update public.clientes set ultima_visita_em = (
    select max(criado_em) from public.visitas where cliente_id = c.id and desfeita_em is null
  ) where id = c.id;

  v_tirar := least(v.pontos, c.saldo);
  if v_tirar < v.pontos then v_aviso := 'pontos_usados'; end if;
  if v_tirar > 0 then
    perform public._lancar_pontos(c, 'desfazer', -v_tirar, v.id, null, null, 'visita removida',
      jsonb_build_object('pontos_visita', v.pontos, 'aviso', v_aviso));
  end if;

  perform public._auditar(c.estabelecimento_id, 'visita.remover', 'visita', v.id::text,
    jsonb_build_object('valor_centavos', v.valor_centavos, 'pontos', v.pontos, 'criado_em', v.criado_em),
    jsonb_build_object('pontos_retirados', v_tirar), p_user_agent, p_ip_hash);
  return public._estado_pontos(c.id, jsonb_build_object('delta', -v_tirar, 'aviso', v_aviso));
end $$;

create or replace function public.editar_visita(
  p_visita uuid, p_valor_centavos int, p_descricao text, p_user_agent text default null, p_ip_hash text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v public.visitas;
  c public.clientes;
  v_meta int;
  v_minimo int;
  v_atinge boolean;
  v_gerou boolean;
  v_delta int := 0;
  v_aviso text := null;
begin
  select * into v from public.visitas where id = p_visita and estabelecimento_id = public.meu_estabelecimento();
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;
  c := public._cliente_para_operar(v.cliente_id);
  select * into v from public.visitas where id = p_visita for update;
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;
  if p_valor_centavos is null or p_valor_centavos < 0 or p_valor_centavos > 100000000 then
    perform public._erro('valor_invalido', 'Valor inválido');
  end if;

  v_meta := public._meta_do_plano(c.estabelecimento_id, c.plano_tipo);
  v_minimo := (select gasto_minimo_centavos from public.estabelecimentos where id = c.estabelecimento_id);
  v_atinge := p_valor_centavos >= v_minimo;
  v_gerou := v.gerou_carimbo;

  if v_atinge <> v.gerou_carimbo then
    if v.ciclo < c.ciclo then
      v_aviso := 'resgate_posterior';            -- já houve resgate depois: só corrige o valor
    elsif v_atinge and c.carimbos_atuais >= v_meta then
      v_aviso := 'cartao_cheio';                 -- passaria do máximo: não ganha carimbo
    elsif v_atinge then
      v_delta := 1;
      v_gerou := true;
    elsif c.carimbos_atuais > 0 then
      v_delta := -1;
      v_gerou := false;
    else
      v_gerou := false;                          -- carimbo já tinha sido removido manualmente
    end if;
  end if;

  update public.visitas set
    valor_centavos = p_valor_centavos,
    descricao = nullif(btrim(p_descricao), ''),
    gerou_carimbo = v_gerou,
    editado_em = now()
  where id = v.id;

  insert into public.eventos_carimbo (estabelecimento_id, cliente_id, tipo, delta, saldo_apos, ciclo, visita_id, dados, criado_por)
  values (c.estabelecimento_id, c.id, 'ajuste_edicao', v_delta, c.carimbos_atuais + v_delta, c.ciclo, v.id,
          jsonb_build_object('valor_antigo', v.valor_centavos, 'valor_novo', p_valor_centavos,
                             'descricao_antiga', v.descricao, 'descricao_nova', nullif(btrim(p_descricao), ''),
                             'aviso', v_aviso),
          (select auth.uid()));
  if v_delta <> 0 then
    perform public._aplicar_saldo(c, c.carimbos_atuais + v_delta, v_meta);
  end if;

  perform public._auditar(c.estabelecimento_id, 'visita.editar', 'visita', v.id::text,
    jsonb_build_object('valor_centavos', v.valor_centavos, 'descricao', v.descricao, 'gerou_carimbo', v.gerou_carimbo),
    jsonb_build_object('valor_centavos', p_valor_centavos, 'descricao', p_descricao, 'gerou_carimbo', v_gerou),
    p_user_agent, p_ip_hash);

  return public._estado(c.id, jsonb_build_object('delta', v_delta, 'aviso', v_aviso));
end $$;

create or replace function public.editar_visita_pontos(
  p_visita uuid, p_valor_centavos int, p_descricao text, p_user_agent text default null, p_ip_hash text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v public.visitas;
  c public.clientes;
  v_novos int;
  v_delta int;
  v_aviso text := null;
begin
  select * into v from public.visitas where id = p_visita and estabelecimento_id = public.meu_estabelecimento();
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;
  c := public._cliente_pontos(v.cliente_id);
  select * into v from public.visitas where id = p_visita for update;
  if not found or v.desfeita_em is not null then
    perform public._erro('nao_encontrado', 'Visita não encontrada');
  end if;
  if p_valor_centavos is null or p_valor_centavos < 0 or p_valor_centavos > 100000000 then
    perform public._erro('valor_invalido', 'Valor inválido');
  end if;

  v_novos := public._pontos_da_visita(c.estabelecimento_id, p_valor_centavos);
  v_delta := v_novos - v.pontos;
  if v_delta < 0 and c.saldo + v_delta < 0 then
    v_aviso := 'pontos_usados';     -- parte já foi trocada: tira só o que ainda há
    v_delta := -c.saldo;
  end if;

  update public.visitas set
    valor_centavos = p_valor_centavos,
    descricao = nullif(btrim(p_descricao), ''),
    pontos = v_novos,
    editado_em = now()
  where id = v.id;

  if v_delta <> 0 or v_aviso is not null then
    perform public._lancar_pontos(c, 'ajuste_edicao', v_delta, v.id, null, null, null,
      jsonb_build_object('valor_antigo', v.valor_centavos, 'valor_novo', p_valor_centavos,
                         'pontos_antigos', v.pontos, 'pontos_novos', v_novos, 'aviso', v_aviso));
  end if;

  perform public._auditar(c.estabelecimento_id, 'visita.editar', 'visita', v.id::text,
    jsonb_build_object('valor_centavos', v.valor_centavos, 'descricao', v.descricao, 'pontos', v.pontos),
    jsonb_build_object('valor_centavos', p_valor_centavos, 'descricao', p_descricao, 'pontos', v_novos),
    p_user_agent, p_ip_hash);
  return public._estado_pontos(c.id, jsonb_build_object('delta', v_delta, 'aviso', v_aviso));
end $$;

-- ---------------------------------------------------------------------------
-- 5. Pousadas parceiras: remover lançamento espera o fechamento do mês (mesma trava de marcar_mes_pago)
-- ---------------------------------------------------------------------------
create or replace function public.remover_gasto_parceiro(p_gasto uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_estab uuid := public._estab_parceiros();
  v_gasto public.gastos_parceiros;
begin
  perform 1 from public.parceiros
  where estabelecimento_id = v_estab and id = (select parceiro_id from public.gastos_parceiros where id = p_gasto)
  for update;
  select * into v_gasto from public.gastos_parceiros
  where id = p_gasto and estabelecimento_id = v_estab and removido_em is null for update;
  if not found then
    perform public._erro('nao_encontrado', 'Lançamento não encontrado');
  end if;
  if exists (select 1 from public.pagamentos_parceiros
             where parceiro_id = v_gasto.parceiro_id and mes = public._mes_sp(v_gasto.criado_em)) then
    perform public._erro('mes_pago', 'O mês deste lançamento já foi pago');
  end if;
  update public.gastos_parceiros set removido_em = now(), removido_por = (select auth.uid())
  where id = v_gasto.id;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Permissões que sobraram do padrão do Supabase (não são usadas pela API)
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  for t in select c.relname from pg_catalog.pg_class c
           join pg_catalog.pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t);
  end loop;
end $$;
revoke all on public.push_inscricoes, public.selos_dados, public.eventos_saldo from anon;
revoke all on sequence public.auditoria_id_seq from anon, authenticated;
