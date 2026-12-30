-- Editor do cartão, passo das regras (docs/EDITOR-CARTAO.md).
-- 1. Regra nova de selos vale no próximo cartão: quem está juntando termina na antiga.
-- 2. Prêmio de pontos mais caro (ou retirado) só vale 30 dias depois; novo ou mais barato, na hora.
-- 3. Visual e regras publicados juntos, numa transação só.

alter table public.estabelecimentos
  add column if not exists regras_rascunho jsonb check (regras_rascunho is null or jsonb_typeof(regras_rascunho) = 'object');

alter table public.estabelecimentos drop constraint if exists estabelecimentos_tipo_negocio_check;
alter table public.estabelecimentos
  add constraint estabelecimentos_tipo_negocio_check
  check (tipo_negocio in ('restaurante', 'cafe', 'bar', 'pousada', 'sorveteria', 'beleza', 'loja'));

-- ---------------------------------------------------------------------------
-- Regra antiga guardada no cliente que já tem selos (vazio = regra atual da casa)
-- ---------------------------------------------------------------------------
alter table public.clientes
  add column if not exists regra_meta int check (regra_meta between 1 and 30),
  add column if not exists regra_recompensa text;
-- a leitura de clientes é liberada coluna por coluna (o link secreto do cartão fica de fora)
grant select (regra_meta, regra_recompensa) on public.clientes to authenticated;

create or replace function public._guardar_regra_antiga() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.clientes set regra_meta = old.carimbos_meta, regra_recompensa = old.recompensa_texto
  where estabelecimento_id = new.estabelecimento_id and plano_tipo = new.tipo
    and carimbos_atuais > 0 and regra_meta is null;
  return new;
end $$;

drop trigger if exists planos_regra_antiga on public.planos;
create trigger planos_regra_antiga after update on public.planos for each row
  when (old.carimbos_meta is distinct from new.carimbos_meta or old.recompensa_texto is distinct from new.recompensa_texto)
  execute function public._guardar_regra_antiga();

-- cartão recomeçou ou o cliente mudou de grupo: passa para a regra atual
create or replace function public._soltar_regra_antiga() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.carimbos_atuais = 0 or new.plano_tipo <> old.plano_tipo then
    new.regra_meta := null;
    new.regra_recompensa := null;
  end if;
  return new;
end $$;

drop trigger if exists clientes_soltar_regra on public.clientes;
create trigger clientes_soltar_regra before update of carimbos_atuais, plano_tipo on public.clientes for each row
  when (old.regra_meta is not null) execute function public._soltar_regra_antiga();

-- Todas as operações passam a olhar primeiro a regra do cliente. O resto de cada função fica igual,
-- por isso a troca é feita no texto dela; se alguma não estiver como esperado, a migration para aqui.
do $$
declare
  f text;
  v_def text;
  c_antes constant text := 'public._meta_do_plano(c.estabelecimento_id, c.plano_tipo)';
begin
  foreach f in array array['registrar_visita', 'editar_visita', 'desfazer_visita', 'remover_visita',
                           'ajustar_carimbos', 'desfazer_ajuste', 'resgatar', 'trocar_plano'] loop
    select pg_get_functiondef(p.oid) into strict v_def
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = f;
    continue when v_def like '%c.regra_meta%';
    if v_def not like '%' || c_antes || '%' then
      raise exception 'Função % diferente do esperado: nada foi alterado', f;
    end if;
    v_def := replace(v_def, c_antes, 'coalesce(c.regra_meta, ' || c_antes || ')');
    if f = 'resgatar' then
      if v_def not like '%text := (select recompensa_texto from %' then
        raise exception 'Função resgatar diferente do esperado: nada foi alterado';
      end if;
      v_def := replace(v_def, 'text := (select recompensa_texto from ', 'text := coalesce(c.regra_recompensa, (select recompensa_texto from ');
      v_def := replace(v_def, 'and tipo = c.plano_tipo);', 'and tipo = c.plano_tipo));');
    end if;
    execute v_def;
  end loop;
