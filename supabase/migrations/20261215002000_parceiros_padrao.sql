-- Cartões de pousada ligados por padrão: o próprio dono cria o cartão de uma pousada parceira no painel,
-- sem depender da Bicuíra. Só os estabelecimentos que são pousadas ficam desligados (não faz sentido para eles).
-- A Bicuíra ainda pode desligar por estabelecimento no /admin.
alter table public.estabelecimentos alter column parceiros_ativo set default true;
update public.estabelecimentos set parceiros_ativo = true where tipo_negocio <> 'pousada';
