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
