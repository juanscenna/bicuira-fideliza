-- Consumo no cartão (modelo pontos): a cobrança passa a ser um percentual sobre TODO o gasto registrado
-- no mês (primeira visita inclusive), e o dono vê no painel o consumo e quanto dá o percentual.
-- Ver docs/PONTOS-E-CASHBACK.md (seção 5).

-- Percentual combinado com cada estabelecimento (1,5 = 1,5%). Só o super admin edita (RLS de estabelecimentos).
alter table public.estabelecimentos
  add column percentual_consumo numeric(5, 2) not null default 1.5 check (percentual_consumo between 0 and 100);

-- Consumo por mês: soma das visitas registradas, sem as removidas. Mês atual primeiro.
create function public.consumo_por_mes(p_estab uuid default null, p_meses int default 12)
returns table (mes date, visitas int, gasto_centavos bigint)
language sql stable security invoker set search_path = '' as $$
  with estab as (select coalesce(p_estab, public.meu_estabelecimento()) as id),
  meses as (
    select (date_trunc('month', (now() at time zone 'America/Sao_Paulo')) - make_interval(months => n))::date as mes
    from generate_series(0, greatest(least(p_meses, 36), 1) - 1) n
  ),
  somas as (
    select date_trunc('month', v.criado_em at time zone 'America/Sao_Paulo')::date as mes,
           count(*)::int as visitas, sum(v.valor_centavos)::bigint as gasto_centavos
    from public.visitas v, estab
    where v.estabelecimento_id = estab.id and v.desfeita_em is null
    group by 1
  )
  select m.mes, coalesce(s.visitas, 0), coalesce(s.gasto_centavos, 0)
  from meses m left join somas s on s.mes = m.mes
  order by m.mes desc
$$;

revoke all on function public.consumo_por_mes(uuid, int) from public, anon;
grant execute on function public.consumo_por_mes(uuid, int) to authenticated, service_role;
