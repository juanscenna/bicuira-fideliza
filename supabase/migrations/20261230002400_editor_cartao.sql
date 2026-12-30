-- Editor do cartão (docs/EDITOR-CARTAO.md): o visual sai do código e passa a ser um dado do estabelecimento.
-- plano: null = acordo anterior aos planos (docs/PLANOS-SAAS.md), sem limites.
-- visual: o que os clientes veem. visual_rascunho: o que o dono está montando (só o painel dele lê).
-- Quem grava é o servidor (Server Action com a chave secreta): o dono continua só lendo a tabela.
alter table public.estabelecimentos
  add column plano text check (plano in ('gratis', 'essencial', 'profissional')),
  add column visual jsonb check (visual is null or jsonb_typeof(visual) = 'object'),
  add column visual_rascunho jsonb check (visual_rascunho is null or jsonb_typeof(visual_rascunho) = 'object');
