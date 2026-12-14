-- Cartão de pousada (parceiros do estabelecimento).
--
-- Pedido do primeiro cliente de pontos (café, dez/2026): pousadas parceiras mandam hóspedes ao café e
-- recebem cashback sobre o que eles gastaram. O cartão da pousada NÃO é um cartão de pontos: é um extrato.
--
-- • O café cria no painel um "cartão de pousada" para cada parceira, com o percentual combinado (ex.: 10%).
-- • O hóspede diz de qual pousada é; o caixa lança o valor no cartão da pousada (o hóspede não ganha pontos).
-- • O cartão mostra o gasto dos hóspedes no mês e o cashback (gasto × percentual).
-- • O pagamento acontece fora do sistema (Pix, dinheiro). Depois que o mês fecha, o café marca "Pago":
--   o valor fica guardado como foi pago e os lançamentos daquele mês não podem mais ser removidos.
-- • O consumo lançado nos cartões de pousada entra no consumo do mês (base do percentual da Bicuíra).
-- • A Bicuíra liga o recurso por estabelecimento no /admin (estabelecimentos.parceiros_ativo).

alter table public.estabelecimentos
  add column parceiros_ativo boolean not null default false;

-- ---------------------------------------------------------------------------
-- Parceiros (pousadas)
-- ---------------------------------------------------------------------------
create table public.parceiros (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 2 and 80),
  -- cashback combinado com esta pousada (10 = 10%)
  percentual numeric(5, 2) not null check (percentual > 0 and percentual <= 100),
  -- WhatsApp ou nome do responsável (opcional, só para o café)
  contato text check (char_length(contato) <= 120),
  -- link secreto do cartão da pousada
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, id)
);
create index parceiros_estab_idx on public.parceiros (estabelecimento_id, nome);

-- Gastos dos hóspedes: só inserção; remover = marcar removido_em (fica no histórico)
create table public.gastos_parceiros (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  parceiro_id uuid not null,
  valor_centavos int not null check (valor_centavos between 1 and 100000000),
  descricao text check (char_length(descricao) <= 200),
  criado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  removido_em timestamptz,
  removido_por uuid references auth.users (id) on delete set null,
  foreign key (estabelecimento_id, parceiro_id) references public.parceiros (estabelecimento_id, id) on delete cascade
);
create index gastos_parceiros_idx on public.gastos_parceiros (parceiro_id, criado_em);
create index gastos_parceiros_estab_idx on public.gastos_parceiros (estabelecimento_id, criado_em);

-- Meses pagos: o valor fica congelado como foi pago
create table public.pagamentos_parceiros (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  parceiro_id uuid not null,
  mes date not null check (extract(day from mes) = 1),
  gasto_centavos bigint not null check (gasto_centavos >= 0),
  percentual numeric(5, 2) not null,
  cashback_centavos bigint not null check (cashback_centavos >= 0),
  pago_por uuid references auth.users (id) on delete set null,
  pago_em timestamptz not null default now(),
  unique (parceiro_id, mes),
  foreign key (estabelecimento_id, parceiro_id) references public.parceiros (estabelecimento_id, id) on delete cascade
);

-- Leitura pelo dono (e super admin); escrita só pelas funções abaixo
alter table public.parceiros enable row level security;
alter table public.gastos_parceiros enable row level security;
alter table public.pagamentos_parceiros enable row level security;
create policy "ler parceiros" on public.parceiros
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ler gastos de parceiros" on public.gastos_parceiros
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ler pagamentos de parceiros" on public.pagamentos_parceiros
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
revoke all on public.parceiros, public.gastos_parceiros, public.pagamentos_parceiros from anon;
revoke insert, update, delete on public.parceiros, public.gastos_parceiros, public.pagamentos_parceiros from public, authenticated;
grant select on public.parceiros, public.gastos_parceiros, public.pagamentos_parceiros to authenticated;

-- ---------------------------------------------------------------------------
-- Auxiliares
-- ---------------------------------------------------------------------------

-- Mês (1º dia) de um instante, no horário de Brasília
create function public._mes_sp(p_quando timestamptz) returns date
language sql immutable set search_path = '' as $$
  select date_trunc('month', p_quando at time zone 'America/Sao_Paulo')::date
$$;

-- Estabelecimento do login, conferindo que está ativo e que usa cartões de pousada
create function public._estab_parceiros() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_estab uuid := public.meu_estabelecimento();
begin
  if v_estab is null then
    perform public._erro('sem_permissao', 'Login sem estabelecimento');
  end if;
  if not exists (select 1 from public.estabelecimentos where id = v_estab and ativo) then
    perform public._erro('inativo', 'Estabelecimento desativado');
  end if;
  if not exists (select 1 from public.estabelecimentos where id = v_estab and parceiros_ativo) then
    perform public._erro('sem_parceiros', 'Cartões de pousada não estão ligados');
  end if;
  return v_estab;
