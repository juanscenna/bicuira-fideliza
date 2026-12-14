-- Cartão de pousada com código próprio, como o cartão do cliente: 1 letra + 4 números (ex.: K4827) e QR.
-- No caixa, o código da pousada é digitado ou escaneado no mesmo campo do cartão do cliente e abre a
-- pousada para lançar o gasto do hóspede. O código é único no estabelecimento, entre clientes e pousadas.

-- Gerador de código passa a evitar também os códigos das pousadas
create or replace function public.gerar_codigo_cartao(p_estabelecimento uuid)
returns text
language plpgsql set search_path = '' as $$
declare
  v_letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ';
  v_codigo text;
begin
  for i in 1..50 loop
    v_codigo := substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1)
                || lpad(floor(random() * 10000)::int::text, 4, '0');
    if not exists (
      select 1 from public.clientes where estabelecimento_id = p_estabelecimento and codigo = v_codigo
    ) and not exists (
      select 1 from public.parceiros where estabelecimento_id = p_estabelecimento and codigo = v_codigo
    ) then
      return v_codigo;
    end if;
  end loop;
  raise exception 'Não foi possível gerar um código livre';
end $$;

alter table public.parceiros add column codigo text check (codigo ~ '^[A-HJKMNP-Z][0-9]{4}$');

-- pousadas já criadas ganham um código
do $$
declare r record;
begin
  for r in select id, estabelecimento_id from public.parceiros where codigo is null loop
    update public.parceiros set codigo = public.gerar_codigo_cartao(r.estabelecimento_id) where id = r.id;
  end loop;
end $$;

alter table public.parceiros alter column codigo set not null;
alter table public.parceiros add constraint parceiros_codigo_unico unique (estabelecimento_id, codigo);

-- criar_parceiro passa a gerar o código
create or replace function public.criar_parceiro(p_nome text, p_percentual numeric, p_contato text default null) returns uuid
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
  -- trava o estabelecimento para dois cadastros ao mesmo tempo não sortearem o mesmo código
  perform 1 from public.estabelecimentos where id = v_estab for update;
  insert into public.parceiros (estabelecimento_id, nome, percentual, contato, codigo)
  values (v_estab, btrim(p_nome), round(p_percentual, 2), nullif(btrim(left(coalesce(p_contato, ''), 120)), ''),
          public.gerar_codigo_cartao(v_estab))
  returning id into v_id;
  return v_id;
end $$;
