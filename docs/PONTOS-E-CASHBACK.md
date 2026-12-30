# Pontos, cashback e venda: decisões e próximos passos

Resumo das conversas de nov–dez/2026 entre o Juan e o assistente. **Pontos está construído (dez/2026, ver seção 9); cashback ainda não.** Este documento guarda o que foi decidido para continuar de onde parou.

## 1. De onde veio
Um cliente (restaurante) pediu **pontos em vez de cartão de selos**: R$ 1 = 1 ponto e troca por prêmios em vários níveis (ex.: 100 refri, 200 sobremesa, 1000 um prato). Prêmios e valores ficam **100% a critério do estabelecimento**. Ele gostou da ideia e está fazendo as contas; a meta é fechar **antes do verão**.

## 2. Os três modelos
| | Selos (pronto) | Pontos (pronto) | Cashback (a construir) |
|---|---|---|---|
| Conta | visitas | reais gastos | reais gastos |
| Prêmio | um só, ao completar | escada de prêmios, o cliente escolhe | crédito em R$ na próxima visita |
| Depois do resgate | cartão recomeça | **desconta e o resto do saldo continua** | crédito usado sai do saldo |
| Bom para | quem vem sempre (café, almoço) | conta que varia, cardápio com vários prêmios | quem quer simples; encomendas |

- **Um modelo por estabelecimento** (decisão do Juan). Combinação aceitável no futuro: um modelo para morador e outro para turista (os dois planos já existem).
- **Nunca os três juntos para o mesmo cliente**: pontos + cashback + selo premiam a mesma conta várias vezes (~13% da conta somando tudo). Regra: cada visita gera uma coisa só.

## 3. Pontos — como funciona
- Configurável por estabelecimento: **pontos por real** (centavos arredondados para baixo), **gasto mínimo**, **lista de prêmios** (nome, custo em pontos, ativo), validade dos pontos (opcional).
- **Escada de prêmios**: cada degrau vale mais que o anterior, e o prêmio grande precisa compensar a espera. Conta para mostrar ao dono: `retorno = custo do prêmio ÷ pontos`. Alvo saudável: **~3% a 5%** em todos os degraus.
- **Cartão**: saldo grande, barra até o **próximo prêmio ainda não alcançado** ("Faltam 158 para…"), lista de prêmios com os já liberados destacados. Animação uma vez só, desligada com reduzir movimento.
- **Wallet**: Google tem dois campos de saldo nativos; a faixa de selos (imagem gerada) vira a barra de progresso. Apple: saldo na frente, prêmios no verso.
- **Caixa**: digita o valor → "✓ Gera 42 pontos". Resgate mostra só os prêmios que o saldo cobre. +/− manual com motivo e "Desfazer".
- **Proteção**: confirmação acima de um valor alto (um zero a mais, R$ 420 em vez de R$ 42, sai caro).
- **A decidir**: validade dos pontos (sugestão: vencem após 12 meses sem visita, com aviso "seus pontos vencem em 30 dias"); o que acontece ao remover uma visita cujos pontos já foram trocados (sugestão: saldo nunca negativo, registra no histórico).
- **Técnico**: construir o saldo e o histórico **genéricos** (selos, pontos ou R$), só inserção como `eventos_carimbo`, para cashback entrar depois sem refazer.

## 4. Cashback — exemplo usado
- **5% da conta vira crédito, válido por 60 dias**, usado como desconto na próxima visita (o Juan achou 5% talvez alto; é exemplo, cada casa define).
- Ainda a decidir: limite de uso (ex.: crédito paga até 50% da conta), gasto mínimo para gerar/usar, se acumula com outras promoções.
- Ideia: cashback curto funciona bem para turista (volta na mesma temporada).

## 5. Cobrança (proposta do Juan)
> **Mudou em 30/12/2026:** clientes novos entram nos planos (Grátis, Essencial e Profissional) de `docs/PLANOS-SAAS.md`. O texto abaixo vale só para os acordos já fechados.

- **Implantação R$ 299,90** (ajuda a pagar o Apple Developer; Apple Wallet passa a ser **incluído**).
- **Mensalidade R$ 39,90**.
- **Selos**: + R$ 1 por selo dado (já funciona e é contado no sistema).
- **Pontos e cashback**: percentual sobre o **consumo registrado no cartão no mês** (todas as visitas, a primeira também), sem teto, com o discurso de "crescer junto". **Atualização dez/2026:** o Juan fechou **1,5%** (antes a proposta era 2% só sobre as visitas de retorno). O percentual é por estabelecimento (campo no admin, padrão 1,5%). **Não aparece nas apresentações**: o Juan negocia na conversa.
- Riscos conversados: 2% soa como taxa sobre faturamento e pode levar o dono a não registrar visitas (com pontos, o próprio cliente cobra o registro, o que reduz o risco). Alternativas se o cliente hesitar: teto mensal, ou valor fixo por visita pontuada (R$ 0,30–0,50).
- **Café/padaria**: R$ 1 por selo pesa muito em conta pequena (cafezinho de R$ 8 = 12%). Pensar em valor menor por selo ou gasto mínimo para o selo. Decisão do Juan, ainda em aberto.

