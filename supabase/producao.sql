-- Bicuíra Fideliza — estrutura completa do banco (gerado por scripts/gerar-sql-producao.mjs).
-- Cole tudo no Supabase → SQL Editor → Run, UMA vez, num projeto novo.
-- Não contém dados de teste nem logins.

-- ===== 20261016000100_estrutura.sql =====
-- Bicuíra Fideliza — estrutura base (tabelas, relações e restrições)
-- Convenções:
--   • dinheiro em centavos inteiros (int)
--   • datas em timestamptz (UTC no banco, exibidas em America/Sao_Paulo)
--   • toda tabela de dados de estabelecimento carrega estabelecimento_id
--   • chaves compostas (estabelecimento_id, id) impedem ligar registros de estabelecimentos diferentes

-- ---------------------------------------------------------------------------
-- Estabelecimentos
-- ---------------------------------------------------------------------------
create table public.estabelecimentos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60)
    -- caminhos usados pelo próprio sistema não podem virar página de estabelecimento
    check (slug not in ('painel', 'admin', 'entrar', 'sair', 'api', 'privacidade',
                        'cartao', 'static', 'public', 'auth', 'favicon-ico', 'robots-txt',
                        'sitemap-xml', 'manifest', 'bicuira', 'fideliza')),
  nome text not null check (char_length(btrim(nome)) between 2 and 80),
  logo_path text,
  cor_primaria text not null default '#3F3F46' check (cor_primaria ~ '^#[0-9A-Fa-f]{6}$'),
  cor_secundaria text not null default '#F4F4F5' check (cor_secundaria ~ '^#[0-9A-Fa-f]{6}$'),
  gasto_minimo_centavos int not null default 1500 check (gasto_minimo_centavos >= 0),
  dias_inatividade int not null default 30 check (dias_inatividade between 1 and 365),
  max_personalizadas_semana int not null default 2 check (max_personalizadas_semana between 0 and 14),
  contato_privacidade text,             -- e-mail/telefone para pedidos LGPD (aparece na política)
  versao_politica int not null default 1 check (versao_politica >= 1),
  ativo boolean not null default true,
  -- cobrança: apenas informativo no piloto
  cobranca_plano text,
  cobranca_status text,
  cobranca_vencimento date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Planos (morador / turista)
-- ---------------------------------------------------------------------------
create table public.planos (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos (id) on delete cascade,
  tipo text not null check (tipo in ('morador', 'turista')),
  ativo boolean not null default true,
  carimbos_meta int not null check (carimbos_meta between 1 and 30),
  recompensa_texto text not null check (char_length(btrim(recompensa_texto)) between 2 and 60),
  unique (estabelecimento_id, tipo)
);

-- ---------------------------------------------------------------------------
-- Perfis de acesso (vinculam um login do Supabase Auth a um papel)
-- Hoje: um dono por estabelecimento. O modelo já aceita vários.
-- ---------------------------------------------------------------------------
create table public.perfis (
  user_id uuid primary key references auth.users (id) on delete cascade,
  papel text not null check (papel in ('super_admin', 'dono')),
  estabelecimento_id uuid references public.estabelecimentos (id) on delete cascade,
  criado_em timestamptz not null default now(),
  check (
    (papel = 'super_admin' and estabelecimento_id is null)
    or (papel = 'dono' and estabelecimento_id is not null)
  )
);
create index perfis_estabelecimento_idx on public.perfis (estabelecimento_id);

-- ---------------------------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------------------------
create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos (id) on delete cascade,
  nome text not null,
  telefone text check (telefone ~ '^\+55[1-9][0-9]9[0-9]{8}$'),   -- celular brasileiro E.164
  -- 1 letra (sem O, I, L) + 4 números
  codigo text not null check (codigo ~ '^[A-HJKMNP-Z][0-9]{4}$'),
  plano_tipo text not null check (plano_tipo in ('morador', 'turista')),
  carimbos_atuais int not null default 0 check (carimbos_atuais >= 0),  -- cache do saldo do registro de eventos
  ciclo int not null default 1 check (ciclo >= 1),                      -- aumenta a cada resgate
  recompensa_desde timestamptz,                                        -- quando o cartão completou
  ultima_visita_em timestamptz,
  token_cartao text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  anonimizado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, id),
  unique (estabelecimento_id, telefone),
  unique (estabelecimento_id, codigo),
  check (telefone is not null or anonimizado_em is not null)
);
create index clientes_nome_idx on public.clientes (estabelecimento_id, lower(nome));
create index clientes_ultima_visita_idx on public.clientes (estabelecimento_id, ultima_visita_em);

-- ---------------------------------------------------------------------------
-- Visitas
-- ---------------------------------------------------------------------------
create table public.visitas (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  cliente_id uuid not null,
  valor_centavos int not null check (valor_centavos between 0 and 100000000),
  descricao text check (char_length(descricao) <= 200),
  gerou_carimbo boolean not null default false,
  ciclo int not null,
  registrado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  editado_em timestamptz,
  desfeita_em timestamptz,    -- "Desfazer" logo após registrar; visitas desfeitas não contam nas métricas
  unique (estabelecimento_id, id),
  foreign key (estabelecimento_id, cliente_id)
    references public.clientes (estabelecimento_id, id) on delete cascade
);
create index visitas_cliente_idx on public.visitas (cliente_id, criado_em);
create index visitas_estabelecimento_idx on public.visitas (estabelecimento_id, criado_em);

-- ---------------------------------------------------------------------------
-- Eventos de carimbo — registro IMUTÁVEL (só inserção)
-- delta: +1, -1, -N (resgate / ajustes) ; saldo_apos: carimbos depois do evento
-- ---------------------------------------------------------------------------
create table public.eventos_carimbo (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  cliente_id uuid not null,
  tipo text not null check (tipo in (
    'visita',          -- carimbo gerado por visita
    'manual_mais',     -- +1 manual
    'manual_menos',    -- -1 manual
    'resgate',         -- recompensa entregue, cartão volta a 0
    'troca_plano',     -- carimbos limitados ao máximo do novo plano
    'ajuste_edicao',   -- edição de visita ganhou/perdeu carimbo
    'desfazer'         -- compensa um evento anterior
  )),
  delta int not null,
  saldo_apos int not null check (saldo_apos >= 0),
  ciclo int not null,
  visita_id uuid references public.visitas (id) on delete set null,
  evento_desfeito_id uuid references public.eventos_carimbo (id),
  motivo text check (char_length(motivo) <= 200),
  dados jsonb not null default '{}'::jsonb,
  criado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  foreign key (estabelecimento_id, cliente_id)
    references public.clientes (estabelecimento_id, id) on delete cascade
);
create index eventos_carimbo_cliente_idx on public.eventos_carimbo (cliente_id, criado_em);
create index eventos_carimbo_estab_tipo_idx on public.eventos_carimbo (estabelecimento_id, tipo, criado_em);