end $$;

create or replace function public._estado(p_cliente uuid, p_extra jsonb default '{}'::jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'cliente_id', c.id,
    'nome', c.nome,
    'carimbos', c.carimbos_atuais,
    'meta', coalesce(c.regra_meta, p.carimbos_meta),
    'recompensa', coalesce(c.regra_recompensa, p.recompensa_texto),
    'recompensa_disponivel', c.carimbos_atuais >= coalesce(c.regra_meta, p.carimbos_meta),
    'plano', c.plano_tipo
  ) || p_extra
  from public.clientes c
  join public.planos p on p.estabelecimento_id = c.estabelecimento_id and p.tipo = c.plano_tipo
  where c.id = p_cliente
$$;

create or replace view public.clientes_resumo with (security_invoker = true) as
select
  c.id,
  c.estabelecimento_id,
  c.nome,
  c.telefone,
  c.codigo,
  c.plano_tipo,
  c.carimbos_atuais,
  coalesce(c.regra_meta, p.carimbos_meta) as meta,
  coalesce(c.regra_recompensa, p.recompensa_texto) as recompensa,
  case when e.modelo = 'pontos'
    then c.saldo >= coalesce((select min(pr.pontos) from public.premios pr where pr.estabelecimento_id = c.estabelecimento_id and pr.ativo), 2147483647)
    else c.carimbos_atuais >= coalesce(c.regra_meta, p.carimbos_meta)
  end as recompensa_disponivel,
  c.recompensa_desde,
  c.criado_em,
  c.ultima_visita_em,
  coalesce(c.ultima_visita_em, c.criado_em) < now() - make_interval(days => e.dias_inatividade) as inativo,
  coalesce(v.total_visitas, 0) as total_visitas,
  coalesce(v.total_gasto_centavos, 0) as total_gasto_centavos,
  c.novidades_aceitas_em is not null as aceita_novidades,
  c.saldo,
  e.modelo
from public.clientes c
join public.estabelecimentos e on e.id = c.estabelecimento_id
join public.planos p on p.estabelecimento_id = c.estabelecimento_id and p.tipo = c.plano_tipo
left join lateral (
  select count(*)::int as total_visitas, sum(valor_centavos)::bigint as total_gasto_centavos
  from public.visitas where cliente_id = c.id and desfeita_em is null
) v on true
where c.anonimizado_em is null;

revoke all on public.clientes_resumo from anon, authenticated;
grant select on public.clientes_resumo to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Pontos: mudança de prêmio com data (pontos_novo vazio = o prêmio sai da lista)
-- ---------------------------------------------------------------------------
alter table public.premios
  add column if not exists mudanca_em timestamptz,
  add column if not exists pontos_novo int check (pontos_novo between 1 and 1000000);

/* chamada pela tarefa agendada; devolve as casas que mudaram, para atualizar os cartões */
create or replace function public.aplicar_premios_agendados() returns setof uuid
language plpgsql security definer set search_path = '' as $$
begin
  return query
  with vencidos as (
    select p.id, p.estabelecimento_id, p.pontos_novo from public.premios p where p.mudanca_em <= now() for update
  ), mudou as (
    update public.premios p set pontos = v.pontos_novo, pontos_novo = null, mudanca_em = null
    from vencidos v where p.id = v.id and v.pontos_novo is not null
  ), saiu as (
    delete from public.premios p using vencidos v where p.id = v.id and v.pontos_novo is null
  )
  select distinct v.estabelecimento_id from vencidos v;
end $$;

