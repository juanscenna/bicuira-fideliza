-- Cobrança dos planos pelo Mercado Pago (docs/COBRANCA.md). Quem escreve aqui é só o servidor.

/** Preço mensal em centavos. Igual a PRECO_CENTAVOS em src/lib/dominio/planos.ts. */
create function public.preco_do_plano(p_plano text) returns integer
language sql immutable set search_path = '' as $$
  select case p_plano when 'essencial' then 4990 when 'profissional' then 9990 end
$$;

create table public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid references public.estabelecimentos (id) on delete set null,
  plano text not null check (plano in ('essencial', 'profissional')), -- plano do período já pago
  forma text not null check (forma in ('cartao', 'pix')),
  -- pendente: cartão ainda não autorizado · ativa: renova · cancelada: vale até pago_ate e não renova · encerrada: acabou
  status text not null default 'pendente' check (status in ('pendente', 'ativa', 'cancelada', 'encerrada')),
  comeca_em timestamptz not null default now(), -- primeira cobrança do cartão
  pago_ate timestamptz,
  mp_id text unique,                            -- assinatura no Mercado Pago (só cartão)
  mp_link text,
  mp_cancelar boolean not null default false,   -- falta cancelar no Mercado Pago; a tarefa agendada insiste até conseguir
  aviso text,                                   -- último e-mail enviado sobre este vencimento
  conferido_em timestamptz,
  criado_em timestamptz not null default now(),
  constraint assinaturas_pago_ate check (status in ('pendente', 'encerrada') or pago_ate is not null)
);
create unique index assinaturas_uma_por_casa on public.assinaturas (estabelecimento_id) where status in ('ativa', 'cancelada');
create index assinaturas_casa on public.assinaturas (estabelecimento_id, criado_em desc);

-- Fica guardada mesmo quando a casa apaga a conta: é o registro do dinheiro que entrou.
create table public.cobrancas (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid references public.estabelecimentos (id) on delete set null,
  assinatura_id uuid references public.assinaturas (id) on delete set null,
  plano text not null check (plano in ('essencial', 'profissional')),
  forma text not null check (forma in ('cartao', 'pix')),
  valor_centavos integer not null check (valor_centavos > 0),
  status text not null default 'aberta' check (status in ('aberta', 'paga', 'vencida', 'cancelada', 'devolvida')),
  vence_em timestamptz,
  pago_em timestamptz,
  mp_pagamento_id text unique,
  pix_codigo text,
  conferido_em timestamptz,
  criado_em timestamptz not null default now()
);
create unique index cobrancas_uma_aberta on public.cobrancas (estabelecimento_id) where status = 'aberta';
create index cobrancas_casa on public.cobrancas (estabelecimento_id, criado_em desc);
create index cobrancas_assinatura on public.cobrancas (assinatura_id);

alter table public.assinaturas enable row level security;
alter table public.cobrancas enable row level security;
create policy "ler assinaturas" on public.assinaturas for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ler cobrancas" on public.cobrancas for select to authenticated using (public.pode_acessar(estabelecimento_id));
revoke all on public.assinaturas, public.cobrancas from public, anon, authenticated;
grant select on public.assinaturas, public.cobrancas to authenticated;
grant all on public.assinaturas, public.cobrancas to service_role;

/**
 * Desde quando conta um pagamento novo. Teste em andamento vai até o fim, e o que já foi pago vira dias no plano novo,
 * na proporção do preço (15 dias de Essencial = 7 dias e meio de Profissional).
 */
create function public.inicio_da_cobranca(p_estab uuid, p_plano text) returns timestamptz
language plpgsql stable security definer set search_path = '' as $$
declare
  e public.estabelecimentos;
  s public.assinaturas;
  v_livre timestamptz;
begin
  select * into e from public.estabelecimentos where id = p_estab;
  select * into s from public.assinaturas where estabelecimento_id = p_estab and status in ('ativa', 'cancelada');
  -- renovação: segue o vencimento, mesmo pagando com atraso
  if s.status = 'ativa' and (s.plano = p_plano or e.plano_novo = p_plano) then return s.pago_ate; end if;
  v_livre := greatest(now(), coalesce(e.teste_ate, now()));
  if s.pago_ate is null or s.pago_ate <= v_livre then return v_livre; end if;
  return v_livre + (s.pago_ate - v_livre) * (public.preco_do_plano(s.plano)::float8 / public.preco_do_plano(p_plano));
end $$;

