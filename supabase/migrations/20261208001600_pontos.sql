-- Modelo de pontos (ver docs/PONTOS-E-CASHBACK.md).
--
-- • Um modelo por estabelecimento: 'selos' (o que já existia) ou 'pontos'. Cashback entra depois.
-- • Pontos: R$ 1 = N pontos (centavos arredondados para baixo), a partir do gasto mínimo do estabelecimento.
-- • Escada de prêmios por estabelecimento (nome + custo em pontos). Ao resgatar, desconta o custo e
--   o resto do saldo continua.
-- • Saldo e histórico GENÉRICOS: clientes.saldo + eventos_saldo (só inserção, como eventos_carimbo),
--   com a unidade de cada evento ('pontos' agora; 'centavos' para o cashback no futuro).
-- • O saldo nunca fica negativo: se uma visita é corrigida/removida depois que os pontos dela já foram
--   trocados, o sistema tira só o que ainda tem e registra o aviso no histórico.
-- • As funções de selos não mudam. O painel chama as funções *_pontos quando o estabelecimento usa pontos.

-- ---------------------------------------------------------------------------
-- Configuração do estabelecimento
-- ---------------------------------------------------------------------------
alter table public.estabelecimentos
  add column modelo text not null default 'selos' check (modelo in ('selos', 'pontos')),
  add column pontos_por_real int not null default 1 check (pontos_por_real between 1 and 100),
  -- o caixa confirma valores a partir deste (um zero a mais sai caro: R$ 420 em vez de R$ 42)
  add column valor_alerta_centavos int not null default 30000 check (valor_alerta_centavos between 0 and 100000000);

-- ---------------------------------------------------------------------------
-- Prêmios (escada) — o dono só lê; a Bicuíra configura no /admin
-- ---------------------------------------------------------------------------
create table public.premios (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 2 and 60),
  pontos int not null check (pontos between 1 and 1000000),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, id)
);
create index premios_estab_idx on public.premios (estabelecimento_id, pontos);

alter table public.premios enable row level security;
create policy "ler prêmios" on public.premios
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "super admin cria prêmios" on public.premios
  for insert to authenticated with check (public.eh_super_admin());
create policy "super admin edita prêmios" on public.premios
  for update to authenticated using (public.eh_super_admin()) with check (public.eh_super_admin());
create policy "super admin remove prêmios" on public.premios
  for delete to authenticated using (public.eh_super_admin());
revoke all on public.premios from anon;
grant select, insert, update, delete on public.premios to authenticated;

-- ---------------------------------------------------------------------------
-- Saldo genérico do cliente e pontos gerados por visita
-- ---------------------------------------------------------------------------
alter table public.clientes
  add column saldo int not null default 0 check (saldo >= 0);   -- cache do saldo de eventos_saldo

alter table public.visitas
  add column pontos int not null default 0 check (pontos >= 0);  -- pontos que a visita vale (modelo pontos)

-- ---------------------------------------------------------------------------
-- Eventos de saldo — registro IMUTÁVEL (só inserção)
-- ---------------------------------------------------------------------------
create table public.eventos_saldo (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  cliente_id uuid not null,
  unidade text not null check (unidade in ('pontos', 'centavos')),
  tipo text not null check (tipo in (
    'visita',          -- pontos ganhos numa visita
    'manual',          -- + ou − à mão, com motivo
    'resgate',         -- prêmio trocado: desconta o custo
    'ajuste_edicao',   -- visita corrigida mudou os pontos
    'desfazer'         -- compensa um evento anterior (ou visita removida)
  )),
  delta int not null,
  saldo_apos int not null check (saldo_apos >= 0),
  visita_id uuid references public.visitas (id) on delete set null,
  premio_id uuid references public.premios (id) on delete set null,
  evento_desfeito_id uuid references public.eventos_saldo (id),
  motivo text check (char_length(motivo) <= 200),
  dados jsonb not null default '{}'::jsonb,
  criado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  foreign key (estabelecimento_id, cliente_id)
    references public.clientes (estabelecimento_id, id) on delete cascade
);
create index eventos_saldo_cliente_idx on public.eventos_saldo (cliente_id, criado_em);
create index eventos_saldo_estab_idx on public.eventos_saldo (estabelecimento_id, tipo, criado_em);

create trigger eventos_saldo_imutavel
  before update or delete on public.eventos_saldo
  for each row when (pg_trigger_depth() = 0)
  execute function public.bloquear_alteracao();