## 6. Apresentações (prontas)
Em `comercial/apresentacao/` (ver o `LEIA-ME.md` de lá):
- **Geral**: `apresentacao-tela.html` → `Bicuira-Fideliza-Apresentacao.pdf` (21 slides, três modelos nos slides 6 a 10).
- **Cafés e padarias**: `apresentacao-cafe.html` → `Bicuira-Fideliza-Cafes-e-Padarias.pdf`.
- **Barbearias e salões de beleza**: `apresentacao-barbearia.html` → `Bicuira-Fideliza-Barbearias-e-Saloes.pdf` (dez/2026).
- Sem selo "Produto em desenvolvimento" (decisão do Juan). Cartões de pontos/cashback/café são **ilustração**, marcados como tal; o único case real é a **Pousada Sonhos do Rosa**.
- Pendências: confirmar se o Google Wallet já foi liberado (hoje há nota "após a aprovação do Google e da Apple"); confirmar a frase "Estamos buscando … para fechar este piloto".
- O Juan vai apagar as apresentações do site (`site-bicuira`); a página `/fideliza` do site ainda mostra "em desenvolvimento".

## 7. Vídeo (ideia, não gravado)
**Até 40 s, vertical, com legenda**, tom de anúncio para dono de estabelecimento:

| Tempo | Tela | Fala |
|---|---|---|
| 0–5 s | Você / logo | "Dono de restaurante, bar ou pousada: agora a Bicuíra tem o cartão de pontos." |
| 5–15 s | Cartão, pontos subindo 0 → 87 | "Cada real que o cliente gasta vira ponto. Gastou R$ 87? Ganhou 87 pontos, direto no celular, sem aplicativo." |
| 15–27 s | Barra andando, prêmios liberando | "E ele escolhe o prêmio: com 100 pontos, um refri; com 1000, um prato. Ele sempre está perto de ganhar alguma coisa, e por isso volta." |
| 27–35 s | Logos de casas no cartão | "Com a cara da tua casa, e tu decide os prêmios e quanto vale cada ponto." |
| 35–40 s | Logo + WhatsApp | "Bicuíra Fideliza: chama no WhatsApp e eu te mostro como fica no teu." |

Versão para o cliente que pediu: abrir com "Fala, [nome]! Olha como ficou o cartão de pontos do [restaurante]" e o cartão com a logo e os prêmios dele; depois mandar **áudio com a proposta** e a "lição de casa": lista de prêmios e pontos, valor do ponto, gasto mínimo, regra morador/turista, logo e fotos. Não prometer resultado; usar clientes fictícios.

## 8. Próximo passo (feito em dez/2026 — ver seção 9)
~~**Construir o modelo de pontos no sistema** (modelo de dados genérico, cartão web, Wallet, painel: registrar valor, resgatar prêmio, configurar prêmios no admin). Isso libera os prints reais e a gravação do vídeo. Prazo vendido ao cliente: **10 dias úteis** após a aprovação.~~

