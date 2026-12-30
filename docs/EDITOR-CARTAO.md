# Editor do cartão

> **Situação (30/12/2026):** editor completo, só na branch, ainda não publicado (o Juan quer publicar tudo de uma vez). Falta só o Juan olhar as telas.
> **Antes de publicar o código:** rodar no banco, nesta ordem, `20261230002400_editor_cartao.sql` e `20261230002500_editor_regras.sql` (pasta `supabase/migrations`). Sem elas, as páginas dos clientes não abrem.
> A coluna `plano` vazia = acordo antigo, sem cadeados. Por enquanto o plano só muda direto no banco.
> Casas com tema próprio no código (Dom Café, Sonhos do Rosa, Rosa Norte) não veem o editor.

## Onde fica
- Tela: `src/components/editor/` (`Editor.tsx`, `PassoRegras.tsx`). Dono em `/painel/cartao`; Bicuíra em `/admin/<id>/cartao` ("Montar o cartão"), sem cadeados.
- Visual e cores: `src/temas/editavel/visual.ts`. Regras, limites e erros: `src/lib/dominio/regras.ts`.
- Gravação: `src/app/painel/cartao/acoes.ts`; publica tudo junto pela função `publicar_cartao` do banco.

## Como as mudanças chegam aos clientes
- **Selos, meta ou prêmio:** quem já tem selo termina na regra antiga (`clientes.regra_meta`/`regra_recompensa`); vale também para mudança feita no `/admin`. Cartão zerado ou recomeçado usa a nova. O verso do cartão avisa.
- **Gasto mínimo e pontos por real:** valem na hora, para todos (no caixa não dá para saber em que regra cada um está).
- **Prêmio de pontos:** novo ou mais barato, na hora; mais caro ou retirado, 30 dias depois, com aviso no cartão. A troca é feita pela tarefa agendada (`/api/cron/notificacoes`). **Falta o Juan confirmar os 30 dias.**
- **Selos ↔ pontos:** livre até o primeiro cliente; depois, só pela Bicuíra. Os clientes começam do zero no modelo novo (o antigo fica guardado).
- **Morador/turista** com regras diferentes: Profissional. Sem isso, a mesma regra vai para os dois grupos.
- **Selo próprio (PNG) e foto no topo:** Profissional.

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