alter table public.eventos_saldo enable row level security;
create policy "ler eventos de saldo" on public.eventos_saldo
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
revoke insert, update, delete on public.eventos_saldo from public, anon, authenticated;
grant select on public.eventos_saldo to authenticated;

-- ---------------------------------------------------------------------------
-- Auxiliares internas
-- ---------------------------------------------------------------------------

-- Pontos de uma visita: R$ inteiros × pontos por real, a partir do gasto mínimo
create function public._pontos_da_visita(p_estab uuid, p_valor_centavos int) returns int
language sql stable security definer set search_path = '' as $$
  select case
    when p_valor_centavos >= e.gasto_minimo_centavos and p_valor_centavos >= 100
      then (p_valor_centavos / 100) * e.pontos_por_real
    else 0
  end
  from public.estabelecimentos e where e.id = p_estab
$$;

-- Cliente travado para operar, conferindo que o estabelecimento usa pontos
create function public._cliente_pontos(p_cliente uuid) returns public.clientes
language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes := public._cliente_para_operar(p_cliente);
begin
  if (select modelo from public.estabelecimentos where id = c.estabelecimento_id) <> 'pontos' then
    perform public._erro('modelo', 'Este estabelecimento não usa pontos');
  end if;
  return c;
end $$;

-- Prêmio mais barato ativo (null = nenhum prêmio cadastrado)
create function public._menor_premio(p_estab uuid) returns int
language sql stable security definer set search_path = '' as $$
  select min(pontos) from public.premios where estabelecimento_id = p_estab and ativo
$$;

-- Grava o evento e atualiza o saldo, a data em que um prêmio ficou disponível e a versão do cartão
create function public._lancar_pontos(
  c public.clientes, p_tipo text, p_delta int, p_visita uuid default null, p_premio uuid default null,
  p_desfeito uuid default null, p_motivo text default null, p_dados jsonb default '{}'::jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_novo int := c.saldo + p_delta;
  v_menor int := public._menor_premio(c.estabelecimento_id);
  v_evento uuid;
begin
  if v_novo < 0 then
    perform public._erro('limite', 'O saldo ficaria negativo');
  end if;
  insert into public.eventos_saldo (estabelecimento_id, cliente_id, unidade, tipo, delta, saldo_apos,
                                    visita_id, premio_id, evento_desfeito_id, motivo, dados, criado_por)
  values (c.estabelecimento_id, c.id, 'pontos', p_tipo, p_delta, v_novo,
          p_visita, p_premio, p_desfeito, nullif(btrim(p_motivo), ''), p_dados, (select auth.uid()))
  returning id into v_evento;

  update public.clientes set
    saldo = v_novo,
    -- "recompensa esquecida" usa esta data: há prêmio que o saldo cobre
    recompensa_desde = case when v_menor is not null and v_novo >= v_menor then coalesce(recompensa_desde, now()) else null end,
    -- um novo "ciclo" a cada troca: o aviso "prêmio disponível" volta a valer
    ciclo = ciclo + case when p_tipo = 'resgate' then 1 else 0 end
  where id = c.id;
  update public.passes set versao = versao + 1, atualizado_em = now() where cliente_id = c.id;
  return v_evento;
end $$;

-- Estado do cartão de pontos depois da operação (mesmas chaves do de selos + as de pontos)
create function public._estado_pontos(p_cliente uuid, p_extra jsonb default '{}') returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'cliente_id', c.id,
    'nome', c.nome,
    'modelo', 'pontos',
    'saldo', c.saldo,
    'carimbos', 0,
    'meta', 0,
    'plano', c.plano_tipo,
    'token', c.token_cartao,
    'recompensa', coalesce(prox.nome, ''),
    'recompensa_disponivel', exists (
      select 1 from public.premios p where p.estabelecimento_id = c.estabelecimento_id and p.ativo and p.pontos <= c.saldo
    ),
    'proximo', case when prox.nome is null then null
      else jsonb_build_object('nome', prox.nome, 'pontos', prox.pontos, 'faltam', prox.pontos - c.saldo) end
  ) || p_extra
  from public.clientes c
  left join lateral (
    select p.nome, p.pontos from public.premios p
    where p.estabelecimento_id = c.estabelecimento_id and p.ativo and p.pontos > c.saldo
    order by p.pontos limit 1
  ) prox on true
  where c.id = p_cliente
$$;

