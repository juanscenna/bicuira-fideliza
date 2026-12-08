-- Endurecimento (auditoria de segurança):
--  1. o papel "authenticated" (dono logado) não lê mais o token do cartão nem o token do Apple Wallet;
--  2. as funções de operação não devolvem mais o token;
--  3. ao desativar um estabelecimento, as campanhas agendadas são canceladas.

-- 1. Leitura por coluna: tudo o que existia, menos os segredos do cartão.
--    (colunas novas no futuro precisam de grant explícito — o padrão fica fechado)
revoke select on public.clientes, public.passes from authenticated;
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'clientes' and column_name <> 'token_cartao';
  execute format('grant select (%s) on public.clientes to authenticated', cols);

  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'passes' and column_name <> 'apple_auth_token';
  execute format('grant select (%s) on public.passes to authenticated', cols);
end $$;

-- 2. Estado devolvido pelas operações do painel: sem 'token'.
create or replace function public._estado(p_cliente uuid, p_extra jsonb default '{}') returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'cliente_id', c.id,
    'nome', c.nome,
    'carimbos', c.carimbos_atuais,
    'meta', p.carimbos_meta,
    'recompensa', p.recompensa_texto,
    'recompensa_disponivel', c.carimbos_atuais >= p.carimbos_meta,
    'plano', c.plano_tipo
  ) || p_extra
  from public.clientes c
  join public.planos p on p.estabelecimento_id = c.estabelecimento_id and p.tipo = c.plano_tipo
  where c.id = p_cliente
$$;

create or replace function public._estado_pontos(p_cliente uuid, p_extra jsonb default '{}') returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'cliente_id', c.id,
    'nome', c.nome,
    'modelo', 'pontos',
    'saldo', c.saldo,
    'carimbos', 0,
    'meta', 0,
    'plano', c.plano_tipo,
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

-- 3. Desativar o estabelecimento cancela o que estava agendado.
create function public.cancelar_campanhas_ao_desativar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.campanhas set status = 'cancelada'
  where estabelecimento_id = new.id and status = 'agendada';
  return new;
end $$;
revoke all on function public.cancelar_campanhas_ao_desativar() from public, anon, authenticated;

create trigger estabelecimentos_desativado
after update of ativo on public.estabelecimentos
for each row when (old.ativo and not new.ativo)
execute function public.cancelar_campanhas_ao_desativar();