-- ---------------------------------------------------------------------------
-- Consentimentos (LGPD)
-- ---------------------------------------------------------------------------
create table public.consentimentos (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  cliente_id uuid not null,
  versao_texto int not null,
  aceito_em timestamptz not null default now(),
  ip_hash text,
  foreign key (estabelecimento_id, cliente_id)
    references public.clientes (estabelecimento_id, id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Wallet
-- ---------------------------------------------------------------------------
create table public.passes (
  cliente_id uuid primary key,
  estabelecimento_id uuid not null,
  serial text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  apple_auth_token text not null default encode(extensions.gen_random_bytes(24), 'hex'),
  google_object_id text unique,
  versao int not null default 1,
  mensagem_atual text,            -- última notificação (mostrada no cartão web e no Wallet)
  mensagem_em timestamptz,
  atualizado_em timestamptz not null default now(),
  foreign key (estabelecimento_id, cliente_id)
    references public.clientes (estabelecimento_id, id) on delete cascade
);

create table public.dispositivos_apple (
  device_library_id text primary key,
  push_token text not null,
  criado_em timestamptz not null default now()
);

create table public.registros_apple (
  device_library_id text not null references public.dispositivos_apple (device_library_id) on delete cascade,
  serial text not null references public.passes (serial) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (device_library_id, serial)
);

-- ---------------------------------------------------------------------------
-- Notificações
-- ---------------------------------------------------------------------------
create table public.automacoes (
  estabelecimento_id uuid not null references public.estabelecimentos (id) on delete cascade,
  tipo text not null check (tipo in ('falta_pouco', 'recompensa_disponivel', 'sentimos_falta', 'recompensa_esquecida')),
  ativa_morador boolean not null default true,
  ativa_turista boolean not null default true,
  primary key (estabelecimento_id, tipo)
);

create table public.campanhas (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references public.estabelecimentos (id) on delete cascade,
  texto text not null,
  publico jsonb not null,           -- { "tipo": "todos" | "moradores" | ... , "clientes": [...] }
  agendada_para timestamptz,
  status text not null default 'agendada' check (status in ('agendada', 'enviando', 'enviada', 'cancelada')),
  total_alvo int,
  total_enviados int,
  total_pulados int,
  criada_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, id)
);

create table public.envios (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null,
  cliente_id uuid not null,
  campanha_id uuid,
  automacao_tipo text,
  origem text not null check (origem in ('personalizada', 'automatica')),
  texto text not null,
  status text not null check (status in ('enviado', 'pulado', 'falhou')),   -- nunca "entregue"
  motivo text,
  canais text[] not null default '{}',
  criado_em timestamptz not null default now(),
  foreign key (estabelecimento_id, cliente_id)
    references public.clientes (estabelecimento_id, id) on delete cascade,
  foreign key (estabelecimento_id, campanha_id)
    references public.campanhas (estabelecimento_id, id) on delete cascade
);
create index envios_cliente_idx on public.envios (cliente_id, criado_em);

-- ---------------------------------------------------------------------------
-- Auditoria (só inserção)
-- ---------------------------------------------------------------------------
create table public.auditoria (
  id bigint generated always as identity primary key,
  estabelecimento_id uuid references public.estabelecimentos (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  acao text not null,
  alvo_tipo text,
  alvo_id text,
  antes jsonb,
  depois jsonb,
  user_agent text,
  ip_hash text,
  criado_em timestamptz not null default now()
);
create index auditoria_estab_idx on public.auditoria (estabelecimento_id, criado_em desc);

-- ---------------------------------------------------------------------------
-- Limite de requisições do formulário público (sem Redis)
-- ---------------------------------------------------------------------------
create table public.limites_requisicao (
  chave text not null,
  janela_inicio timestamptz not null,
  contagem int not null default 0,
  primary key (chave, janela_inicio)
);

-- ---------------------------------------------------------------------------
-- Gatilhos
-- ---------------------------------------------------------------------------
create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create trigger estabelecimentos_atualizado_em
  before update on public.estabelecimentos
  for each row execute function public.tocar_atualizado_em();

-- Todo estabelecimento novo nasce com os dois planos e as quatro automações padrão
create function public.criar_padroes_estabelecimento() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.planos (estabelecimento_id, tipo, carimbos_meta, recompensa_texto) values
    (new.id, 'morador', 10, '1 prato'),
    (new.id, 'turista', 5, '1 sobremesa');

  insert into public.automacoes (estabelecimento_id, tipo, ativa_morador, ativa_turista) values
    (new.id, 'falta_pouco', true, true),
    (new.id, 'recompensa_disponivel', true, true),
    (new.id, 'sentimos_falta', true, false),   -- turistas: desligada por padrão
    (new.id, 'recompensa_esquecida', true, true);
  return new;
end $$;

create trigger estabelecimentos_padroes
  after insert on public.estabelecimentos
  for each row execute function public.criar_padroes_estabelecimento();

-- Registros imutáveis: bloqueia update/delete até para quem tiver permissão de tabela
create function public.bloquear_alteracao() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Registro imutável: % não permite %', tg_table_name, tg_op;
end $$;

create trigger eventos_carimbo_imutavel
  before update or delete on public.eventos_carimbo
  for each row when (pg_trigger_depth() = 0)
  execute function public.bloquear_alteracao();

create trigger auditoria_imutavel
  before update or delete on public.auditoria
  for each row when (pg_trigger_depth() = 0)
  execute function public.bloquear_alteracao();

-- ===== 20261016000200_seguranca.sql =====
-- Bicuíra Fideliza — permissões e Row Level Security
--
-- Modelo:
--   • anon (público)   → não acessa nenhuma tabela. Cadastro e cartão web passam por rotas
--                         do servidor, que usam a chave secreta e validam slug/token.
--   • authenticated    → super admin vê e edita tudo; dono apenas LÊ o próprio estabelecimento.
--                         Alterações do dono (visitas, carimbos, resgates…) acontecem só por
--                         funções do banco que conferem o estabelecimento (etapa 4).
--   • service_role     → usado apenas no servidor (rotas, tarefas agendadas, Wallet).

-- ---------------------------------------------------------------------------
-- Funções auxiliares (security definer para não cair em recursão no RLS de perfis)
-- ---------------------------------------------------------------------------
create function public.eh_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis
    where user_id = (select auth.uid()) and papel = 'super_admin'
  )
$$;

create function public.meu_estabelecimento() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.estabelecimento_id
  from public.perfis p
  join public.estabelecimentos e on e.id = p.estabelecimento_id
  where p.user_id = (select auth.uid()) and p.papel = 'dono'
  limit 1
$$;

-- pode ler/operar dados deste estabelecimento?
create function public.pode_acessar(estab uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_super_admin() or estab = public.meu_estabelecimento()
$$;

revoke all on function public.eh_super_admin() from public, anon;
revoke all on function public.meu_estabelecimento() from public, anon;
revoke all on function public.pode_acessar(uuid) from public, anon;
grant execute on function public.eh_super_admin() to authenticated, service_role;
grant execute on function public.meu_estabelecimento() to authenticated, service_role;
grant execute on function public.pode_acessar(uuid) to authenticated, service_role;

-- funções internas de gatilho não são chamáveis pela API
revoke all on function public.tocar_atualizado_em() from public, anon, authenticated;
revoke all on function public.criar_padroes_estabelecimento() from public, anon, authenticated;
revoke all on function public.bloquear_alteracao() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Permissões de tabela: começa do zero e libera só o necessário
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'estabelecimentos', 'planos', 'perfis', 'clientes', 'visitas', 'eventos_carimbo',
    'consentimentos', 'passes', 'dispositivos_apple', 'registros_apple', 'automacoes',
    'campanhas', 'envios', 'auditoria', 'limites_requisicao'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;


-- Leitura para usuários logados (o RLS filtra as linhas)
grant select on public.estabelecimentos, public.planos, public.perfis, public.clientes,
  public.visitas, public.eventos_carimbo, public.automacoes, public.campanhas,
  public.envios, public.auditoria, public.passes
  to authenticated;

-- Escrita direta: somente o super admin (configuração). O RLS confirma o papel.
grant insert, update, delete on public.estabelecimentos, public.planos, public.perfis to authenticated;
grant update on public.automacoes to authenticated;

-- ---------------------------------------------------------------------------
-- Políticas
-- ---------------------------------------------------------------------------

-- estabelecimentos
create policy "ler estabelecimento" on public.estabelecimentos
  for select to authenticated using (public.pode_acessar(id));
create policy "super admin cria estabelecimento" on public.estabelecimentos
  for insert to authenticated with check (public.eh_super_admin());
create policy "super admin edita estabelecimento" on public.estabelecimentos
  for update to authenticated using (public.eh_super_admin()) with check (public.eh_super_admin());
create policy "super admin remove estabelecimento" on public.estabelecimentos
  for delete to authenticated using (public.eh_super_admin());

-- planos (dono só lê: não edita regras do programa)
create policy "ler planos" on public.planos
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "super admin cria planos" on public.planos
  for insert to authenticated with check (public.eh_super_admin());
create policy "super admin edita planos" on public.planos
  for update to authenticated using (public.eh_super_admin()) with check (public.eh_super_admin());
create policy "super admin remove planos" on public.planos
  for delete to authenticated using (public.eh_super_admin());

-- perfis
create policy "ler o próprio perfil" on public.perfis
  for select to authenticated using (user_id = (select auth.uid()) or public.eh_super_admin());
create policy "super admin cria perfis" on public.perfis
  for insert to authenticated with check (public.eh_super_admin());
create policy "super admin edita perfis" on public.perfis
  for update to authenticated using (public.eh_super_admin()) with check (public.eh_super_admin());
create policy "super admin remove perfis" on public.perfis
  for delete to authenticated using (public.eh_super_admin());

-- dados operacionais: leitura restrita ao próprio estabelecimento
create policy "ler clientes" on public.clientes
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ler visitas" on public.visitas
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ler eventos de carimbo" on public.eventos_carimbo
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ler passes" on public.passes
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ler campanhas" on public.campanhas
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ler envios" on public.envios
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ler auditoria" on public.auditoria
  for select to authenticated using (
    public.eh_super_admin() or estabelecimento_id = public.meu_estabelecimento()
  );

-- automações: dono liga/desliga as do próprio estabelecimento
create policy "ler automações" on public.automacoes
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
create policy "ligar e desligar automações" on public.automacoes
  for update to authenticated
  using (public.pode_acessar(estabelecimento_id))
  with check (public.pode_acessar(estabelecimento_id));

-- consentimentos, dispositivos_apple, registros_apple, limites_requisicao:
-- nenhuma política para authenticated/anon ⇒ só o servidor (service_role) acessa.

-- ===== 20261016000300_logos.sql =====
-- Logos dos estabelecimentos: leitura pública (aparecem na página, no cartão e no Wallet).
-- O envio é feito só pelo servidor (/admin), com a chave secreta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- ===== 20261016000400_cadastro.sql =====
-- Cadastro público de clientes e limite de requisições.
-- Chamadas somente pelo servidor (service_role); o público nunca acessa direto.

-- ---------------------------------------------------------------------------
-- Limite de requisições por janela de tempo. Devolve true se ainda pode.
-- ---------------------------------------------------------------------------
create function public.consumir_limite(p_chave text, p_maximo int, p_janela_segundos int)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_inicio timestamptz := to_timestamp(floor(extract(epoch from now()) / p_janela_segundos) * p_janela_segundos);
  v_contagem int;
begin
  insert into public.limites_requisicao as l (chave, janela_inicio, contagem)
  values (p_chave, v_inicio, 1)
  on conflict (chave, janela_inicio) do update set contagem = l.contagem + 1
  returning contagem into v_contagem;

  -- limpeza ocasional de janelas antigas
  if random() < 0.01 then
    delete from public.limites_requisicao where janela_inicio < now() - interval '1 day';
  end if;

  return v_contagem <= p_maximo;
end $$;

-- ---------------------------------------------------------------------------
-- Código do cartão: 1 letra (sem O, I, L) + 4 números, único no estabelecimento
-- ---------------------------------------------------------------------------
create function public.gerar_codigo_cartao(p_estabelecimento uuid)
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
    ) then
      return v_codigo;
    end if;
  end loop;
  raise exception 'Não foi possível gerar um código livre';
end $$;

-- ---------------------------------------------------------------------------
-- Cadastro: cria o cliente ou devolve o cartão já existente (mesmo telefone).
-- Resultado: { status: 'criado' | 'existente' | 'inativo' | 'nao_encontrado' | 'plano_invalido', token, codigo }
-- Nunca devolve dados do cadastro existente além do token do próprio cartão.
-- ---------------------------------------------------------------------------
create function public.cadastrar_cliente(
  p_slug text,
  p_nome text,
  p_telefone text,
  p_plano text,
  p_ip_hash text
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

  -- já tem cartão? devolve o mesmo (é assim que se recupera ao trocar de celular)
  select * into v_cliente from public.clientes
  where estabelecimento_id = v_estab.id and telefone = p_telefone and anonimizado_em is null;
  if found then
    return jsonb_build_object('status', 'existente', 'token', v_cliente.token_cartao, 'codigo', v_cliente.codigo);
  end if;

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

  begin
    insert into public.clientes (estabelecimento_id, nome, telefone, codigo, plano_tipo)
    values (v_estab.id, btrim(p_nome), p_telefone, public.gerar_codigo_cartao(v_estab.id), v_plano)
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
  insert into public.consentimentos (estabelecimento_id, cliente_id, versao_texto, ip_hash)
  values (v_estab.id, v_cliente.id, v_estab.versao_politica, p_ip_hash);
  insert into public.auditoria (estabelecimento_id, acao, alvo_tipo, alvo_id, depois, ip_hash)
  values (v_estab.id, 'cliente.cadastro', 'cliente', v_cliente.id::text,
          jsonb_build_object('codigo', v_cliente.codigo, 'plano', v_plano), p_ip_hash);

  return jsonb_build_object('status', 'criado', 'token', v_cliente.token_cartao, 'codigo', v_cliente.codigo);
end $$;

revoke all on function public.consumir_limite(text, int, int) from public, anon, authenticated;
revoke all on function public.gerar_codigo_cartao(uuid) from public, anon, authenticated;
revoke all on function public.cadastrar_cliente(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.consumir_limite(text, int, int) to service_role;
grant execute on function public.gerar_codigo_cartao(uuid) to service_role;
grant execute on function public.cadastrar_cliente(text, text, text, text, text) to service_role;

-- ===== 20261016000500_operacao.sql =====
-- Operação do dono: visitas, carimbos, resgate, troca de plano, edição e "desfazer".
-- Todas as funções:
--   • conferem que o cliente é do estabelecimento do login (meu_estabelecimento())
--   • travam a linha do cliente (FOR UPDATE) → dois cliques não geram carimbo duplicado
--   • gravam o evento imutável de carimbo, a auditoria e aumentam a versão do cartão (Wallet)

-- ---------------------------------------------------------------------------
-- Auxiliares internas
-- ---------------------------------------------------------------------------
create function public._erro(p_codigo text, p_mensagem text) returns void
language plpgsql as $$
begin
  -- o código vem antes de ":" para o app mostrar a mensagem certa
  raise exception '%: %', p_codigo, p_mensagem using errcode = 'P0001';
end $$;

-- Cliente travado para alteração, conferindo o estabelecimento do login e se está ativo
create function public._cliente_para_operar(p_cliente uuid) returns public.clientes
language plpgsql security definer set search_path = '' as $$
declare
  v_cliente public.clientes;
  v_estab uuid := public.meu_estabelecimento();
begin
  if v_estab is null then
    perform public._erro('sem_permissao', 'Login sem estabelecimento');
  end if;
  if not exists (select 1 from public.estabelecimentos where id = v_estab and ativo) then
    perform public._erro('inativo', 'Estabelecimento desativado');
  end if;
  select * into v_cliente from public.clientes
  where id = p_cliente and estabelecimento_id = v_estab
  for update;
  if not found or v_cliente.anonimizado_em is not null then
    perform public._erro('nao_encontrado', 'Cliente não encontrado');
  end if;
  return v_cliente;
end $$;

create function public._meta_do_plano(p_estab uuid, p_plano text) returns int
language sql stable security definer set search_path = '' as $$
  select carimbos_meta from public.planos where estabelecimento_id = p_estab and tipo = p_plano
$$;

-- Atualiza o saldo do cliente, a data da recompensa e a versão do cartão no Wallet
create function public._aplicar_saldo(p_cliente public.clientes, p_novo_saldo int, p_meta int, p_novo_ciclo int default null)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.clientes set
    carimbos_atuais = p_novo_saldo,
    ciclo = coalesce(p_novo_ciclo, ciclo),
    recompensa_desde = case
      when p_novo_saldo >= p_meta then coalesce(recompensa_desde, now())
      else null
    end
  where id = p_cliente.id;
  update public.passes set versao = versao + 1, atualizado_em = now() where cliente_id = p_cliente.id;
end $$;

create function public._auditar(
  p_estab uuid, p_acao text, p_alvo_tipo text, p_alvo_id text, p_antes jsonb, p_depois jsonb,
  p_user_agent text, p_ip_hash text
) returns void
language sql security definer set search_path = '' as $$
  insert into public.auditoria (estabelecimento_id, user_id, acao, alvo_tipo, alvo_id, antes, depois, user_agent, ip_hash)
  values (p_estab, (select auth.uid()), p_acao, p_alvo_tipo, p_alvo_id, p_antes, p_depois, left(p_user_agent, 300), p_ip_hash)
$$;

-- Resultado padrão: estado do cartão depois da operação
create function public._estado(p_cliente uuid, p_extra jsonb default '{}') returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'cliente_id', c.id,
    'nome', c.nome,
    'carimbos', c.carimbos_atuais,
    'meta', p.carimbos_meta,
    'recompensa', p.recompensa_texto,
    'recompensa_disponivel', c.carimbos_atuais >= p.carimbos_meta,
    'plano', c.plano_tipo,
    'token', c.token_cartao
  ) || p_extra
  from public.clientes c
  join public.planos p on p.estabelecimento_id = c.estabelecimento_id and p.tipo = c.plano_tipo
  where c.id = p_cliente
$$;

-- ---------------------------------------------------------------------------
-- Registrar visita
-- ---------------------------------------------------------------------------
create function public.registrar_visita(
  p_cliente uuid, p_valor_centavos int, p_descricao text, p_user_agent text default null, p_ip_hash text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes := public._cliente_para_operar(p_cliente);
  v_meta int := public._meta_do_plano(c.estabelecimento_id, c.plano_tipo);
  v_minimo int := (select gasto_minimo_centavos from public.estabelecimentos where id = c.estabelecimento_id);
  v_motivo text := null;
  v_gera boolean;
  v_visita uuid;
begin
  if p_valor_centavos is null or p_valor_centavos < 0 or p_valor_centavos > 100000000 then
    perform public._erro('valor_invalido', 'Valor inválido');
  end if;

  if p_valor_centavos < v_minimo then
    v_motivo := 'abaixo_minimo';
  elsif c.carimbos_atuais >= v_meta then
    v_motivo := 'cartao_cheio';
  end if;
  v_gera := v_motivo is null;

  insert into public.visitas (estabelecimento_id, cliente_id, valor_centavos, descricao, gerou_carimbo, ciclo, registrado_por)
  values (c.estabelecimento_id, c.id, p_valor_centavos, nullif(btrim(p_descricao), ''), v_gera, c.ciclo, (select auth.uid()))
  returning id into v_visita;

  update public.clientes set ultima_visita_em = now() where id = c.id;

  if v_gera then
    insert into public.eventos_carimbo (estabelecimento_id, cliente_id, tipo, delta, saldo_apos, ciclo, visita_id, criado_por)
    values (c.estabelecimento_id, c.id, 'visita', 1, c.carimbos_atuais + 1, c.ciclo, v_visita, (select auth.uid()));
    perform public._aplicar_saldo(c, c.carimbos_atuais + 1, v_meta);
  end if;

  perform public._auditar(c.estabelecimento_id, 'visita.registrar', 'visita', v_visita::text, null,
    jsonb_build_object('cliente', c.codigo, 'valor_centavos', p_valor_centavos, 'gerou_carimbo', v_gera),
    p_user_agent, p_ip_hash);

  return public._estado(c.id, jsonb_build_object(
    'visita_id', v_visita,
    'gerou_carimbo', v_gera,
    'motivo', v_motivo,
    'completou', v_gera and c.carimbos_atuais + 1 = v_meta,
    'falta_um', v_gera and c.carimbos_atuais + 1 = v_meta - 1
  ));
end $$;

-- ---------------------------------------------------------------------------
-- +1 / −1 carimbo manual
-- ---------------------------------------------------------------------------
create function public.ajustar_carimbos(
  p_cliente uuid, p_delta int, p_motivo text default null, p_user_agent text default null, p_ip_hash text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes := public._cliente_para_operar(p_cliente);
  v_meta int := public._meta_do_plano(c.estabelecimento_id, c.plano_tipo);
  v_novo int := c.carimbos_atuais + p_delta;
  v_evento uuid;
begin
  if p_delta not in (1, -1) then
    perform public._erro('delta_invalido', 'Ajuste deve ser +1 ou -1');
  end if;
  if v_novo < 0 then
    perform public._erro('limite', 'O cartão já está sem carimbos');
  end if;
  if v_novo > v_meta then
    perform public._erro('limite', 'O cartão já está completo');
  end if;

  insert into public.eventos_carimbo (estabelecimento_id, cliente_id, tipo, delta, saldo_apos, ciclo, motivo, criado_por)
  values (c.estabelecimento_id, c.id, case when p_delta > 0 then 'manual_mais' else 'manual_menos' end,
          p_delta, v_novo, c.ciclo, nullif(btrim(p_motivo), ''), (select auth.uid()))
  returning id into v_evento;
  perform public._aplicar_saldo(c, v_novo, v_meta);

  perform public._auditar(c.estabelecimento_id, case when p_delta > 0 then 'carimbo.mais' else 'carimbo.menos' end,
    'cliente', c.id::text, jsonb_build_object('carimbos', c.carimbos_atuais),
    jsonb_build_object('carimbos', v_novo, 'motivo', p_motivo), p_user_agent, p_ip_hash);

  return public._estado(c.id, jsonb_build_object(
    'evento_id', v_evento,
    'completou', p_delta > 0 and v_novo = v_meta,
    'falta_um', p_delta > 0 and v_novo = v_meta - 1
  ));
end $$;

-- ---------------------------------------------------------------------------
-- Resgatar recompensa (só com cartão cheio): volta a 0 e começa novo ciclo
-- ---------------------------------------------------------------------------
create function public.resgatar(p_cliente uuid, p_user_agent text default null, p_ip_hash text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes := public._cliente_para_operar(p_cliente);
  v_meta int := public._meta_do_plano(c.estabelecimento_id, c.plano_tipo);
  v_recompensa text := (select recompensa_texto from public.planos where estabelecimento_id = c.estabelecimento_id and tipo = c.plano_tipo);
begin
  if c.carimbos_atuais < v_meta then
    perform public._erro('incompleto', 'A recompensa só pode ser resgatada com o cartão completo');
  end if;

  insert into public.eventos_carimbo (estabelecimento_id, cliente_id, tipo, delta, saldo_apos, ciclo, dados, criado_por)
  values (c.estabelecimento_id, c.id, 'resgate', -c.carimbos_atuais, 0, c.ciclo,
          jsonb_build_object('recompensa', v_recompensa, 'meta', v_meta), (select auth.uid()));
  perform public._aplicar_saldo(c, 0, v_meta, c.ciclo + 1);

  perform public._auditar(c.estabelecimento_id, 'recompensa.resgatar', 'cliente', c.id::text,
    jsonb_build_object('carimbos', c.carimbos_atuais, 'ciclo', c.ciclo),
    jsonb_build_object('carimbos', 0, 'ciclo', c.ciclo + 1, 'recompensa', v_recompensa), p_user_agent, p_ip_hash);

  return public._estado(c.id, jsonb_build_object('recompensa_entregue', v_recompensa));
end $$;

-- ---------------------------------------------------------------------------
-- Trocar plano: mantém carimbos, limitados ao máximo do novo plano
-- ---------------------------------------------------------------------------
create function public.trocar_plano(p_cliente uuid, p_plano text, p_user_agent text default null, p_ip_hash text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes := public._cliente_para_operar(p_cliente);
  v_meta_antiga int := public._meta_do_plano(c.estabelecimento_id, c.plano_tipo);
  v_meta int;
  v_novo int;
begin
  if p_plano = c.plano_tipo then
    perform public._erro('mesmo_plano', 'O cliente já está nesse plano');
  end if;
  select carimbos_meta into v_meta from public.planos
  where estabelecimento_id = c.estabelecimento_id and tipo = p_plano and ativo;
  if v_meta is null then
    perform public._erro('plano_invalido', 'Plano não disponível');
  end if;
  v_novo := least(c.carimbos_atuais, v_meta);

  update public.clientes set plano_tipo = p_plano where id = c.id;
  insert into public.eventos_carimbo (estabelecimento_id, cliente_id, tipo, delta, saldo_apos, ciclo, dados, criado_por)
  values (c.estabelecimento_id, c.id, 'troca_plano', v_novo - c.carimbos_atuais, v_novo, c.ciclo,
          jsonb_build_object('de', c.plano_tipo, 'para', p_plano), (select auth.uid()));
  perform public._aplicar_saldo(c, v_novo, v_meta);

  perform public._auditar(c.estabelecimento_id, 'cliente.trocar_plano', 'cliente', c.id::text,
    jsonb_build_object('plano', c.plano_tipo, 'carimbos', c.carimbos_atuais),
    jsonb_build_object('plano', p_plano, 'carimbos', v_novo), p_user_agent, p_ip_hash);

  return public._estado(c.id, jsonb_build_object('completou', v_novo >= v_meta and c.carimbos_atuais < v_meta_antiga));
end $$;

-- ---------------------------------------------------------------------------
-- Editar visita (corrigir valor/descrição). Ajusta o carimbo se cruzar o mínimo,
-- exceto se já houve resgate depois da visita (aí só corrige o valor e avisa).
-- ---------------------------------------------------------------------------
create function public.editar_visita(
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

-- ---------------------------------------------------------------------------
-- Desfazer (logo após um engano): visita registrada ou +1/−1 manual.
-- Vale por 10 minutos e só se não houve resgate depois. Gera evento compensatório.
-- ---------------------------------------------------------------------------
create function public.desfazer_visita(p_visita uuid, p_user_agent text default null, p_ip_hash text default null)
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

create function public.desfazer_ajuste(p_evento uuid, p_user_agent text default null, p_ip_hash text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  e public.eventos_carimbo;
  c public.clientes;
  v_meta int;
  v_novo int;
begin
  select * into e from public.eventos_carimbo
  where id = p_evento and estabelecimento_id = public.meu_estabelecimento() and tipo in ('manual_mais', 'manual_menos');
  if not found then
    perform public._erro('nao_encontrado', 'Ajuste não encontrado');
  end if;
  c := public._cliente_para_operar(e.cliente_id);
  if e.criado_em < now() - interval '10 minutes' or e.ciclo < c.ciclo
     or exists (select 1 from public.eventos_carimbo where evento_desfeito_id = e.id) then
    perform public._erro('expirado', 'Não dá mais para desfazer este ajuste');
  end if;
  v_meta := public._meta_do_plano(c.estabelecimento_id, c.plano_tipo);
  v_novo := c.carimbos_atuais - e.delta;
  if v_novo < 0 or v_novo > v_meta then
    perform public._erro('limite', 'Não dá para desfazer: o saldo ficaria fora do limite');
  end if;

  insert into public.eventos_carimbo (estabelecimento_id, cliente_id, tipo, delta, saldo_apos, ciclo, evento_desfeito_id, criado_por)
  values (c.estabelecimento_id, c.id, 'desfazer', -e.delta, v_novo, c.ciclo, e.id, (select auth.uid()));
  perform public._aplicar_saldo(c, v_novo, v_meta);

  perform public._auditar(c.estabelecimento_id, 'carimbo.desfazer', 'cliente', c.id::text,
    jsonb_build_object('carimbos', c.carimbos_atuais), jsonb_build_object('carimbos', v_novo), p_user_agent, p_ip_hash);
  return public._estado(c.id);
end $$;

-- ---------------------------------------------------------------------------
-- Resumo por cliente para a lista do painel (o RLS das tabelas vale: security_invoker)
-- ---------------------------------------------------------------------------
create view public.clientes_resumo with (security_invoker = true) as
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
  c.carimbos_atuais >= p.carimbos_meta as recompensa_disponivel,
  c.recompensa_desde,
  c.criado_em,
  c.ultima_visita_em,
  coalesce(c.ultima_visita_em, c.criado_em) < now() - make_interval(days => e.dias_inatividade) as inativo,
  coalesce(v.total_visitas, 0) as total_visitas,
  coalesce(v.total_gasto_centavos, 0) as total_gasto_centavos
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
-- Permissões: só usuários logados chamam (e as funções conferem o estabelecimento)
-- ---------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public._erro(text, text)',
    'public._cliente_para_operar(uuid)',
    'public._meta_do_plano(uuid, text)',
    'public._aplicar_saldo(public.clientes, int, int, int)',
    'public._auditar(uuid, text, text, text, jsonb, jsonb, text, text)',
    'public._estado(uuid, jsonb)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;

  foreach f in array array[
    'public.registrar_visita(uuid, int, text, text, text)',
    'public.ajustar_carimbos(uuid, int, text, text, text)',
    'public.resgatar(uuid, text, text)',
    'public.trocar_plano(uuid, text, text, text)',
    'public.editar_visita(uuid, int, text, text, text)',
    'public.desfazer_visita(uuid, text, text)',
    'public.desfazer_ajuste(uuid, text, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- ===== 20261016000600_metricas.sql =====
-- Métricas do painel. Roda com as permissões de quem chama (o RLS vale):
-- o dono só enxerga o próprio estabelecimento.
--
-- Definições (ver docs/DECISOES.md):
--   • visita de retorno = qualquer visita do cliente que não seja a primeira dele
--   • clientes que retornaram = clientes com pelo menos 1 visita de retorno no período
--   • taxa de retorno = clientes que retornaram ÷ clientes com alguma visita no período
--   • ticket médio = gasto em visitas de retorno ÷ nº de visitas de retorno
--   • plano = plano atual do cliente
--   • visitas desfeitas não contam; clientes com dados apagados (LGPD) continuam nos números,
--     mas não entram em "inativos"
create function public.metricas(p_desde timestamptz, p_plano text default null, p_estab uuid default null)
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
  select count(*)::int as n
  from public.eventos_carimbo e
  join clientes_f c on c.id = e.cliente_id
  where e.tipo = 'resgate' and (p_desde is null or e.criado_em >= p_desde)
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

revoke all on function public.metricas(timestamptz, text, uuid) from public, anon;
grant execute on function public.metricas(timestamptz, text, uuid) to authenticated, service_role;

-- ===== 20261016000700_notificacoes.sql =====
-- Notificações pelo cartão (Wallet + cartão web).

-- Ciclo do cartão no momento do envio: "falta pouco" e "recompensa disponível" saem uma vez por ciclo
alter table public.envios add column ciclo int;
create index envios_cliente_tipo_idx on public.envios (cliente_id, automacao_tipo, criado_em desc);
create index campanhas_agendadas_idx on public.campanhas (agendada_para) where status = 'agendada';

-- O dono vê o próprio envio/campanha pelo RLS (já existente). Criação e envio passam pelo servidor.

-- ---------------------------------------------------------------------------
-- Candidatos às automáticas diárias (chamado pela tarefa agendada, só no servidor)
--   • sentimos_falta: sem visita há X dias (X = dias de inatividade), uma vez por período de inatividade
--   • recompensa_esquecida: recompensa disponível há mais de 15 dias, uma vez por recompensa
-- ---------------------------------------------------------------------------
create function public.candidatos_automaticos()
returns table (estabelecimento_id uuid, cliente_id uuid, tipo text)
language sql stable security definer set search_path = '' as $$
  select c.estabelecimento_id, c.id, 'sentimos_falta'
  from public.clientes c
  join public.estabelecimentos e on e.id = c.estabelecimento_id and e.ativo
  join public.automacoes a on a.estabelecimento_id = c.estabelecimento_id and a.tipo = 'sentimos_falta'
  where c.anonimizado_em is null
    and ((c.plano_tipo = 'morador' and a.ativa_morador) or (c.plano_tipo = 'turista' and a.ativa_turista))
    and coalesce(c.ultima_visita_em, c.criado_em) < now() - make_interval(days => e.dias_inatividade)
    and not exists (
      select 1 from public.envios s
      where s.cliente_id = c.id and s.automacao_tipo = 'sentimos_falta'
        and s.criado_em > coalesce(c.ultima_visita_em, c.criado_em)
    )
  union all
  select c.estabelecimento_id, c.id, 'recompensa_esquecida'
  from public.clientes c
  join public.estabelecimentos e on e.id = c.estabelecimento_id and e.ativo
  join public.automacoes a on a.estabelecimento_id = c.estabelecimento_id and a.tipo = 'recompensa_esquecida'
  where c.anonimizado_em is null
    and ((c.plano_tipo = 'morador' and a.ativa_morador) or (c.plano_tipo = 'turista' and a.ativa_turista))
    and c.recompensa_desde < now() - interval '15 days'
    and not exists (
      select 1 from public.envios s
      where s.cliente_id = c.id and s.automacao_tipo = 'recompensa_esquecida' and s.criado_em > c.recompensa_desde
    )
$$;

revoke all on function public.candidatos_automaticos() from public, anon, authenticated;
grant execute on function public.candidatos_automaticos() to service_role;

-- ===== 20261016000800_push.sql =====
-- Notificação do próprio site (web push): o cliente aceita na página do cartão.
-- Só o servidor lê e grava (chave secreta); RLS ligado e sem políticas = ninguém de fora acessa.
create table public.push_inscricoes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  criado_em timestamptz not null default now()
);
create index push_inscricoes_cliente_idx on public.push_inscricoes (cliente_id);
alter table public.push_inscricoes enable row level security;

-- ===== 20261017000900_remover_visita.sql =====
-- Remover uma visita lançada por engano, a qualquer momento (o "desfazer" vale só por 10 min).
-- A visita fica no histórico como removida (riscada) e sai das métricas.
-- Se ela deu selo no cartão atual, o selo sai junto (evento compensatório, nada é apagado).
-- Se já houve resgate depois dela, o cartão não muda (o selo já foi usado na recompensa).
create function public.remover_visita(p_visita uuid, p_user_agent text default null, p_ip_hash text default null)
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

revoke execute on function public.remover_visita(uuid, text, text) from public, anon;
grant execute on function public.remover_visita(uuid, text, text) to authenticated;

-- ===== 20261022001000_inatividade_sem_limite.sql =====
-- Inatividade sem limite: dias_inatividade null = o cliente nunca vira "inativo"
-- e o aviso "Sentimos sua falta" não é enviado (negócios de retorno raro, como pousadas).
-- Com número, o limite vai até 3650 dias (10 anos). Os selos nunca vencem, em nenhum caso.
alter table public.estabelecimentos alter column dias_inatividade drop not null;
alter table public.estabelecimentos drop constraint if exists estabelecimentos_dias_inatividade_check;
alter table public.estabelecimentos add constraint estabelecimentos_dias_inatividade_check
  check (dias_inatividade is null or dias_inatividade between 1 and 3650);

-- ===== 20261022001100_tipo_negocio.sql =====
-- Tipo de negócio (restaurante, bar ou pousada): define a configuração inicial e o
-- vocabulário do painel. Pousada dá 1 selo por estadia: gasto mínimo 0 e visitas com valor 0.
alter table public.estabelecimentos
  add column if not exists tipo_negocio text not null default 'restaurante'
  check (tipo_negocio in ('restaurante', 'bar', 'pousada'));

-- Pousada Sonhos do Rosa: selo por estadia, sem gasto mínimo e sem limite de inatividade
update public.estabelecimentos
  set tipo_negocio = 'pousada', gasto_minimo_centavos = 0, dias_inatividade = null
  where slug = 'pousadasonhosdorosa';

-- ===== 20261108001200_novidades_opcionais.sql =====
-- LGPD: aceite de novidades e promoções SEPARADO do aceite do programa (art. 8º, § 4º).
--   • O aceite do programa (obrigatório) cobre só o cartão: carimbos, recompensas e avisos do próprio cartão.
--   • Novidades e promoções (mensagens personalizadas do dono e "Sentimos sua falta") só para quem marcou
--     a caixa opcional, que começa desmarcada. O cliente pode ligar e desligar no próprio cartão.

-- Quando o cliente aceitou receber novidades (null = não aceitou ou desligou)
alter table public.clientes add column novidades_aceitas_em timestamptz;

-- O registro de cada aceite também guarda se as novidades foram aceitas
alter table public.consentimentos add column novidades boolean not null default false;

-- Quem já se cadastrou aceitou a versão 1, que incluía "me envie mensagens pelo cartão":
-- mantém as mensagens para essas pessoas (podem desligar no cartão).
update public.consentimentos set novidades = true where versao_texto = 1;
update public.clientes c
set novidades_aceitas_em = (select min(s.aceito_em) from public.consentimentos s where s.cliente_id = c.id)
where c.anonimizado_em is null;

-- Versão 2 do texto de consentimento (src/lib/dominio/consentimento.ts)
alter table public.estabelecimentos alter column versao_politica set default 2;
update public.estabelecimentos set versao_politica = 2 where versao_politica < 2;

-- ---------------------------------------------------------------------------
-- Cadastro: agora recebe a escolha das novidades (padrão: não)
-- ---------------------------------------------------------------------------
drop function public.cadastrar_cliente(text, text, text, text, text);

create function public.cadastrar_cliente(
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

  -- já tem cartão? devolve o mesmo (é assim que se recupera ao trocar de celular)
  select * into v_cliente from public.clientes
  where estabelecimento_id = v_estab.id and telefone = p_telefone and anonimizado_em is null;
  if found then
    -- marcou a caixa de novidades agora: liga (desmarcada não desliga; para isso há o botão no cartão)
    if coalesce(p_aceita_novidades, false) and v_cliente.novidades_aceitas_em is null then
      update public.clientes set novidades_aceitas_em = now() where id = v_cliente.id;
      insert into public.auditoria (estabelecimento_id, acao, alvo_tipo, alvo_id, depois, ip_hash)
      values (v_estab.id, 'cliente.novidades', 'cliente', v_cliente.id::text, jsonb_build_object('aceita', true), p_ip_hash);
    end if;
    return jsonb_build_object('status', 'existente', 'token', v_cliente.token_cartao, 'codigo', v_cliente.codigo);
  end if;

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

revoke all on function public.cadastrar_cliente(text, text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.cadastrar_cliente(text, text, text, text, text, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- "Sentimos sua falta" é promoção: só para quem aceitou novidades.
-- "Recompensa esquecida" é aviso do próprio cartão: continua para todos.
-- ---------------------------------------------------------------------------
create or replace function public.candidatos_automaticos()
returns table (estabelecimento_id uuid, cliente_id uuid, tipo text)
language sql stable security definer set search_path = '' as $$
  select c.estabelecimento_id, c.id, 'sentimos_falta'
  from public.clientes c
  join public.estabelecimentos e on e.id = c.estabelecimento_id and e.ativo
  join public.automacoes a on a.estabelecimento_id = c.estabelecimento_id and a.tipo = 'sentimos_falta'
  where c.anonimizado_em is null
    and c.novidades_aceitas_em is not null
    and ((c.plano_tipo = 'morador' and a.ativa_morador) or (c.plano_tipo = 'turista' and a.ativa_turista))
    and coalesce(c.ultima_visita_em, c.criado_em) < now() - make_interval(days => e.dias_inatividade)
    and not exists (
      select 1 from public.envios s
      where s.cliente_id = c.id and s.automacao_tipo = 'sentimos_falta'
        and s.criado_em > coalesce(c.ultima_visita_em, c.criado_em)
    )
  union all
  select c.estabelecimento_id, c.id, 'recompensa_esquecida'
  from public.clientes c
  join public.estabelecimentos e on e.id = c.estabelecimento_id and e.ativo
  join public.automacoes a on a.estabelecimento_id = c.estabelecimento_id and a.tipo = 'recompensa_esquecida'
  where c.anonimizado_em is null
    and ((c.plano_tipo = 'morador' and a.ativa_morador) or (c.plano_tipo = 'turista' and a.ativa_turista))
    and c.recompensa_desde < now() - interval '15 days'
    and not exists (
      select 1 from public.envios s
      where s.cliente_id = c.id and s.automacao_tipo = 'recompensa_esquecida' and s.criado_em > c.recompensa_desde
    )
$$;

revoke all on function public.candidatos_automaticos() from public, anon, authenticated;
grant execute on function public.candidatos_automaticos() to service_role;

-- ---------------------------------------------------------------------------
-- Resumo por cliente: nova coluna no fim (mensagens personalizadas filtram por ela)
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
  c.carimbos_atuais >= p.carimbos_meta as recompensa_disponivel,
  c.recompensa_desde,
  c.criado_em,
  c.ultima_visita_em,
  coalesce(c.ultima_visita_em, c.criado_em) < now() - make_interval(days => e.dias_inatividade) as inativo,
  coalesce(v.total_visitas, 0) as total_visitas,
  coalesce(v.total_gasto_centavos, 0) as total_gasto_centavos,
  c.novidades_aceitas_em is not null as aceita_novidades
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

-- ===== 20261108001300_consentimento_v3.sql =====
-- Versão 3 do texto de consentimento: uma caixa só no cadastro ("Aceito os termos do cartão fidelidade de …").
-- Promoções saem do cadastro: o cliente liga no cartão ("Quer receber novidades?"), separado do aceite (LGPD art. 8º, § 4º).
-- Rodar DEPOIS de publicar o código que conhece a versão 3 (src/lib/dominio/consentimento.ts).
alter table public.estabelecimentos alter column versao_politica set default 3;
update public.estabelecimentos set versao_politica = 3 where versao_politica < 3;

-- ===== 20261108001400_apagar_clientes_removidos.sql =====
-- Cliente apagado sai DE VEZ do banco (cadastro, cartão, visitas, carimbos, resgates, consentimentos,
-- envios e notificações apagam em cascata). Antes, a exclusão só anonimizava ("Cliente removido") e as
-- visitas ficavam. Esta migration apaga os que ficaram assim; os novos já são apagados pelo sistema.
delete from public.clientes where anonimizado_em is not null;

-- ===== 20261108001500_selos_dados.sql =====
-- Selos dados: base da cobrança mensal (valor fixo + valor por selo).
--
-- Regra (ver docs/DECISOES.md):
--   conta  +1  cada selo ganho: visita que deu selo, +1 manual, edição de visita que passou a dar selo
--   conta  -1  cada correção desses selos: desfazer/remover visita, -1 manual, edição que tirou o selo
--   não conta  resgate (o cartão zera, mas os selos foram dados) e troca de plano
--   mês = calendário de Brasília (America/Sao_Paulo); correção conta no mês em que foi feita
--
-- Registro próprio, sem ligação com o cliente: apagar um cliente (LGPD) não muda selos já cobrados.

create table public.selos_dados (
  evento_id uuid primary key, -- id do evento de carimbo (sem chave estrangeira: sobrevive à exclusão do cliente)
  estabelecimento_id uuid not null references public.estabelecimentos (id) on delete cascade,
  delta int not null check (delta <> 0),
  criado_em timestamptz not null
);
create index selos_dados_estab_idx on public.selos_dados (estabelecimento_id, criado_em);

alter table public.selos_dados enable row level security;
create policy "ler selos dados" on public.selos_dados
  for select to authenticated using (public.pode_acessar(estabelecimento_id));
revoke insert, update, delete on public.selos_dados from public, anon, authenticated;

-- Quanto um evento de carimbo vale na cobrança (0 = não conta).
create function public._selos_do_evento(e public.eventos_carimbo) returns int
language sql stable security definer set search_path = '' as $$
  select case
    when e.tipo in ('visita', 'manual_mais', 'manual_menos', 'ajuste_edicao') then e.delta
    when e.tipo = 'desfazer' and exists (
      select 1 from public.eventos_carimbo o
      where o.id = e.evento_desfeito_id and o.tipo in ('visita', 'manual_mais', 'manual_menos', 'ajuste_edicao')
    ) then e.delta
    else 0
  end
$$;

create function public._registrar_selos_dados() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v int := public._selos_do_evento(new);
begin
  if v <> 0 then
    insert into public.selos_dados (evento_id, estabelecimento_id, delta, criado_em)
    values (new.id, new.estabelecimento_id, v, new.criado_em)
    on conflict (evento_id) do nothing;
  end if;
  return new;
end $$;

create trigger registrar_selos_dados
  after insert on public.eventos_carimbo
  for each row execute function public._registrar_selos_dados();

revoke all on function public._selos_do_evento(public.eventos_carimbo) from public, anon, authenticated;
revoke all on function public._registrar_selos_dados() from public, anon, authenticated;

-- Histórico que já existe (clientes apagados antes desta migration não estão mais no banco).
insert into public.selos_dados (evento_id, estabelecimento_id, delta, criado_em)
select e.id, e.estabelecimento_id, public._selos_do_evento(e), e.criado_em
from public.eventos_carimbo e
where public._selos_do_evento(e) <> 0
on conflict (evento_id) do nothing;

-- Selos dados por mês (mais recente primeiro), com zero nos meses sem selo.
-- Roda com as permissões de quem chama: o dono só vê o próprio estabelecimento; o admin vê todos.
create function public.selos_por_mes(p_estab uuid default null, p_meses int default 12)
returns table (mes date, selos int)
language sql stable security invoker set search_path = '' as $$
  with estab as (select coalesce(p_estab, public.meu_estabelecimento()) as id),
  meses as (
    select (date_trunc('month', (now() at time zone 'America/Sao_Paulo')) - make_interval(months => n))::date as mes
    from generate_series(0, greatest(least(p_meses, 36), 1) - 1) n
  ),
  somas as (
    select date_trunc('month', s.criado_em at time zone 'America/Sao_Paulo')::date as mes, sum(s.delta)::int as selos
    from public.selos_dados s, estab
    where s.estabelecimento_id = estab.id
    group by 1
  )
  select m.mes, greatest(coalesce(s.selos, 0), 0) as selos
  from meses m left join somas s on s.mes = m.mes
  order by m.mes desc
$$;

revoke all on function public.selos_por_mes(uuid, int) from public, anon;
grant execute on function public.selos_por_mes(uuid, int) to authenticated, service_role;

-- ===== 20261208001600_pontos.sql =====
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

-- ===== 20261208001700_consumo.sql =====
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

-- ===== 20261208001800_endurecimento_auditoria.sql =====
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

-- ===== 20261209001900_tipo_cafe.sql =====
-- Tipo de negócio "café" (café ou padaria): mesmo funcionamento do restaurante,
-- com o vocabulário do painel e os avisos falando "café".
alter table public.estabelecimentos drop constraint if exists estabelecimentos_tipo_negocio_check;
alter table public.estabelecimentos
  add constraint estabelecimentos_tipo_negocio_check
  check (tipo_negocio in ('restaurante', 'cafe', 'bar', 'pousada'));

-- ===== 20261215001900_parceiros.sql =====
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

-- ===== 20261215002000_parceiros_padrao.sql =====
-- Cartões de pousada ligados por padrão: o próprio dono cria o cartão de uma pousada parceira no painel,
-- sem depender da Bicuíra. Só os estabelecimentos que são pousadas ficam desligados (não faz sentido para eles).
-- A Bicuíra ainda pode desligar por estabelecimento no /admin.
alter table public.estabelecimentos alter column parceiros_ativo set default true;
update public.estabelecimentos set parceiros_ativo = true where tipo_negocio <> 'pousada';

-- ===== 20261215002100_parceiros_codigo.sql =====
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

-- ===== 20261219002200_consentimento_v4.sql =====
-- Versão 4 do texto de consentimento: "Aceito os termos do cartão fidelidade de … e receber os avisos dos meus pontos e prêmios."
-- Os avisos do cartão fazem parte do programa; promoções continuam separadas, no cartão (LGPD art. 8º, § 4º).
-- Rodar DEPOIS de publicar o código que conhece a versão 4 (src/lib/dominio/consentimento.ts).
alter table public.estabelecimentos alter column versao_politica set default 4;
update public.estabelecimentos set versao_politica = 4 where versao_politica < 4;

-- ===== 20261223002300_endurecimento_auditoria_2.sql =====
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

-- ===== 20261230002400_editor_cartao.sql =====
-- Editor do cartão (docs/EDITOR-CARTAO.md): o visual sai do código e passa a ser um dado do estabelecimento.
-- plano: null = acordo anterior aos planos (docs/PLANOS-SAAS.md), sem limites.
-- visual: o que os clientes veem. visual_rascunho: o que o dono está montando (só o painel dele lê).
-- Quem grava é o servidor (Server Action com a chave secreta): o dono continua só lendo a tabela.
alter table public.estabelecimentos
  add column plano text check (plano in ('gratis', 'essencial', 'profissional')),
  add column visual jsonb check (visual is null or jsonb_typeof(visual) = 'object'),
  add column visual_rascunho jsonb check (visual_rascunho is null or jsonb_typeof(visual_rascunho) = 'object');

-- ===== 20261230002500_editor_regras.sql =====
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

-- ===== 20261230002600_autocadastro.sql =====
-- Autocadastro: o dono confirma o e-mail e cria a própria casa.

alter table public.estabelecimentos
  add column teste_ate timestamptz,           -- até aqui a casa usa o plano Profissional
  add column termos_versao integer,           -- termos de uso aceitos pelo dono no cadastro
  add column termos_aceitos_em timestamptz;

comment on column public.estabelecimentos.teste_ate is 'Fim do teste do Profissional. Depois vale a coluna plano.';

-- Endereços que são páginas do próprio sistema (a lista de fora do banco fica em src/lib/dominio/estabelecimento.ts).
alter table public.estabelecimentos
  add constraint estabelecimentos_slug_paginas_check check (slug not in (
    'comecar', 'termos', 'precos', 'planos', 'ajuda', 'conta', 'cartao-fidelidade', 'funcionalidades', 'como-funciona', 'llms-txt'
  ));

/**
 * Cria a casa e liga ao login, tudo ou nada. Um login tem uma casa só: o segundo envio cai na chave de perfis.
 * Começa com o teste do Profissional e com uma regra só (sem separar morador e turista).
 */
create function public.criar_casa(p_user uuid, p_nome text, p_slug text, p_contato text, p_termos_versao integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.estabelecimentos
    (nome, slug, contato_privacidade, plano, teste_ate, termos_versao, termos_aceitos_em, parceiros_ativo, percentual_consumo)
  values
    (btrim(p_nome), p_slug, btrim(p_contato), 'gratis', now() + interval '30 days', p_termos_versao, now(), false, 0)
  returning id into v_id;

  -- os planos nascem pelo gatilho estabelecimentos_padroes
  update public.planos set ativo = (tipo = 'morador'), carimbos_meta = 10, recompensa_texto = '1 prato'
  where estabelecimento_id = v_id;

  insert into public.perfis (user_id, papel, estabelecimento_id) values (p_user, 'dono', v_id);
  return v_id;
end $$;

revoke all on function public.criar_casa(uuid, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.criar_casa(uuid, text, text, text, integer) to service_role;

-- ===== 20261230002700_limites_planos.sql =====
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

-- ===== 20261230002800_cobranca.sql =====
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