-- Prêmio mais caro liberado ao passar de um saldo para outro (null = nenhum novo)
create function public._premio_liberado(p_estab uuid, p_antes int, p_depois int) returns text
language sql stable security definer set search_path = '' as $$
  select nome from public.premios
  where estabelecimento_id = p_estab and ativo and pontos > p_antes and pontos <= p_depois
  order by pontos desc limit 1
$$;

-- ---------------------------------------------------------------------------
-- Registrar visita (pontos)
-- ---------------------------------------------------------------------------
create function public.registrar_visita_pontos(
  p_cliente uuid, p_valor_centavos int, p_descricao text, p_user_agent text default null, p_ip_hash text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes := public._cliente_pontos(p_cliente);
  v_pontos int;
  v_visita uuid;
  v_liberou text;
begin
  if p_valor_centavos is null or p_valor_centavos < 0 or p_valor_centavos > 100000000 then
    perform public._erro('valor_invalido', 'Valor inválido');
  end if;
  v_pontos := public._pontos_da_visita(c.estabelecimento_id, p_valor_centavos);

  insert into public.visitas (estabelecimento_id, cliente_id, valor_centavos, descricao, gerou_carimbo, pontos, ciclo, registrado_por)
  values (c.estabelecimento_id, c.id, p_valor_centavos, nullif(btrim(p_descricao), ''), false, v_pontos, c.ciclo, (select auth.uid()))
  returning id into v_visita;
  update public.clientes set ultima_visita_em = now() where id = c.id;

  if v_pontos > 0 then
    perform public._lancar_pontos(c, 'visita', v_pontos, v_visita);
    v_liberou := public._premio_liberado(c.estabelecimento_id, c.saldo, c.saldo + v_pontos);
  end if;

  perform public._auditar(c.estabelecimento_id, 'visita.registrar', 'visita', v_visita::text, null,
    jsonb_build_object('cliente', c.codigo, 'valor_centavos', p_valor_centavos, 'pontos', v_pontos),
    p_user_agent, p_ip_hash);

  return public._estado_pontos(c.id, jsonb_build_object(
    'visita_id', v_visita,
    'pontos', v_pontos,
    'motivo', case when v_pontos = 0 then 'abaixo_minimo' end,
    -- "prêmio disponível" (aviso automático) quando a visita libera um prêmio novo
    'completou', v_liberou is not null
  ) || case when v_liberou is not null then jsonb_build_object('recompensa', v_liberou) else '{}'::jsonb end);
end $$;

-- ---------------------------------------------------------------------------
-- + / − pontos à mão (motivo obrigatório)
-- ---------------------------------------------------------------------------
create function public.ajustar_pontos(
  p_cliente uuid, p_delta int, p_motivo text, p_user_agent text default null, p_ip_hash text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes := public._cliente_pontos(p_cliente);
  v_evento uuid;
begin
  if p_delta is null or p_delta = 0 or abs(p_delta) > 100000 then
    perform public._erro('delta_invalido', 'Informe quantos pontos (até 100.000)');
  end if;
  if char_length(btrim(coalesce(p_motivo, ''))) < 3 then
    perform public._erro('sem_motivo', 'Escreva o motivo do ajuste');
  end if;
  if c.saldo + p_delta < 0 then
    perform public._erro('limite', 'O cliente não tem pontos suficientes');
  end if;

  v_evento := public._lancar_pontos(c, 'manual', p_delta, null, null, null, p_motivo);

  perform public._auditar(c.estabelecimento_id, case when p_delta > 0 then 'pontos.mais' else 'pontos.menos' end,
    'cliente', c.id::text, jsonb_build_object('saldo', c.saldo),
    jsonb_build_object('saldo', c.saldo + p_delta, 'motivo', p_motivo), p_user_agent, p_ip_hash);

  return public._estado_pontos(c.id, jsonb_build_object('evento_id', v_evento, 'delta', p_delta));
end $$;

-- ---------------------------------------------------------------------------
-- Trocar pontos por um prêmio: desconta o custo, o resto continua
-- ---------------------------------------------------------------------------
create function public.resgatar_premio(
  p_cliente uuid, p_premio uuid, p_user_agent text default null, p_ip_hash text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes := public._cliente_pontos(p_cliente);
  p public.premios;
  v_evento uuid;
begin
  select * into p from public.premios where id = p_premio and estabelecimento_id = c.estabelecimento_id and ativo;
  if not found then
    perform public._erro('premio_invalido', 'Prêmio não disponível');
  end if;
  if c.saldo < p.pontos then
    perform public._erro('saldo_insuficiente', 'Pontos insuficientes para este prêmio');
  end if;

  v_evento := public._lancar_pontos(c, 'resgate', -p.pontos, null, p.id, null, null,
    jsonb_build_object('premio', p.nome, 'pontos', p.pontos));

  perform public._auditar(c.estabelecimento_id, 'premio.resgatar', 'cliente', c.id::text,
    jsonb_build_object('saldo', c.saldo),
    jsonb_build_object('saldo', c.saldo - p.pontos, 'premio', p.nome, 'pontos', p.pontos), p_user_agent, p_ip_hash);

  return public._estado_pontos(c.id, jsonb_build_object('evento_id', v_evento, 'recompensa_entregue', p.nome));
end $$;

-- ---------------------------------------------------------------------------
-- Desfazer (10 min): ajuste manual ou troca de prêmio
-- ---------------------------------------------------------------------------
create function public.desfazer_evento_pontos(p_evento uuid, p_user_agent text default null, p_ip_hash text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  e public.eventos_saldo;
  c public.clientes;
begin
  select * into e from public.eventos_saldo
  where id = p_evento and estabelecimento_id = public.meu_estabelecimento() and tipo in ('manual', 'resgate');
  if not found then
    perform public._erro('nao_encontrado', 'Lançamento não encontrado');
  end if;
  c := public._cliente_pontos(e.cliente_id);
  if e.criado_em < now() - interval '10 minutes'
     or exists (select 1 from public.eventos_saldo where evento_desfeito_id = e.id) then
    perform public._erro('expirado', 'Não dá mais para desfazer este lançamento');
  end if;
  if c.saldo - e.delta < 0 then
    perform public._erro('limite', 'Não dá para desfazer: os pontos já foram usados');
  end if;

  perform public._lancar_pontos(c, 'desfazer', -e.delta, null, e.premio_id, e.id, null,
    jsonb_build_object('tipo_desfeito', e.tipo) || case when e.tipo = 'resgate' then e.dados else '{}'::jsonb end);

  perform public._auditar(c.estabelecimento_id, 'pontos.desfazer', 'cliente', c.id::text,
    jsonb_build_object('saldo', c.saldo, 'evento', e.id), jsonb_build_object('saldo', c.saldo - e.delta), p_user_agent, p_ip_hash);
  return public._estado_pontos(c.id);
end $$;

-- ---------------------------------------------------------------------------
-- Remover visita (pontos): a qualquer momento; vale também como "desfazer".
-- Tira os pontos da visita; se parte já foi trocada, tira só o que ainda há.
-- ---------------------------------------------------------------------------
create function public.remover_visita_pontos(p_visita uuid, p_user_agent text default null, p_ip_hash text default null)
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

-- ---------------------------------------------------------------------------
-- Corrigir valor/descrição de uma visita (pontos): ajusta a diferença de pontos
-- ---------------------------------------------------------------------------
create function public.editar_visita_pontos(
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
-- Gasto em visitas de retorno por mês (base da cobrança de pontos/cashback: a 1ª visita não conta)
-- ---------------------------------------------------------------------------
create function public.retorno_por_mes(p_estab uuid default null, p_meses int default 12)
returns table (mes date, visitas int, gasto_centavos bigint)
language sql stable security invoker set search_path = '' as $$
  with estab as (select coalesce(p_estab, public.meu_estabelecimento()) as id),
  meses as (
    select (date_trunc('month', (now() at time zone 'America/Sao_Paulo')) - make_interval(months => n))::date as mes
    from generate_series(0, greatest(least(p_meses, 36), 1) - 1) n
  ),
  retornos as (
    select criado_em, valor_centavos from (
      select v.criado_em, v.valor_centavos,
             row_number() over (partition by v.cliente_id order by v.criado_em, v.id) as ordem
      from public.visitas v, estab
      where v.estabelecimento_id = estab.id and v.desfeita_em is null
    ) x where ordem > 1
  ),
  somas as (
    select date_trunc('month', r.criado_em at time zone 'America/Sao_Paulo')::date as mes,
           count(*)::int as visitas, sum(r.valor_centavos)::bigint as gasto_centavos
    from retornos r group by 1
  )
  select m.mes, coalesce(s.visitas, 0), coalesce(s.gasto_centavos, 0)
  from meses m left join somas s on s.mes = m.mes
  order by m.mes desc
$$;

-- ---------------------------------------------------------------------------
-- Métricas: "recompensas resgatadas" também conta as trocas de prêmio
-- ---------------------------------------------------------------------------
create or replace function public.metricas(p_desde timestamptz, p_plano text default null, p_estab uuid default null)
returns jsonb
language sql stable security invoker set search_path = '' as $$
with
estab as (select coalesce(p_estab, public.meu_estabelecimento()) as id),
clientes_f as (
  select c.id, c.criado_em, c.ultima_visita_em, c.anonimizado_em
  from public.clientes c, estab
  where c.estabelecimento_id = estab.id
    and (p_plano is null or c.plano_tipo = p_plano)
),
visitas_num as (
  select v.cliente_id, v.valor_centavos, v.criado_em,
         row_number() over (partition by v.cliente_id order by v.criado_em, v.id) as ordem
  from public.visitas v
  join clientes_f c on c.id = v.cliente_id
  where v.desfeita_em is null
),
no_periodo as (
  select * from visitas_num where p_desde is null or criado_em >= p_desde
),
resgates as (
  -- selos: resgates do cartão; pontos: trocas de prêmio menos as desfeitas
  select (
    (select count(*) from public.eventos_carimbo e join clientes_f c on c.id = e.cliente_id
      where e.tipo = 'resgate' and (p_desde is null or e.criado_em >= p_desde))
    + (select count(*) from public.eventos_saldo e join clientes_f c on c.id = e.cliente_id
      where e.tipo = 'resgate' and (p_desde is null or e.criado_em >= p_desde)
        and not exists (select 1 from public.eventos_saldo d where d.evento_desfeito_id = e.id))
  )::int as n
)
select jsonb_build_object(
  'clientes_cadastrados', (select count(*) from clientes_f where p_desde is null or criado_em >= p_desde),
  'clientes_com_visita', (select count(distinct cliente_id) from no_periodo),
  'clientes_que_retornaram', (select count(distinct cliente_id) from no_periodo where ordem >= 2),
  'visitas_de_retorno', (select count(*) from no_periodo where ordem >= 2),
  'gasto_retorno_centavos', (select coalesce(sum(valor_centavos), 0) from no_periodo where ordem >= 2),
  'total_visitas', (select count(*) from no_periodo),
  'gasto_total_centavos', (select coalesce(sum(valor_centavos), 0) from no_periodo),
  'recompensas_resgatadas', (select n from resgates),
  'clientes_inativos', (
    select count(*) from clientes_f c, estab
    join public.estabelecimentos e on e.id = estab.id
    where c.anonimizado_em is null
      and coalesce(c.ultima_visita_em, c.criado_em) < now() - make_interval(days => e.dias_inatividade)
  )
)
$$;

-- ---------------------------------------------------------------------------
-- Resumo por cliente: saldo e modelo no fim; "recompensa disponível" também para pontos
-- ---------------------------------------------------------------------------
create or replace view public.clientes_resumo with (security_invoker = true) as
select
  c.id,
  c.estabelecimento_id,
  c.nome,
  c.telefone,
  c.codigo,
  c.plano_tipo,
  c.carimbos_atuais,
  p.carimbos_meta as meta,
  p.recompensa_texto as recompensa,
  case when e.modelo = 'pontos'
    then c.saldo >= coalesce((select min(pr.pontos) from public.premios pr where pr.estabelecimento_id = c.estabelecimento_id and pr.ativo), 2147483647)
    else c.carimbos_atuais >= p.carimbos_meta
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
-- Permissões
-- ---------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public._pontos_da_visita(uuid, int)',
    'public._cliente_pontos(uuid)',
    'public._menor_premio(uuid)',
    'public._lancar_pontos(public.clientes, text, int, uuid, uuid, uuid, text, jsonb)',
    'public._estado_pontos(uuid, jsonb)',
    'public._premio_liberado(uuid, int, int)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;

  foreach f in array array[
    'public.registrar_visita_pontos(uuid, int, text, text, text)',
    'public.ajustar_pontos(uuid, int, text, text, text)',
    'public.resgatar_premio(uuid, uuid, text, text)',
    'public.desfazer_evento_pontos(uuid, text, text)',
    'public.remover_visita_pontos(uuid, text, text)',
    'public.editar_visita_pontos(uuid, int, text, text, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

revoke all on function public.retorno_por_mes(uuid, int) from public, anon;
grant execute on function public.retorno_por_mes(uuid, int) to authenticated, service_role;