-- ---------------------------------------------------------------------------
-- Publicar: visual e regras juntos. O servidor já conferiu os campos e o plano.
-- p_regras: {tipo_negocio, modelo, gasto_minimo_centavos, pontos_por_real,
--            planos: {morador|turista: {ativo, meta, recompensa}}, premios: [{id?, nome, pontos}]}
-- ---------------------------------------------------------------------------
create or replace function public.publicar_cartao(p_estab uuid, p_visual jsonb, p_regras jsonb, p_trocar_modelo boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.estabelecimentos;
  v_tem_clientes boolean;
  v_tipo text := p_regras->>'tipo_negocio';
  v_plano record;
  v_pedido record;
  v_atual public.premios;
  v_ficam uuid[] := '{}';
  c_prazo constant interval := interval '30 days';
begin
  select * into e from public.estabelecimentos where id = p_estab for update;
  if not found then
    perform public._erro('nao_encontrado', 'Estabelecimento não encontrado');
  end if;
  v_tem_clientes := exists (select 1 from public.clientes where estabelecimento_id = p_estab and anonimizado_em is null);
  if v_tem_clientes and e.modelo <> p_regras->>'modelo' and not p_trocar_modelo then
    perform public._erro('modelo_preso', 'Com clientes cadastrados, só a Bicuíra troca entre selos e pontos');
  end if;

  update public.estabelecimentos set
    visual = p_visual,
    visual_rascunho = null,
    regras_rascunho = null,
    tipo_negocio = v_tipo,
    modelo = p_regras->>'modelo',
    gasto_minimo_centavos = (p_regras->>'gasto_minimo_centavos')::int,
    pontos_por_real = (p_regras->>'pontos_por_real')::int,
    -- pousada não marca cliente como inativo; saindo dela, volta ao padrão
    dias_inatividade = case
      when v_tipo = e.tipo_negocio then e.dias_inatividade
      when v_tipo = 'pousada' then null
      else coalesce(e.dias_inatividade, 30)
    end
  where id = p_estab;

  for v_plano in select key as tipo, value as v from jsonb_each(p_regras->'planos') loop
    update public.planos set
      ativo = (v_plano.v->>'ativo')::boolean,
      carimbos_meta = (v_plano.v->>'meta')::int,
      recompensa_texto = v_plano.v->>'recompensa'
    where estabelecimento_id = p_estab and tipo = v_plano.tipo;
  end loop;

  if p_regras->>'modelo' <> 'pontos' then
    return; -- os prêmios de pontos ficam guardados
  end if;

  for v_pedido in
    select (x->>'id')::uuid as id, x->>'nome' as nome, (x->>'pontos')::int as pontos
    from jsonb_array_elements(p_regras->'premios') x
  loop
    select * into v_atual from public.premios where id = v_pedido.id and estabelecimento_id = p_estab;
    if not found then
      insert into public.premios (estabelecimento_id, nome, pontos) values (p_estab, v_pedido.nome, v_pedido.pontos)
      returning id into v_pedido.id;
    elsif v_tem_clientes and v_atual.ativo and v_pedido.pontos > v_atual.pontos then
      update public.premios set
        nome = v_pedido.nome,
        -- publicar de novo o mesmo aumento não recomeça a contagem
        mudanca_em = case when pontos_novo = v_pedido.pontos then mudanca_em else now() + c_prazo end,
        pontos_novo = v_pedido.pontos
      where id = v_atual.id;
    else
      update public.premios set nome = v_pedido.nome, pontos = v_pedido.pontos, ativo = true, pontos_novo = null, mudanca_em = null
      where id = v_atual.id;
    end if;
    v_ficam := v_ficam || v_pedido.id;
  end loop;

  if v_tem_clientes then
    update public.premios set
      mudanca_em = case when mudanca_em is not null and pontos_novo is null then mudanca_em else now() + c_prazo end,
      pontos_novo = null
    where estabelecimento_id = p_estab and ativo and id <> all (v_ficam);
  else
    delete from public.premios where estabelecimento_id = p_estab and ativo and id <> all (v_ficam);
  end if;
end $$;

revoke all on function public._guardar_regra_antiga() from public, anon, authenticated;
revoke all on function public._soltar_regra_antiga() from public, anon, authenticated;
revoke all on function public.aplicar_premios_agendados() from public, anon, authenticated;
revoke all on function public.publicar_cartao(uuid, jsonb, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.aplicar_premios_agendados() to service_role;
grant execute on function public.publicar_cartao(uuid, jsonb, jsonb, boolean) to service_role;