## 9. Pontos: o que foi construído (dez/2026)
- **Admin** (`/admin/<id>`): "Modelo de fidelidade" (selos ou pontos), pontos por R$ 1, valor a partir do qual o caixa confirma (padrão R$ 300) e a **escada de prêmios** (nome, pontos, ativo). O gasto mínimo do estabelecimento vale também para pontos. Morador/turista continuam existindo, com a mesma escada.
- **Banco** (`supabase/migrations/20261208001600_pontos.sql`): `estabelecimentos.modelo`, `premios`, saldo genérico `clientes.saldo` e histórico imutável `eventos_saldo` (unidade `pontos`; o cashback usa a mesma tabela com `centavos`). Funções: `registrar_visita_pontos`, `ajustar_pontos`, `resgatar_premio`, `desfazer_evento_pontos`, `remover_visita_pontos`, `editar_visita_pontos` e `retorno_por_mes` (base da cobrança de 2%). As funções de selos não mudaram.
- **Caixa** (ficha do cliente): digita o valor → "✓ Gera 42 pontos"; valor alto pede confirmação; "Trocar pontos por prêmio" mostra só o que o saldo cobre; ajuste +/− com **motivo obrigatório**; "Desfazer" (10 min) para ajuste e troca; remover/corrigir visita a qualquer momento.
- **Cartão web**: saldo grande, barra até o próximo prêmio ainda não alcançado, escada com os liberados destacados (cores do tema; animação uma vez, desligada com reduzir movimento). Atualiza ao vivo.
- **Wallet**: Apple: saldo no topo (avisa "Seus pontos: %@"), próximo prêmio na frente, escada no verso. Google: sem o saldo nativo embaixo do QR (dez/2026, pedido do Juan: o saldo fica só na imagem); imagem de destaque igual ao cartão web, com a barra e a escada de prêmios desenhada (liberados em destaque; a altura cresce com a escada, até 8 linhas) em `/api/wallet/pontos/<slug>/<saldo>.png`, e um bloco por prêmio nos detalhes.
- **Avisos automáticos**: "prêmio disponível" quando uma visita libera um prêmio novo (uma vez até a próxima troca); "sentimos sua falta" e "recompensa esquecida" com textos de pontos. "Falta pouco" não sai no modelo de pontos.
- **Decisões tomadas na construção** (as sugestões da seção 3): saldo **nunca negativo** — se uma visita é removida/corrigida depois que os pontos foram trocados, sai só o que resta e o histórico avisa. **Validade dos pontos: não implementada** (pontos não vencem) — falta o Juan decidir.
- **Cobrança** (atualizado em dez/2026): em **Métricas**, o dono vê o bloco "Consumo no cartão" com o total do mês em destaque e, em letra pequena, "Bicuíra Fideliza (1,5% do consumo): R$ …", além dos meses anteriores. O admin mostra o mesmo bloco. O percentual fica em "Percentual da Bicuíra sobre o consumo" no admin (`estabelecimentos.percentual_consumo`, padrão 1,5; migration `20261208001700_consumo.sql`, função `consumo_por_mes`). Visitas removidas não contam; cliente apagado sai da conta. A função `retorno_por_mes` continua no banco, mas não é mais usada na tela.
- **Teste local**: `npm run db:resetar` cria "Pontos Teste" (`dono@pontos-teste.test` / `pontos-teste-local`) com uma escada fictícia.
- **Textos por modelo (dez/2026)**: painel, avisos, métricas, lista do admin, `/admin/<id>/clientes` e CSV mostram pontos/consumo no modelo pontos e selos no modelo selos. Tipo de negócio "Café ou padaria" (migration `20261209001900_tipo_cafe.sql`).
- **Ainda falta**: validade dos pontos; prints reais e o vídeo.

## 10. Cartão de pousada (dez/2026, Dom Café)
Pedido do Dom Café: pousadas parceiras mandam hóspedes ao café e recebem cashback sobre o que eles gastam. Decisões do Juan:
- O cartão da pousada **não é de pontos**: é um extrato do gasto dos hóspedes no mês, com o cashback calculado (gasto × percentual da pousada, ex.: 10%).
- **Funciona como um cartão normal:** cada pousada tem um código próprio (1 letra + 4 números, nunca igual ao de um cliente) e um QR. O hóspede mostra o cartão da pousada; o caixa digita ou escaneia o código no Início, cai na tela da pousada e lança o valor. **O hóspede não ganha pontos** (cada compra gera uma coisa só).
- **Pagamento mensal, fora do sistema** (Pix ou dinheiro). Depois que o mês fecha, o café marca **Pago**: o valor fica congelado e os lançamentos daquele mês não podem ser removidos (dá para desmarcar).
- O dono da pousada vê pelo link secreto `/<slug>/pousada/<token>`: total do mês, cashback, cada lançamento (data e valor) e os meses anteriores com "Pago em…" ou "A pagar".
- O consumo lançado nas pousadas **entra no consumo do mês** (base do percentual da Bicuíra).
- **O próprio dono cria os cartões no painel**: ligado por padrão em todos os estabelecimentos, menos nas pousadas (migration `20261215002000_parceiros_padrao.sql`). A Bicuíra pode desligar no admin ("Cartões de pousada"). Cada pousada tem o próprio percentual; mudar o percentual vale para os meses ainda não pagos.
- **Técnico:** migration `20261215001900_parceiros.sql` (tabelas `parceiros`, `gastos_parceiros`, `pagamentos_parceiros`; funções `criar_parceiro`, `editar_parceiro`, `registrar_gasto_parceiro`, `remover_gasto_parceiro`, `marcar_mes_pago`, `desmarcar_mes_pago`, `parceiro_por_mes`; `consumo_por_mes` passa a somar os lançamentos das pousadas); `20261215002100_parceiros_codigo.sql` (coluna `parceiros.codigo`, gerada por `gerar_codigo_cartao`, que passa a evitar códigos de clientes e pousadas). Testes em `tests/db/parceiros.test.ts`.
- **Ainda não tem:** Wallet para o cartão da pousada (é só a página web) e identidade visual do Dom Café.

