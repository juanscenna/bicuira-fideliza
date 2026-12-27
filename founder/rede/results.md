# Rede de indicação (pousadas mandam hóspedes para restaurantes e cafés): simulação (27/12/2026)

Pessoas **simuladas** e projeções com taxas supostas: servem para achar problemas, não provam venda.

## Painel
| 40 restaurantes e cafés | Cartão (proposta v5, média R$ 74,90) | Rede (R$ 149) |
|---|---|---|
| Começam o mês grátis | 12 | 18 |
| Seguem pagando | 6 | 6 |
| Receita mensal somada | R$ 449 | R$ 894 |

- Preço virou o maior motivo do não (11 de 34). Muitos querem pagar só quando vier hóspede.
- Das 20 pousadas, 9 entrariam e **4 ainda indicariam dois meses depois**. Medo: a avaliação e a confiança do hóspede. Pedem escolher as casas e um benefício para o hóspede, que a proposta não tinha.
- Os 20 de fora mudaram para cidades turísticas; nesse grupo a comparação com o cartão é aproximada.

## 24 meses (3.000 rodadas, resultado do meio)
| | 1 cidade | 6 cidades | 6 cidades, hóspede ganha um mimo |
|---|---|---|---|
| Clientes no mês 24 | 3 | 18 | 28 |
| Sobra por mês no ano 2 | R$ 4 | R$ 1.606 | R$ 2.402 |
| Chance de sobrar R$ 10 mil/mês | 0% | 0% | 0% |

**Conclusão:** cobra mais por casa, mas também não chega a R$ 10 mil. Não conta o tempo do Juan nem o custo do mimo. O efeito do mimo é suposição, não foi testado no painel.

Taxas e contas em `simular.py` (saída em `saida.txt`); painel em `montar.py`, `somar.py`, `painel.txt`; propostas em `pitch-casas.md` e `pitch-pousadas.md`.
