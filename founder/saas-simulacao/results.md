# O Fideliza como SaaS vale a pena? Simulação de 24 meses (27/12/2026)

20.000 rodadas por cenário. São projeções com taxas supostas, não previsão. Começa com o SaaS já pronto e zero clientes; **não conta o custo de construir nem o tempo do Juan**.

| Mês 24, resultado do meio | A: R$ 1.000 anúncio + 1 SDR | B: R$ 1.000 + 2 SDRs + base | C: R$ 5.000 + 2 SDRs + base |
|---|---|---|---|
| Clientes pagando | 31 | 52 | 177 |
| Receita por mês | R$ 2.190 | R$ 3.703 | R$ 12.565 |
| Sobra por mês | R$ 134 | R$ 1.133 | R$ 2.925 |
| Caixa acumulado | -R$ 12.754 | -R$ 111 | -R$ 21.885 |
| Chance de sobrar R$ 10 mil/mês | 0% | 0% | 11% |
| Comissão por SDR/mês | R$ 391 | R$ 336 | R$ 1.138 |

**Conclusão:** nas taxas atuais, como SaaS sozinho com R$ 1.000 por mês, não chega a R$ 10 mil. O que mais muda: ticket, quantos pagam depois do teste e cancelamento.

## Taxas (mínimo / mais provável / máximo)
- Anúncio por conta criada: R$ 15 / 35 / 80 (suposição; CPL geral no Brasil R$ 5 a 40, https://trafius.com.br/blog/como-rodar-campanha-de-leads-no-meta-ads)
- Conta que vira pagante: 4% / 10% / 20% (mediana de teste sem cartão 8%, https://chartmogul.com/reports/saas-conversion-report/)
- Cancelam por mês: 3% / 6% / 12% (pequenas empresas 3% a 7%, https://userjot.com/blog/saas-churn-rate-benchmarks)
- Ticket: R$ 50 / 65 / 100 · Leads da base que criam conta: 0,3% / 1% / 2,5% (suposição)
- Custos: 13% de imposto e cobrança, R$ 293 fixos, R$ 2 por cliente, R$ 150 de comissão por cliente pagante.

O teste com ticket de R$ 300 (pacote) usa as mesmas taxas de venda e não desconta o trabalho de entregar: é otimista.
Refazer: `simular.py` · saída completa: `saida.txt`
