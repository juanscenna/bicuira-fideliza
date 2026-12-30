# Cobrança dos planos (Mercado Pago)

Construída em 30/12/2026, **ainda desligada**. Sem as duas variáveis abaixo, "Quero este plano" abre o WhatsApp e nada é cobrado. Casas no acordo antigo nunca veem cobrança.

## Como funciona para o dono

| Situação | O que acontece |
|---|---|
| Cartão | Vai ao site do Mercado Pago, põe o cartão e volta. Cobra sozinho todo mês. O número do cartão não passa pelo nosso sistema |
| Pix | Copia o código no painel e paga no banco. A tela muda sozinha. Todo mês o código novo aparece 5 dias antes, com e-mail |
| Assinar durante o teste | Não perde dias. Cartão: a primeira cobrança é no fim do teste. Pix: o mês pago começa no fim do teste |
| Subir de plano ou trocar a forma de pagar | O que já foi pago vira dias no plano novo, na proporção do preço |
| Descer | Vale quando acaba o período pago. No cartão, a próxima cobrança já vem com o preço novo |
| Cancelar (passar para o Grátis) | Para de cobrar na hora e o plano vale até o fim do período pago |
| Não pagou | Aviso no painel e por e-mail. O plano vale mais 7 dias; depois, Grátis. Nada é apagado |
| Dinheiro devolvido ou contestado | Se era o último pagamento, a casa vai para o Grátis |

Preços: `PRECO_CENTAVOS` e `PRECO_MENSAL` em `src/lib/dominio/planos.ts` e `preco_do_plano()` no banco. Os testes travam se ficarem diferentes. Mudar o preço não muda o de quem já assina no cartão.

## Regras do código

- O aviso do Mercado Pago (`/api/mercadopago`) só é aceito com a assinatura certa e **nunca libera nada sozinho**: o sistema pergunta ao Mercado Pago se o dinheiro entrou.
- Cada pagamento conta uma vez só (número do pagamento é único no banco).
- Se um aviso se perder, a tarefa agendada (a cada 5 minutos) pergunta de novo. Se o Mercado Pago estiver fora do ar, ninguém perde o plano.
- Cancelamento que falhar fica marcado (`mp_cancelar`) e é repetido até dar certo.
- Apagar a conta cancela a mensalidade antes. O registro dos pagamentos fica guardado, sem a casa.
- `/admin` → casa → Plano mostra a mensalidade, os pagamentos e o botão de cancelar. Devolver dinheiro é no site do Mercado Pago.

Arquivos: `src/lib/cobranca/`, `src/lib/dominio/cobranca.ts`, `supabase/migrations/20261230002800_cobranca.sql`.

## Ligar (Juan)

1. No Mercado Pago, conferir se os dados da conta estão verificados.
2. Em **Suas integrações**, criar uma aplicação de assinaturas/pagamentos.
3. ~~Testar primeiro~~ (feito em 30/12/2026): em "Contas de teste", criar um vendedor e um comprador do Brasil. Usar as credenciais do vendedor de teste numa versão de teste do site.
4. Em **Webhooks**, cadastrar `https://bicuirafideliza.com.br/api/mercadopago` com os eventos **Order**, **Pagamentos** e **Planos e assinaturas**, e copiar a assinatura secreta.
5. Na Vercel, criar `MERCADOPAGO_ACCESS_TOKEN` e `MERCADOPAGO_WEBHOOK_SECRET`. Nunca no código nem em mensagens.
6. Conferir que a tarefa de 5 minutos (`CRON_SECRET` + pg_cron) está rodando: sem ela, o Pix do mês seguinte não sai na hora certa.
7. Fazer uma assinatura de verdade em cada forma, conferir no admin e devolver o dinheiro.

Ligar **antes** de abrir o autocadastro: a página de ajuda e os termos já falam de cartão e Pix.

## Testado no Mercado Pago de verdade (contas de teste, 30/12/2026)

- **Pix: passou.** Gerar, pagar, renovar, devolver e a volta para o Grátis, pelas telas do sistema. Não precisa do CPF de quem paga. Usa a API de ordens (`/v1/orders`): a antiga (`/v1/payments`) recusa contas de teste. No teste, o Pix só é aprovado sozinho se o primeiro nome do pagador for `APRO`.
- **Cartão: passou.** O Juan pagou como comprador de teste; o sistema achou o pagamento pela tarefa agendada, liberou o plano e a próxima cobrança ficou no mesmo dia nos dois lados. Mudar o preço e cancelar pela tela também funcionaram. O e-mail do pagador tem que ser de um comprador de teste do Brasil que exista.

## Ainda não confirmado

- Devolver um pagamento do cartão: contas de teste não deixam. O código é o mesmo da devolução do Pix, que passou. Conferir na primeira assinatura de verdade.
- A cobrança automática do segundo mês no cartão: só dá para ver com o tempo.
- Cancelar um Pix aberto: lá a resposta foi "em análise". Se alguém pagar um código já trocado, o sistema aceita o dinheiro e conta o mês.
- Se os avisos (Webhooks) chegam no endereço publicado: só dá para ver com o site no ar. Sem o aviso, o sistema percebe pela tela aberta ou pela tarefa agendada, em até 1 hora.
- Quantas vezes eles tentam de novo um cartão recusado.

## Depois

- Pix Automático: com CNPJ aberto há 6 meses, provavelmente pelo Asaas. Quem paga no cartão pode continuar aqui.
