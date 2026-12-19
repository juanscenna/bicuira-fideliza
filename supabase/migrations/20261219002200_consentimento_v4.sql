-- Versão 4 do texto de consentimento: "Aceito os termos do cartão fidelidade de … e receber os avisos dos meus pontos e prêmios."
-- Os avisos do cartão fazem parte do programa; promoções continuam separadas, no cartão (LGPD art. 8º, § 4º).
-- Rodar DEPOIS de publicar o código que conhece a versão 4 (src/lib/dominio/consentimento.ts).
alter table public.estabelecimentos alter column versao_politica set default 4;
update public.estabelecimentos set versao_politica = 4 where versao_politica < 4;