/** Põe a assinatura para valer no lugar da anterior e muda o plano da casa. */
create function public.assumir_assinatura(p_id uuid, p_pago_ate timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.assinaturas;
begin
  select * into s from public.assinaturas where id = p_id;
  update public.assinaturas set status = 'encerrada', mp_cancelar = (mp_id is not null)
  where estabelecimento_id = s.estabelecimento_id and id <> p_id and status in ('ativa', 'cancelada');
  -- cartão que ficou pela metade não pode ser autorizado depois
  update public.assinaturas set status = 'encerrada', mp_cancelar = (mp_id is not null)
  where estabelecimento_id = s.estabelecimento_id and id <> p_id and status = 'pendente';
  update public.assinaturas set status = 'ativa', pago_ate = p_pago_ate, aviso = null where id = p_id;
  update public.estabelecimentos set plano = s.plano, plano_novo = null, plano_muda_em = null where id = s.estabelecimento_id;
end $$;

/** O dono autorizou o cartão no Mercado Pago. Falso: já estava ativa ou não vale mais. */
create function public.ativar_assinatura(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare s public.assinaturas;
begin
  perform 1 from public.estabelecimentos where id = (select estabelecimento_id from public.assinaturas where id = p_id) for update;
  if not found then return false; end if;
  select * into s from public.assinaturas where id = p_id for update;
  if s.status <> 'pendente' then return false; end if;
  perform public.assumir_assinatura(p_id, greatest(s.comeca_em, now()));
  return true;
end $$;

/** Cartão cobrado. Cada pagamento conta uma vez só. */
create function public.pagar_cartao(p_assinatura uuid, p_mp_pagamento text, p_valor integer, p_pago_em timestamptz) returns boolean
language plpgsql security definer set search_path = '' as $$
declare s public.assinaturas;
begin
  perform 1 from public.estabelecimentos where id = (select estabelecimento_id from public.assinaturas where id = p_assinatura) for update;
  select * into s from public.assinaturas where id = p_assinatura for update;
  if not found then return false; end if;
  insert into public.cobrancas (estabelecimento_id, assinatura_id, plano, forma, valor_centavos, status, pago_em, mp_pagamento_id)
  values (s.estabelecimento_id, s.id, case when p_valor = public.preco_do_plano('profissional') then 'profissional' when p_valor = public.preco_do_plano('essencial') then 'essencial' else s.plano end,
          'cartao', p_valor, 'paga', p_pago_em, p_mp_pagamento)
  on conflict (mp_pagamento_id) do nothing;
  if not found then return false; end if;
  -- em assinatura já trocada ou encerrada, só fica o registro (aparece no admin para devolver)
  update public.assinaturas set pago_ate = greatest(pago_ate, p_pago_em + interval '1 month'), aviso = null
  where id = s.id and status in ('ativa', 'cancelada');
  return true;
end $$;

/** Pix pago. Cada cobrança conta uma vez só. */
create function public.pagar_pix(p_cobranca uuid, p_pago_em timestamptz) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  c public.cobrancas;
  e public.estabelecimentos;
  s public.assinaturas;
  v_ate timestamptz;
  v_id uuid;
begin
  select * into e from public.estabelecimentos where id = (select estabelecimento_id from public.cobrancas where id = p_cobranca) for update;
  select * into c from public.cobrancas where id = p_cobranca for update;
  if not found or c.status in ('paga', 'devolvida') then return false; end if;
  update public.cobrancas set status = 'paga', pago_em = p_pago_em where id = c.id;
  if e.id is null then return true; end if;

  select * into s from public.assinaturas where estabelecimento_id = e.id and status in ('ativa', 'cancelada');
  v_ate := public.inicio_da_cobranca(e.id, c.plano) + interval '1 month';
  if s.status = 'ativa' and s.forma = 'pix' and (s.plano = c.plano or e.plano_novo = c.plano) then
    update public.assinaturas set pago_ate = v_ate, aviso = null where id = s.id;
    v_id := s.id;
  else
    insert into public.assinaturas (estabelecimento_id, plano, forma) values (e.id, c.plano, 'pix') returning id into v_id;
    perform public.assumir_assinatura(v_id, v_ate);
  end if;
  update public.cobrancas set assinatura_id = v_id where id = c.id;
  return true;
end $$;

/** Acabou: a casa vai para o Grátis (no teste, só quando ele terminar). Nada é apagado. */
create function public.encerrar_assinatura(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare s public.assinaturas;
begin
  perform 1 from public.estabelecimentos where id = (select estabelecimento_id from public.assinaturas where id = p_id) for update;
  select * into s from public.assinaturas where id = p_id for update;
  if not found or s.status not in ('ativa', 'cancelada') then return false; end if;
  update public.assinaturas set status = 'encerrada', mp_cancelar = mp_cancelar or (mp_id is not null and status = 'ativa') where id = p_id;
  update public.cobrancas set status = 'cancelada' where estabelecimento_id = s.estabelecimento_id and status = 'aberta';
  update public.estabelecimentos set plano = 'gratis', plano_novo = null, plano_muda_em = null where id = s.estabelecimento_id;
  return true;
end $$;

-- A troca marcada também muda a assinatura.
create or replace function public.conferir_planos() returns setof uuid
language plpgsql security definer set search_path = '' as $$
begin
  with trocadas as (
    update public.estabelecimentos set plano = plano_novo, plano_novo = null, plano_muda_em = null
    where plano_muda_em <= now() returning id, plano
  )
  update public.assinaturas s set
    plano = case when t.plano = 'gratis' then s.plano else t.plano end,
    status = case when t.plano = 'gratis' then 'encerrada' else s.status end
  from trocadas t where s.estabelecimento_id = t.id and s.status in ('ativa', 'cancelada');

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

revoke all on function public.inicio_da_cobranca(uuid, text), public.assumir_assinatura(uuid, timestamptz), public.ativar_assinatura(uuid),
  public.pagar_cartao(uuid, text, integer, timestamptz), public.pagar_pix(uuid, timestamptz), public.encerrar_assinatura(uuid) from public, anon, authenticated;
grant execute on function public.inicio_da_cobranca(uuid, text), public.ativar_assinatura(uuid),
  public.pagar_cartao(uuid, text, integer, timestamptz), public.pagar_pix(uuid, timestamptz), public.encerrar_assinatura(uuid) to service_role;