end $$;

-- Parceiro do estabelecimento do login (travado para a operação)
create function public._parceiro_para_operar(p_parceiro uuid) returns public.parceiros
language plpgsql security definer set search_path = '' as $$
declare
  v_estab uuid := public._estab_parceiros();
  v_parceiro public.parceiros;
begin
  select * into v_parceiro from public.parceiros
  where id = p_parceiro and estabelecimento_id = v_estab for update;
  if not found then
    perform public._erro('nao_encontrado', 'Pousada não encontrada');
  end if;
  return v_parceiro;
end $$;

-- ---------------------------------------------------------------------------
-- Operações do painel
-- ---------------------------------------------------------------------------
create function public.criar_parceiro(p_nome text, p_percentual numeric, p_contato text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_estab uuid := public._estab_parceiros();
  v_id uuid;
begin
  if char_length(btrim(coalesce(p_nome, ''))) not between 2 and 80 then
    perform public._erro('nome_invalido', 'Escreva o nome da pousada');
  end if;
  if p_percentual is null or p_percentual <= 0 or p_percentual > 100 then
    perform public._erro('percentual_invalido', 'Percentual inválido');
  end if;
  insert into public.parceiros (estabelecimento_id, nome, percentual, contato)
  values (v_estab, btrim(p_nome), round(p_percentual, 2), nullif(btrim(left(coalesce(p_contato, ''), 120)), ''))
  returning id into v_id;
  return v_id;
end $$;

-- Mudar o percentual vale para os meses ainda não pagos (os pagos ficam como foram pagos)
create function public.editar_parceiro(
  p_parceiro uuid, p_nome text, p_percentual numeric, p_contato text default null, p_ativo boolean default true
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_parceiro public.parceiros := public._parceiro_para_operar(p_parceiro);
begin
  if char_length(btrim(coalesce(p_nome, ''))) not between 2 and 80 then
    perform public._erro('nome_invalido', 'Escreva o nome da pousada');
  end if;
  if p_percentual is null or p_percentual <= 0 or p_percentual > 100 then
    perform public._erro('percentual_invalido', 'Percentual inválido');
  end if;
  update public.parceiros set
    nome = btrim(p_nome),
    percentual = round(p_percentual, 2),
    contato = nullif(btrim(left(coalesce(p_contato, ''), 120)), ''),
    ativo = coalesce(p_ativo, true)
  where id = v_parceiro.id;
end $$;

create function public.registrar_gasto_parceiro(p_parceiro uuid, p_valor_centavos int, p_descricao text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_parceiro public.parceiros := public._parceiro_para_operar(p_parceiro);
  v_id uuid;
begin
  if not v_parceiro.ativo then
    perform public._erro('parceiro_inativo', 'Esta pousada está desativada');
  end if;
  if p_valor_centavos is null or p_valor_centavos < 1 or p_valor_centavos > 100000000 then
    perform public._erro('valor_invalido', 'Valor inválido');
  end if;
  if exists (select 1 from public.pagamentos_parceiros
             where parceiro_id = v_parceiro.id and mes = public._mes_sp(now())) then
    perform public._erro('mes_pago', 'Este mês já foi marcado como pago');
  end if;
  insert into public.gastos_parceiros (estabelecimento_id, parceiro_id, valor_centavos, descricao, criado_por)
  values (v_parceiro.estabelecimento_id, v_parceiro.id, p_valor_centavos,
          nullif(btrim(left(coalesce(p_descricao, ''), 200)), ''), (select auth.uid()))
  returning id into v_id;
  return v_id;
end $$;

create function public.remover_gasto_parceiro(p_gasto uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_estab uuid := public._estab_parceiros();
  v_gasto public.gastos_parceiros;
begin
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

-- Marca um mês já encerrado como pago, guardando o valor do momento
create function public.marcar_mes_pago(p_parceiro uuid, p_mes date) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_parceiro public.parceiros := public._parceiro_para_operar(p_parceiro);
  v_mes date := date_trunc('month', p_mes)::date;
  v_gasto bigint;
begin
  if v_mes >= public._mes_sp(now()) then
    perform public._erro('mes_aberto', 'O mês ainda não terminou');
  end if;
  select coalesce(sum(valor_centavos), 0) into v_gasto from public.gastos_parceiros
  where parceiro_id = v_parceiro.id and removido_em is null and public._mes_sp(criado_em) = v_mes;
  insert into public.pagamentos_parceiros
    (estabelecimento_id, parceiro_id, mes, gasto_centavos, percentual, cashback_centavos, pago_por)
  values (v_parceiro.estabelecimento_id, v_parceiro.id, v_mes, v_gasto, v_parceiro.percentual,
          round(v_gasto * v_parceiro.percentual / 100), (select auth.uid()))
  on conflict (parceiro_id, mes) do nothing;
end $$;

create function public.desmarcar_mes_pago(p_parceiro uuid, p_mes date) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_parceiro public.parceiros := public._parceiro_para_operar(p_parceiro);
begin
  delete from public.pagamentos_parceiros
  where parceiro_id = v_parceiro.id and mes = date_trunc('month', p_mes)::date;
end $$;

-- Extrato por mês (mês atual primeiro). O cashback dos meses pagos é o valor pago;
-- o dos outros usa o percentual atual da pousada.
create function public.parceiro_por_mes(p_parceiro uuid, p_meses int default 12)
returns table (mes date, lancamentos int, gasto_centavos bigint, percentual numeric, cashback_centavos bigint,
               pago_em timestamptz)
language sql stable security invoker set search_path = '' as $$
  with p as (select * from public.parceiros where id = p_parceiro),
  meses as (
    select (date_trunc('month', (now() at time zone 'America/Sao_Paulo')) - make_interval(months => n))::date as mes
    from generate_series(0, greatest(least(p_meses, 36), 1) - 1) n
  ),
  somas as (
    select public._mes_sp(g.criado_em) as mes, count(*)::int as n, sum(g.valor_centavos)::bigint as total
    from public.gastos_parceiros g, p
    where g.parceiro_id = p.id and g.removido_em is null
    group by 1
  )
  select m.mes,
         coalesce(s.n, 0),
         coalesce(pg.gasto_centavos, s.total, 0),
         coalesce(pg.percentual, p.percentual),
         coalesce(pg.cashback_centavos, round(coalesce(s.total, 0) * p.percentual / 100)::bigint),
         pg.pago_em
  from meses m
  cross join p
  left join somas s on s.mes = m.mes
  left join public.pagamentos_parceiros pg on pg.parceiro_id = p.id and pg.mes = m.mes
  order by m.mes desc
$$;

revoke all on function public._mes_sp(timestamptz) from public, anon;
revoke all on function public._estab_parceiros() from public, anon, authenticated;
revoke all on function public._parceiro_para_operar(uuid) from public, anon, authenticated;
grant execute on function public._mes_sp(timestamptz) to authenticated, service_role;

do $$
declare f text;
begin
  foreach f in array array[
    'public.criar_parceiro(text, numeric, text)',
    'public.editar_parceiro(uuid, text, numeric, text, boolean)',
    'public.registrar_gasto_parceiro(uuid, int, text)',
    'public.remover_gasto_parceiro(uuid)',
    'public.marcar_mes_pago(uuid, date)',
    'public.desmarcar_mes_pago(uuid, date)',
    'public.parceiro_por_mes(uuid, int)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Consumo do mês passa a incluir o que foi lançado nos cartões de pousada
-- ---------------------------------------------------------------------------
create or replace function public.consumo_por_mes(p_estab uuid default null, p_meses int default 12)
returns table (mes date, visitas int, gasto_centavos bigint)
language sql stable security invoker set search_path = '' as $$
  with estab as (select coalesce(p_estab, public.meu_estabelecimento()) as id),
  meses as (
    select (date_trunc('month', (now() at time zone 'America/Sao_Paulo')) - make_interval(months => n))::date as mes
    from generate_series(0, greatest(least(p_meses, 36), 1) - 1) n
  ),
  lancamentos as (
    select v.criado_em, v.valor_centavos from public.visitas v, estab
    where v.estabelecimento_id = estab.id and v.desfeita_em is null
    union all
    select g.criado_em, g.valor_centavos from public.gastos_parceiros g, estab
    where g.estabelecimento_id = estab.id and g.removido_em is null
  ),
  somas as (
    select date_trunc('month', l.criado_em at time zone 'America/Sao_Paulo')::date as mes,
           count(*)::int as visitas, sum(l.valor_centavos)::bigint as gasto_centavos
    from lancamentos l
    group by 1
  )
  select m.mes, coalesce(s.visitas, 0), coalesce(s.gasto_centavos, 0)
  from meses m left join somas s on s.mes = m.mes
  order by m.mes desc
$$;
