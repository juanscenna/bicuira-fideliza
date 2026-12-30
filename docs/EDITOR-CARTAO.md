# Editor do cartão

> **Situação (30/12/2026):** parte visual construída em `/painel/cartao` (modelo, logo, cores, desenho do selo, rascunho e Publicar), só na branch, ainda não publicada. Vale no cartão, na página de cadastro, no ícone e no Google/Apple Wallet. Falta: passo do tipo de negócio, passo das regras, Bicuíra usar o editor pelo `/admin` e o selo com desenho próprio.
> **Antes de publicar o código:** rodar `supabase/migrations/20261230002400_editor_cartao.sql` no banco. Sem ela, as páginas dos clientes não abrem.
> A coluna `plano` vazia = acordo antigo, sem cadeados. Por enquanto o plano só muda direto no banco.
> Código: escolhas e cores em `src/temas/editavel/visual.ts`; tela em `src/components/editor/Editor.tsx`; gravação em `src/app/painel/cartao/acoes.ts`. Casas com tema próprio no código não veem o editor.

Desenho combinado com o Juan em 30/12/2026. Ainda não construído.

## Respostas do Juan
- O dono começa **por um modelo pronto** e monta **mais no celular**.
- Quatro modelos-base: **Limpo, Escuro, Praia e Café/artesanal**. O modelo é a base; o nicho só muda ícones e textos, sem um modelo por nicho.
- Selo: **lista de ícones**. O desenho próprio é do Profissional.
- O que é de plano maior aparece **com cadeado**: o dono vê no cartão dele, mas só publica se mudar de plano.
- Regra nova (ex.: de 10 para 8 selos) **vale no próximo cartão**; quem está juntando termina na antiga.
- Selos ↔ pontos: livre até o primeiro cliente; depois, só pela Bicuíra.
- No **Profissional, a Bicuíra cria tudo**. Limites em `docs/PLANOS-SAAS.md`.

## Etapas (uma por tela, com o cartão sempre visível em cima)
1. **Modelo:** tipo de negócio e um dos quatro modelos. No Profissional, também "Quero que a Bicuíra crie".
2. **Logo e cores:** envio da logo, cores e ícone do selo. O texto se ajusta para continuar legível.
3. **Regras:** selos ou pontos, meta, prêmio e gasto mínimo.
4. **Conferir e publicar:** nada chega aos clientes antes de tocar em Publicar.

## Cuidados
- Dom Café, Sonhos do Rosa e Rosa Norte continuam com os temas do código.
- A Bicuíra usa o mesmo editor pelo admin para as criações do Profissional, com mais opções.
- Cartão web, Google Wallet, Apple Wallet e ícone precisam sair do mesmo desenho.

## A confirmar
- Nos pontos não existe "próximo cartão". Sugestão: prêmio novo ou mais barato vale na hora; prêmio mais caro, 30 dias depois, com aviso no cartão.
