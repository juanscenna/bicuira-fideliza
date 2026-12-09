# Nota do CFO (leia primeiro)

**Aviso:** os custos fixos (Supabase, Vercel, Apple Developer, câmbio) são **estimativas minhas, não conferidas** (ver `cfo-sources.md`). O tempo do Juan, impostos e custos de mensagem **não entram**. O crescimento (1 novo estabelecimento por mês) é **cenário, não previsão**: o painel teve 0 de 20 compradores. Os "$" da ferramenta são R$.

- **A margem:** cada estabelecimento deixa R$ 39,90 por mês (sem custo variável conhecido). Os fixos estimados somam R$ 293 por mês.
- **A linha para vigiar:** o número de estabelecimentos pagantes. O equilíbrio é **8 estabelecimentos** a R$ 39,90; com 6, a conta passa a ficar no negativo (cenário de metade do volume: perde R$ 1.958 no ano 1).
- **Caixa:** no cenário, a operação precisa de cerca de **R$ 933** antes de se pagar (só infraestrutura; sem tempo do Juan).
- **Três jeitos de melhorar a margem:** (1) preço fixo de R$ 49,90 (equilíbrio cai de 8 para 6, ano 1 passa de -R$ 402 para +R$ 378); (2) R$ 59,90 (equilíbrio 5, ano 1 +R$ 1.158); (3) conferir se os planos pagos do Supabase e da Vercel já são necessários hoje (se algum for grátis, o equilíbrio cai).
- **Condições do conselho sobre dinheiro:** "a conta fecha com um fundador só?" — **ainda não respondida**: faltam os custos reais e o tempo do Juan. A garantia ("devolver implantação") **não foi calculada**, porque a implantação não está nos números.
- Isto não é consultoria financeira nem tributária. Um contador deve conferir impostos e a estrutura.

---

# Unit economics: Bicuíra Fideliza (cenário de assinatura apenas: R$ 39,90 por estabelecimento ao mês; sem implantação e sem % variável)

Every number below comes from the input file. Nothing is looked up or guessed.

## One estabelecimento-mês

| line | per estabelecimento-mês |
| --- | ---: |
| Price | $39.90 |
| Custo variável por estabelecimento (não informado; a definir com o Juan) | -$0.00 |
| **Contribution** (what each estabelecimento-mês leaves to pay the fixed costs) | **$39.90** (100%) |

## The margin that matters

Fixed costs: $293 a month (Supabase Pro (estimativa: US$ 25 x R$ 5,50) $138, Vercel Pro (estimativa: US$ 20 x R$ 5,50) $110, Apple Developer (estimativa: US$ 99/ano ÷ 12 x R$ 5,50) $45).

- **Break-even: 8 estabelecimento-mêss a day.** Below that you lose money every month.
- **Profit margin at your plan** (12 a day): **39%** of every sale, after every cost.
- Capacity: 1000 a day.

## Year 1, month by month

| month | estabelecimento-mêss a day | revenue | profit | cumulative (after $0 startup) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | $40 | -$253 | -$253 |
| 2 | 2 | $80 | -$213 | -$466 |
| 3 | 3 | $120 | -$173 | -$639 |
| 4 | 4 | $160 | -$133 | -$773 |
| 5 | 5 | $200 | -$93 | -$866 |
| 6 | 6 | $239 | -$53 | -$919 |
| 7 | 7 | $279 | -$14 | -$933 |
| 8 | 8 | $319 | $26 | -$907 |
| 9 | 9 | $359 | $66 | -$840 |
| 10 | 10 | $399 | $106 | -$734 |
| 11 | 11 | $439 | $146 | -$588 |
| 12 | 12 | $479 | $186 | -$402 |

- **Year 1 operating profit: -$402** on $3,112 of revenue.
- After the $0 startup spend: -$402.
- Startup money earned back: not within year 1.
- Cash you need before it pays for itself: **$933**.

## What if

| scenario | margin at plan | break-even a day | year 1 profit |
| --- | ---: | ---: | ---: |
| Base plan | 39% | 8 | -$402 |
| Price -10% | 32% | 9 | -$714 |
| Volume -20% | 24% | 8 | -$1,025 |
| Unit costs +15% | 39% | 8 | -$402 |

## Red flags

- Year 1 loses money on operations (-$402).
- The startup spend is not earned back within year 1.
