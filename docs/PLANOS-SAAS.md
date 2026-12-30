# Planos do Fideliza como SaaS

Fechado com o Juan em 30/12/2026. O dono se cadastra, monta o cartão e paga sozinho; só no Profissional a Bicuíra cria o cartão para ele. **Um plano grátis e dois de mensalidade fixa: sem implantação, sem R$ 1 por selo e sem percentual do consumo.**

> São preços para vender, ainda não testados com donos. Nada disto está publicado: ver "O que falta construir".

## 1. Os planos

| | Grátis | Essencial | Profissional (destaque) |
|---|---|---|---|
| Por mês | R$ 0 | R$ 49,90 | R$ 99,90 |
| Por ano (2 meses grátis) | – | R$ 499 | R$ 999 |
| Para quem | quer experimentar no balcão | quer montar com a cara da casa | quer um cartão feito por profissionais e o cliente de volta |
| Clientes ativos | 50 | 300 | 2.000 |
| Selos ou pontos | sim | sim | sim |
| Prêmios | 1 | até 3 | sem limite |
| Quem cria o cartão | o dono, no editor | o dono, no editor | **a Bicuíra cria tudo** (o dono ainda pode editar) |
| Visual | modelo Limpo, logo e uma cor, com "Feito com Bicuíra Fideliza" | os 4 modelos, logo e cores, sem a nossa marca | criação exclusiva, com foto e selo próprio |
| Avisos | não | prêmio liberado | todos os automáticos e mensagens próprias |
| Métricas | número de clientes e visitas | resumo do mês | completas, com retorno e quem sumiu |
| Morador/turista e cartões de pousada | não | não | sim |
| QR Code e exportação da lista | sim | sim | sim |
| Suporte | página de ajuda | WhatsApp | WhatsApp com prioridade |

- Selos e pontos estão em todos: assim, quem troca de plano não perde o saldo dos clientes.
- **Não há plano "Rede"** (R$ 199,90, descartado pelo Juan em 30/12/2026): no painel simulado ninguém escolheu o plano mais caro. Mais de uma casa pode virar cobrança por unidade extra no futuro.

## 2. Regras

- **Teste:** toda conta começa com 30 dias do Profissional, sem cartão de crédito. Sem escolha no fim, cai no Grátis, sem bloqueio.
- **Criação pela Bicuíra (Profissional, pedido do Juan):** inclui visual do cartão, regras e prêmios configurados e a placa com QR Code. Limites (confirmados pelo Juan em 30/12/2026): começa depois do primeiro pagamento (nos 30 dias de teste o dono usa os modelos prontos); 1 criação com 2 rodadas de ajustes; entrega em até 10 dias úteis. É feita pelo próprio editor, sem tema novo no código.
- **Cliente ativo:** pelo menos uma visita nos últimos 90 dias.
- **Passou do limite:** aviso e 15 dias para mudar de plano. Depois, só novos cadastros param; quem já tem cartão continua usando.
- **Subir de plano:** na hora. **Descer:** no mês seguinte.
- **Não pagou ou cancelou o plano pago:** cai no Grátis. Nada é apagado: o que o plano não inclui fica guardado e desligado, e volta se o dono assinar de novo.
- **Clientes atuais** (Dom Café, Sonhos do Rosa, Rosa Norte): mantêm o acordo de hoje até o Juan conversar com cada um.
- **Revisar o Grátis 3 meses depois do lançamento:** quantas contas passaram para um plano pago e quanto suporte deram. O painel simulado não testou plano grátis.

## 3. Posicionamento

O sistema serve a qualquer negócio; a propaganda fala primeiro com o **litoral catarinense**: morador e turista com regras diferentes, pousada que indica hóspede e o cliente do verão que some depois da temporada. Frase: "Não deixe o cliente do verão ir embora sem contato."

## 4. Referências (anunciadas em 30/12/2026)

