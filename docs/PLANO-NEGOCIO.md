# Plano de negócio: curto prazo (dez/2026)

Objetivo: cobrir o custo fixo do Fideliza e gerar lucro nos primeiros meses, com clientes pagantes. Este arquivo guarda as contas e as decisões. Valores de preço são decisões do Juan; as contas usam câmbio de exemplo (R$ 5,50 por dólar), para atualizar.

## 1. Modelo comercial (decidido)

> **Mudou em 30/12/2026:** clientes novos entram nos planos (Grátis, Essencial e Profissional) de `docs/PLANOS-SAAS.md`. O modelo abaixo e as contas das seções 3 e 4 valem só para os acordos já fechados.

- **Implantação:** R$ 299,90, uma vez por estabelecimento. Inclui a Apple Wallet.
- **Mensalidade:** R$ 39,90.
- **Pontos e cashback:** 1,5% sobre o consumo registrado no cartão no mês (percentual configurável por estabelecimento).
- **Selos:** R$ 1,00 por selo emitido (sem percentual).
- **Estratégia:** crescer junto com o cliente, com o percentual como parte da receita.
- **Alternativa caso o cliente não feche pelo percentual:** valor fixo mensal no lugar do percentual. Cada caso é decidido pelo Juan; ainda sem valor definido.

## 2. Custo fixo mensal

| Item | Valor | Obs. |
|---|---|---|
| Supabase Pro | US$ 25/mês (≈ R$ 137,50) | Plano gratuito pausa após 7 dias sem uso; antes do primeiro cliente pagante, confirmar se o gratuito basta |
| Vercel Pro | US$ 20/mês (≈ R$ 110,00) | Uso comercial exige Pro; entra com o primeiro cliente pagante |
| Apple Developer | US$ 99/ano (≈ R$ 544,50/ano, ≈ R$ 45,40/mês) | Pago uma vez por ano |
| **Total** | **≈ R$ 293/mês** | Sem domínio e sem Google Wallet (valores a confirmar) |

Caixa necessário para manter o projeto: 3 meses ≈ R$ 1.290; 6 meses ≈ R$ 2.030; 12 meses ≈ R$ 3.515 (Apple adiantada).

## 3. Receita por cliente (pontos ou cashback)

Receita mensal = R$ 39,90 + 1,5% × consumo registrado no mês.

| Consumo registrado no mês | Percentual | Receita por cliente | Clientes para cobrir R$ 293 |
|---|---|---|---|
| R$ 3.000 | R$ 45,00 | R$ 84,90 | 4 |
| R$ 5.000 | R$ 75,00 | R$ 114,90 | 3 |
| R$ 10.000 | R$ 150,00 | R$ 189,90 | 2 |

Sem percentual (só mensalidade): 8 clientes cobrem o custo fixo.

**Quanto de consumo gera R$ 100 de receita:**
- Só percentual: R$ 6.667/mês de consumo.
- Mensalidade mais percentual (R$ 100 no total): R$ 4.007/mês de consumo (R$ 60,10 de percentual).

## 4. Meta de 90 dias

**10 clientes pagantes.**

| Consumo médio por cliente | Receita mensal (10 clientes) | Lucro mensal aprox. (após R$ 293) |
|---|---|---|
| R$ 3.000 | R$ 849 | R$ 556 |
| R$ 5.000 | R$ 1.149 | R$ 856 |

Caixa de implantação: 10 × R$ 299,90 ≈ R$ 2.999, usado primeiro para cobrir o custo fixo do período e a Apple.

## 5. Vendas

- Começar pela rede próxima (conhecidos e indicações).
- Priorizar pousadas e restaurantes com volume de visitas alto.
- Demonstração com a logo e as cores do próprio dono, no celular.
- Meta semanal fixa de conversas com donos; registrar cada resposta e o motivo.

## 6. Controle de custo

- Sem serviço novo até cobrir o custo fixo.
- Supabase gratuito só enquanto não há cliente pagante; confirmar antes do primeiro cliente real.
- Vercel Pro desde o primeiro cliente pagante.
- Módulos novos (cardápio, site) só depois de base pagante estável.

## 7. Indicadores mensais

- Número de clientes pagantes.
- Receita recorrente mensal (mensalidades + percentual + selos).
- Cancelamentos e motivos.
- Caixa disponível para os próximos 3 meses.
- Consumo registrado por cliente (base do percentual).

## 8. Riscos

- **Dono deixar de registrar visitas:** o percentual cai. Mitigação: o cartão de pontos é registrado pelo próprio cliente.
- **Consumo baixo:** o percentual não cobre o custo. Mitigação: valor fixo como alternativa, caso a caso.
- **Churn:** cancelamento antes de pagar a implantação. Mitigação: cobrar implantação antes do setup.
- **Câmbio:** a Apple e a Vercel/Supabase cobram em dólar.

## 9. Pendências

- Valor fixo alternativo (quando usado no lugar do percentual).
- Validade dos pontos (não implementada).
- Confirmar taxa do Google Wallet e custo do domínio.
- Confirmar se o Supabase gratuito basta antes do primeiro cliente real.
- Atualizar o câmbio com o valor do dia.