- volte: R$ 49,90 / 89,90 / 149,90 (https://volte.app.br/)
- Remy: R$ 89 / 199 / 299 (https://www.remy.app.br/)
- Loyen: R$ 87,90 / 127,90 / sob consulta (https://loyen.app/precos)
- Fora: StampyWallet € 20 / 40 / a partir de 90 (https://stampywallet.com/en/pricing/); Loopy Loyalty US$ 25 / 69 / 95 (https://loopyloyalty.com/pricing/); Carrott € 29 / 59 / 99 (https://carrott.com/it/pricing)
- Mais baratos no Brasil: Uallo R$ 19,90 (promoção), Cartão Fidelidade PRO R$ 24,90 (promoção), Cartão Fidelidade Digital R$ 29,90. Não competir só por preço.
- Limites de planos grátis vistos no Brasil: Waloy e Cayro 10 clientes, Uallo 20, Loyaltygo 30, Fidelizei 60.
- Quase todos incluem Apple e Google Wallet já no primeiro plano.

## 5. O que falta construir

1. ~~Editor do cartão no painel do dono (visual, prêmios e regras)~~: construído, falta publicar. Ver `docs/EDITOR-CARTAO.md`.
2. ~~Autocadastro e "esqueci a senha"~~: construído, falta publicar e ligar o e-mail. Ver `docs/AUTOCADASTRO.md`.
3. ~~Limites, fim do teste, troca de plano, exportação e conta do dono~~: construído, falta publicar. Ver a seção 7.
4. ~~Cobrança automática (Pix e cartão)~~: construída com o Mercado Pago, falta testar na conta de verdade e publicar. Ver `docs/COBRANCA.md`.
5. Wallet. **Google:** ligado e configurado no site no ar (conferido em 30/12/2026); casa nova entra sozinha. Falta confirmar no console se a conta já tem acesso de publicação (sem ele, só contas de teste salvam o cartão, com "[TEST ONLY]"). **Apple:** não configurado (conta paga); decidir com o Juan se fica para depois das primeiras vendas.
6. ~~Página de ajuda (é o único suporte do Grátis)~~: construída em `/ajuda`, falta publicar. Textos em `src/components/ajuda/conteudo.ts`; um teste confere se os botões citados existem no sistema.

## 6. Em aberto

- Oferta de lançamento sugerida: Profissional por R$ 49,90 nos 3 primeiros meses para as 10 primeiras casas. Falta o Juan confirmar.

## 7. Como os limites funcionam no sistema

Números e regras: `src/lib/dominio/planos.ts` (telas) e a migration `20261230002700_limites_planos.sql` (banco, quem decide). `plano` vazio = acordo antigo, sem limite nenhum.

| O quê | Onde vale |
|---|---|
| Clientes ativos | O banco conta quem tem visita nos últimos 90 dias. Passou do limite: aviso no Início; depois de 15 dias a página da casa para de criar cartões. Quem já tem cartão abre, junta e troca normalmente. Baixou do limite ou subiu de plano: volta na hora |
| Avisos automáticos e mensagens | Conferidos no envio, não só na tela. Mensagem agendada é cancelada se o plano deixou de incluir |
| Visual | O que o plano não inclui some do cartão, da página e do Wallet, mas fica guardado e volta com o plano |
| Prêmios | **Os já publicados continuam**, mesmo acima do plano: o cliente já estava juntando para eles. Ao publicar o cartão de novo, o dono precisa ficar dentro do plano, e prêmio que sai avisa com 30 dias |
| Morador/turista | Cliente novo entra na regra única. Quem já é turista continua na regra dele |
| Pousadas parceiras | O menu some e volta com o plano; nada é apagado |
| Métricas | Grátis: clientes e visitas. Essencial: últimos 30 dias. Profissional: tudo |

- **Fim do teste e troca marcada:** a tarefa agendada (`/api/cron/notificacoes`, a cada 5 minutos) aplica a troca, conta os 15 dias e atualiza os cartões salvos. As telas já mudam no segundo em que o teste acaba.
- **Subir:** com a cobrança ligada, o dono paga no painel e o plano muda sozinho (`docs/COBRANCA.md`). Sem ela, o botão abre o WhatsApp e o Juan muda em Admin → casa → Plano.
- **Descer:** o dono marca em Conta → Plano; vale quando acaba o período pago (sem mensalidade, no dia 1º do mês seguinte) e dá para desistir até lá.
- **Conta (engrenagem no topo):** nome e contato da casa, pousadas, baixar a lista, trocar a senha e apagar a conta (pede APAGAR e a senha; apaga casa, clientes, imagens e login). Casa com acordo antigo não apaga sozinha: fala com a Bicuíra.
