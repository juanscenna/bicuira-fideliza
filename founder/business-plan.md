# Bicuíra Fideliza · Business plan

**Verdict: Not yet**

- ✓ Each estabelecimento-mês earns $39.90 before fixed costs (100% contribution).
- ✗ Year 1 operating LOSS: $402.
- ✓ Break-even is 8 estabelecimento-mêss a day against a capacity of 1000.
- ✗ 0 of 20 simulated buyers buy (0%, the bar is 25%).

| key number | |
| --- | ---: |
| Price | $39.90 a estabelecimento-mês |
| Profit margin at plan | 39% per estabelecimento-mês |
| Break-even | 8 estabelecimento-mêss a day |
| Year 1 operating profit | $-402 |
| Startup spend | $0 |
| Cash needed before it pays for itself | $933 |
| Startup money earned back | not in year 1 |
| Buyer panel | 0 buy · 20 pass |

## The idea

- What it is: cartão de fidelidade digital (sem aplicativo) para restaurantes, bares, pousadas e cafés/padarias, criado pela Bicuíra Digital. O cliente final escaneia um QR Code, se cadastra e recebe o cartão (página web; Apple Wallet e Google Wallet em configuração). O dono registra visitas e resgates num painel web e vê métricas e avisos. Um único sistema atende vários estabelecimentos.
- Who it is for: donos de restaurantes, bares, pousadas e cafés/padarias de Garopaba, Praia do Rosa, Imbituba e região (Santa Catarina), em cidade de praia com fluxo de moradores e turistas. O cliente final é o consumidor desses locais (morador ou turista).
- What it sells, at what price: três modelos de fidelidade (um por estabelecimento): selos (pronto), pontos (pronto, R$ 1 = 1 ponto, escada de prêmios definida pela casa) e cashback (ainda não construído). Cobrança proposta: implantação R$ 299,90 (Apple Wallet incluído) + mensalidade R$ 39,90 + R$ 1 por selo dado (modelo selos) ou 1,5% do consumo registrado no cartão no mês (modelos pontos e cashback; negociado na conversa, não aparece nas apresentações). Em aberto: R$ 1 por selo pesa em conta pequena (cafezinho de R$ 8 = 12%).
- Where and how: venda direta pelo WhatsApp e conversa pessoal com o dono (Juan Scenna), apresentação comercial em PDF/HTML. Implantação prometida em 10 dias úteis após a aprovação. Cada estabelecimento recebe logo e cores próprios, QR Code impresso e login do dono.
- Budget and constraints: orçamento não informado (a definir). Sistema construído com Next.js + Supabase + Vercel. Um fundador (Juan). Sem número de clientes pagantes confirmado. Real até agora: Pousada Sonhos do Rosa (case de selos, telas reais com hóspedes fictícios); um restaurante interessado em pontos que está fazendo as contas (meta: fechar antes do verão); Comida Caseira Rosa Norte como piloto em andamento, sem resultados. Faltam: validade dos pontos (decisão em aberto), cashback, prints reais e vídeo. Decisão do Juan (nov/2026): vender como produto pronto.

## Summary

**O que é:** cartão de fidelidade digital sem aplicativo para restaurantes, bares, pousadas e cafés de Garopaba, Praia do Rosa e Imbituba. Feito pela Bicuíra Digital (Juan).

**Veredito (calculado): Not yet / Ainda não.** Duas checagens falham: o cenário de 12 estabelecimentos no ano 1 dá **prejuízo de R$ 402** a R$ 39,90 por mês (custos estimados) e **0 de 20 compradores simulados** compraria (a barra é 25%).

**Os três números:** R$ 39,90 por estabelecimento ao mês deixa 100% de contribuição, equilíbrio em **8 estabelecimentos**, ano 1 no cenário: **-R$ 402**. A R$ 49,90 fixo: equilíbrio 6, ano 1 **+R$ 378** (mesmas premissas).

**Painel e conselho:** os dois concordam que a **cobrança em três partes** (implantação + mensalidade + variável) e a **falta de prova** são o maior problema. Discordam em foco x expansão (ver `board.md`).

**Maior risco:** o dono não registrar visitas, ou nem comprar, porque o cartão de papel e as opções grátis resolvem o suficiente.

**O que o Juan precisa para começar:** cerca de R$ 933 de caixa só para a infraestrutura no cenário (estimativa) e um teste real com 10 donos.

**A coisa a fazer esta semana:** falar com 10 donos, com uma proposta fixa e um mês de teste, e ver quantos aceitam.

*O painel é de compradores simulados e os números são projeções com custos estimados. Clientes e orçamentos reais confirmam. Não é consultoria financeira, jurídica ou tributária.*

## What the board said

### 1. O voto
**3 × FUND IF** (nenhum "fund" puro, nenhum "pass"). Nota média: **5,3 / 10** (Offers 5 · Monopoly 5 · Product 6).
Ninguém disse para parar. Todos disseram: "só com condições, e a primeira é prova real".

### 2. Riscos levantados por mais de um conselheiro (vêm primeiro)
1. **A cobrança pode fazer o dono parar de registrar visitas** (os três). R$ 1 por selo pesa em conta pequena (cafezinho de R$ 8 = 12%); 1,5% do consumo pode soar como taxa sobre faturamento. Se o dono não registra, o cartão morre em silêncio e a receita variável some.
2. **Não há prova** (os três). Nenhum cliente pagante confirmado, nenhum resultado medido, nenhum depoimento. O case de selos usa hóspedes fictícios; o piloto Rosa Norte ainda não tem número.
3. **Concorrência nunca foi mapeada** (Offers e Monopoly). Sem isso não se sabe se há diferencial ou se o concorrente é o cartão de papel e a planilha.
4. **Parte do que se vende como "pronto" não está pronto** (Offers e Product): cashback não existe, validade dos pontos não está decidida, Apple/Google Wallet ainda em configuração.

### 3. Onde discordam
- **Foco × expansão.** O Product quer vender um modelo só até haver clientes pagantes; o Monopoly quer, além disso, um plano para sair de Garopaba/Rosa sem depender só do Juan. Os dois podem ser verdade, mas em ordem: foco primeiro.
- **Garantia.** Só o Offers pede garantia e nome de oferta; o Product trata o risco de uso (dono parar de registrar) como anterior a qualquer garantia.
- **Efeito de rede local.** O Monopoly vê como possível força (vários locais usando o mesmo hábito de escanear), mas só como hipótese; os outros não contam com ele.

### 4. Condições (checklist para o resto do pacote)
- [ ] Fechar ao menos um cliente pagante real (o restaurante de pontos ou o piloto Rosa Norte) e medir taxa de registro de visitas, taxa de retorno e ticket médio, sem inventar números.
- [ ] Simplificar a cobrança em uma frase (teto mensal ou valor fixo por visita) e testar com donos. → `/founder-consumer`, `/founder-pricing`, `/founder-cfo`
- [ ] Mapear concorrentes e substitutos e achar a lacuna defensável. → `/founder-competitors`
- [ ] Vender e entregar um só modelo (selos ou pontos) até haver clientes pagantes; cashback e validade dos pontos só entram na oferta depois de decididos e construídos. → `/founder-offer`
- [ ] Escrever uma garantia que o CFO confirme que aguenta, e dar nome à oferta. → `/founder-cfo`, `/founder-offer`
- [ ] Cronometrar, em celulares reais e com gente de fora, o caminho do QR escaneado até o cartão na tela; Wallet funcionando ou fora da promessa. → `/founder-launch`
- [ ] Conta fecha com um fundador só? Margem, ponto de equilíbrio e caixa (orçamento está "a definir"). → `/founder-cfo`
- [ ] Plano para sair de Garopaba/Rosa sem depender só do Juan. → `/founder-marketing`, `/founder-launch`

### 5. A versão mais forte deste negócio (segundo o conselho)
Um cartão de fidelidade para **casas de praia da região**, vendido primeiro com **um único modelo simples (selos ou pontos)**, com uma **cobrança que cabe numa frase e não parece imposto sobre o faturamento**, e com **um ou dois clientes pagantes medidos de verdade** antes de falar em cashback, Wallet e outros tipos de negócio. Isso é mais estreito do que o que está nas apresentações hoje (três modelos, quatro tipos de negócio) e do que a decisão de vender como "produto pronto": o conselho diz plainamente que o material comercial promete mais do que o sistema entrega nas partes de cashback e Wallet.

### Próximo passo
`/founder-competitors` (quem já está lá) e `/founder-consumer` (o painel de compradores simulados, que gera ideias de objeções, não prova de venda).

## The competition

> Levantamento feito em 09/12/2026 com busca web aberta (limitada a resultados dos EUA, em português) e leitura direta de algumas páginas. **Não encontrei nenhum concorrente local de Garopaba, Praia do Rosa ou Imbituba**: isso é uma lacuna da busca, não prova de que não existam. Preços "n/d" não estavam publicados ou não foram achados. Tudo o que está aqui tem fonte na planilha `competitors.csv`.

### Quem está no mercado
| Nome | Tipo | Preço do item comparável | Observação |
|---|---|---|---|
| [Fidelimax](https://www.fidelimax.com.br/precos) | direto | não publicado; filial extra R$ 59/mês | Combos Start/Pro/Vip com app próprio, WhatsApp e mentoria; cita "Hotel e Pousada" como segmento; diz ter "+70k lojistas ativos" (afirmação deles) |
| Fidel | direto | versão gratuita (segundo [Saipos](https://saipos.com/restaurante/cartao-fidelidade-digital-para-restaurante)) | App de pontos/carimbos para pequenos negócios, restaurantes incluídos |
| Fidelizza | direto | versão gratuita (mesma fonte) | Não verificado no site oficial |
| SmartBis, Donuz | direto | exigem assinatura (mesma fonte) | Valor não encontrado |
| [Fidelizar+](https://www.nuvemshop.com.br/loja-aplicativos-nuvem/fidelizar-mais) | indireto (e-commerce) | R$ 549 a R$ 699,90/mês | Mostra que programas completos custam bem mais que R$ 39,90, mas para outro público |
| [Pushwoosh](https://www.pushwoosh.com/pricing) | indireto | grátis até 1.000 usuários ativos; depois US$ 7 por 1.000 | Faz cartão em Apple/Google Wallet; é ferramenta global, não é feita para a casa de praia |
| [Mercado Pago](https://www.mercadopago.com.br/blog/programa-fidelidade-digital-mercado-pago) | indireto | "sem custo adicional" (blog deles) | Quem já usa a maquininha pode usar |
| Cartão de papel / [gerador grátis](https://www.infinitepay.io/materiais/gerador-cartao-fidelidade) | substituto | grátis + impressão | O substituto mais forte |
| Planilha / caderno | substituto | grátis | |

**Faixa de preço (o que foi achado):** de **grátis** (Fidel, Fidelizza, papel) a **R$ 549–699,90/mês** (Fidelizar+, e-commerce). Fidelimax não publica. O Fideliza (R$ 299,90 + R$ 39,90/mês + variável) fica no meio, **mas bem acima de "grátis"** e com uma parte variável que os concorrentes encontrados não mostram.

### Mapa de posição (texto)
- **Eixo 1: preço** (grátis ←→ caro) · **Eixo 2: foco** (genérico ←→ negócio de praia local)
- Grátis e genérico: Fidel, Fidelizza, papel, planilha.
- Caro e genérico: Fidelimax (pacote completo, sem preço público), Fidelizar+ (e-commerce).
- **Meio do preço e local: ninguém encontrado.** É onde o Fideliza está, mas só porque a busca não achou ninguém local, não porque se provou o vazio.

### Reclamações dos clientes dos concorrentes
Muito pouco foi possível levantar: nenhuma página de avaliações de restaurantes sobre esses produtos.
- Fidelimax: uma única reclamação no Reclame Aqui sobre "taxa de integração" informada só depois de contratar (tema **fino**, 1 caso; a página diz que a empresa tem menos de 10 reclamações avaliadas). [Fonte](https://www.reclameaqui.com.br/empresa/fidelimax/lista-reclamacoes/)
- Cartão de papel: a tese de que se perde ("60 a 70% perdidos") aparece só em blogs de empresas que vendem a alternativa digital, sem fonte primária (Pushwoosh). **Não use esse número.**

### A lacuna (com o que a evidência permite dizer)
- **Sinal fraco de lacuna:** nada local encontrado; nenhum concorrente achado fala de pousada e restaurante de praia com moradores e turistas; ninguém mostrou preço fechado de implantação.
- **Sinal fraco de risco:** existe fornecedor **gratuito** (Fidel, Fidelizza) e substituto grátis (papel). O Fideliza precisa mostrar por que vale pagar R$ 299,90 + R$ 39,90 por mês.
- **Conclusão honesta:** a lacuna **não está provada**. O que a pesquisa permite afirmar é só que não achei produto local equivalente. Falta (a) pesquisar no Instagram e no Google Maps da região quem já usa cartão digital e (b) perguntar aos donos o que usam hoje.

### Quem copia mais rápido
- **Fidelimax**, que já cita "Hotel e Pousada" e tem estrutura de implantação, e **Fidel/Fidelizza**, que já são gratuitos e baratos de adotar.
- Um dono com **planilha ou Mercado Pago** pode virar substituto sem trocar nada.

## The buyer panel

**0 buy · 20 pass** (0% buy) out of 20 simulated buyers. Seed 301762, so the same cards can be dealt again.

These are simulated buyers, not customers. Use this to find objections and weak spots, then confirm the big ones with real people before you spend.

### By segment

| group | buyers | buy rate |
| --- | ---: | ---: |
| Restaurante ou bar | 8 | 0% |
| Pousada | 6 | 0%  (thin) |
| Café ou padaria | 6 | 0%  (thin) |

### By buying behaviour

| group | buyers | buy rate |
| --- | ---: | ---: |
| Que já tem sistema de caixa | 2 | 0%  (thin) |
| Sazonal | 2 | 0%  (thin) |
| Desconfiado de taxa | 4 | 0%  (thin) |
| Dono que atende no balcão | 4 | 0%  (thin) |
| Quem já usa cartão de papel | 3 | 0%  (thin) |
| Curioso com tecnologia | 3 | 0%  (thin) |
| Que decide com sócio ou família | 2 | 0%  (thin) |

### By income

| group | buyers | buy rate |
| --- | ---: | ---: |
| $10,000 to $21,000 | 7 | 0%  (thin) |
| under $10,000 | 6 | 0%  (thin) |
| $21,000 and up | 7 | 0%  (thin) |

### Why they pass

| reason | buyers | in their words |
| --- | ---: | --- |
| habit | 9 | "Meu cartão de papel já funciona bem o suficiente e não me custa quase nada. Pagar mensalidade mais R$ 1 por selo para trocar uma coisa que já resolve não faz sentido no meu caixa." (P005) · "Já tenho cartão de carimbo impresso e funciona bem o suficiente. No inverno eu corto horas de funcionário, não vou pagar mensalidade e ainda por selo por algo que meu papel já resolve." (P007) |
| price | 5 | "Eu já tenho sistema de caixa com recursos de fidelidade, então pagar implantação, mensalidade e ainda uma porcentagem por cima não me convence. Não consigo calcular quanto vai sair no fim do mês e eu só olho o caixa na última semana." (P001) · "Não entendo a conta: tem implantação, mensalidade e ainda um pedaço por selo ou do que passa no cartão. No inverno a casa fica quase vazia e eu penso em caixa mês a mês, então não quero uma cobrança que não sei quanto vai dar." (P002) |
| trust | 3 | "Eu conheço quase todo hóspede pelo nome e atendo no balcão, então não sinto falta de um cartão no celular. E nem sei se essa empresa vai estar aí daqui a um ano." (P004) · "Já paguei mensalidade de sistema que quase não usei e não quero mais cobrança variável. Aqui tem implantação, mensalidade e ainda R$ 1 por selo ou 1,5% do consumo, e eu não sei quanto vai dar no fim do mês. E se o Juan sumir, fico sem os dados dos meus clientes." (P012) |
| need | 3 | "Na pousada o hóspede vem, fica uns dias e some até outra temporada. Eu conheço quem volta pelo nome, então cartão de fidelidade não resolve um problema que eu sinta hoje, e ainda é mais uma coisa no caixa na alta temporada." (P008) · "Na pousada o hóspede fica uns dias e vai embora, e eu conheço quase todo mundo pelo nome no balcão. Não vejo onde um cartão de selos mudaria quem volta, e ainda tem taxa por selo que eu não sei quanto vai pesar no fim do mês." (P013) |

### Why they buy

| reason | buyers | in their words |
| --- | ---: | --- |

### What would flip a no

- Um preço único e fixo por mês, sem porcentagem, com um exemplo de conta feito com o movimento da minha casa, e a prova de que traz cliente de volta melhor do que o que já tenho no caixa.
- Um preço fechado por mês, sem porcentagem nem valor por selo, e testar uns dois meses sem pagar a implantação para ver se volta cliente. Ajudaria ver o cartão funcionando em outra casa da região, já que conheço o trabalho do Juan.
- Um valor fixo por mês, sem cobrança por selo nem porcentagem, e poder cancelar quando quiser sem multa. Ou um teste de um ou dois meses sem implantação.
- Poder exportar a lista dos meus clientes a qualquer hora e ver outra pousada daqui usando há tempo, e o Juan me explicar na prática, no balcão, que os dados ficam comigo.
- Ver funcionando de graça por um mês na minha padaria, com o registro feito em um toque sem digitar valor, e sem cobrar por selo.
- Preço fixo e fechado por mês, sem taxa por selo nem percentual do consumo, e um teste de um ou dois meses sem implantação para eu ver se o cliente usa de verdade.
- Ver funcionando em uma pousada parecida com a minha, sem mensalidade no inverno e sem cobrança por selo.
- Poder exportar a lista de clientes quando eu quiser, e ver um exemplo funcionando numa pousada parecida com a minha, com hóspede que voltou.
- Ver funcionando na casa de outro dono que eu conheço, com o Juan me mostrando que dá mais retorno de cliente do que o papel, e sem cobrança por selo.
- Ver funcionando de graça por um mês na minha casa, ou um preço fixo só de mensalidade, sem cobrança por selo, e outro dono da região me dizendo que os clientes voltaram.
- Ver funcionando de verdade em outra casa da região, com o dono me dizendo que não atrasa o caixa, e o Juan vir conversar com a gente (eu e meu sócio) sobre como fica na nossa casa.
- Preço fixo por mês, sem cobrança por selo nem por consumo, e a garantia por escrito de que eu posso exportar a lista dos meus clientes a qualquer hora e cancelar sem multa.

20 buyers gave all four price answers. Run founder-pricing's van_westendorp.py on the answers folder.

## Pricing

> Os compradores são simulados e foram lidos como "mensalidade em R$" (o brief não dizia a moeda nem a base; os 20 agentes interpretaram como mensalidade). Serve para escolher o que testar, não é prova. A curva completa está em `pricing-curve.md` (o "$" da ferramenta é R$).

### 1. O preço
- **Faixa aceitável (painel): R$ 15 a R$ 70 por mês.** Ponto de menor resistência: R$ 15. Ponto de "barganha = caro": R$ 30. Teto: R$ 70.
- **R$ 39,90 por mês fica dentro da faixa.** A mensalidade em si não é o problema.
- **O problema é a estrutura da cobrança**, não o valor: 15 dos 20 compradores citaram a soma de implantação + mensalidade + variável (R$ 1 por selo ou 1,5% do consumo) como o que não entendem ou não aceitam. Na amostra, "preço" e "hábito" (cartão de papel) somam 14 dos 20 motivos para não comprar.
- Concorrentes encontrados vão de grátis a R$ 549–699,90/mês (e-commerce); o preço da Fidelimax não é público (ver `competitors.md`).
- **Recomendação para testar (decisão do Juan):** uma versão **tudo incluído, preço fixo por mês, sem implantação e sem variável**, dentro da faixa. Com os custos estimados do CFO (que precisam ser confirmados):

| preço fixo/mês | equilíbrio (estabelecimentos) | resultado do ano 1 no cenário de 1 novo por mês* | caixa necessário |
|---|---:|---:|---:|
| R$ 39,90 | 8 | -R$ 402 | R$ 933 |
| R$ 49,90 | 6 | R$ 378 | R$ 716 |
| R$ 59,90 | 5 | R$ 1.158 | R$ 573 |

*O cenário é só para ver a conta, não previsão: o painel teve 0 de 20 compradores. Não inclui o tempo do Juan, impostos, nem a implantação de R$ 299,90 nem o variável atual.

### 2. Degraus (good / better / best)
Não montei escada nova. O que já existe (selos e pontos) é a escolha de modelo, não de nível. Se quiser degraus, pense em: **básico** (selos, preço fixo) e **com pontos e avisos automáticos** (um pouco acima). Só depois de ter clientes.

### 3. Oferta de abertura (proposta, o Juan confirma)
Primeiros clientes da região: **1 mês grátis e sem implantação** em troca de poder mostrar o cartão funcionando e contar o que aconteceu (sem inventar números). Com data final definida e quantidade limitada de vagas, para não treinar ninguém a esperar desconto. Valores fora do padrão do piloto precisam da confirmação do Juan (regra do projeto).

### 4. O que testar com donos de verdade
- **A:** estrutura atual (R$ 299,90 + R$ 39,90 + variável). **B:** fixo R$ 49,90 sem implantação. Mostrar uma das duas propostas para 5 donos cada, por WhatsApp ou balcão, e ver quantos aceitam um mês de teste.
- Medir também: quantos donos pedem para exportar dados e quantos já usam cartão de papel.

### 5. As três objeções de preço do painel (palavras deles)
1. "Não entendo a conta: tem implantação, mensalidade e ainda um pedaço por selo ou do que passa no cartão." (P002)
2. "Já tenho cartão de carimbo impresso e funciona bem o suficiente... não vou pagar mensalidade e ainda por selo por algo que meu papel já resolve." (P007)
3. "Já paguei mensalidade de sistema que quase não usei e não quero mais cobrança variável." (P012)

## The offer

> **Não re-testei no painel** (a skill sugere um novo painel rápido; deixei para depois de definir a cobrança com o Juan). Tudo abaixo é proposta, não resultado.

### Problemas do comprador e a resposta (nas palavras do painel)
| o que o dono diz | resposta da oferta |
|---|---|
| "Já tenho cartão de papel e funciona" | Mostrar o que o papel não mostra: quem voltou e quando sumiu, no painel. **Só dizer isso quando houver dado real de um cliente piloto.** |
| "Não entendo a conta" | **Uma frase, um preço fixo por mês** (ver `pricing.md`), sem % e sem R$ 1 por selo. |
| "E se a Bicuíra sumir e eu perder os dados?" | **Exportar a lista de clientes a qualquer hora** e dizer isso por escrito. **Verificar se o sistema já faz** (não confirmei). |
| "Meu funcionário esquece de registrar" | Registro em poucos segundos, com desfazer (já existe). Treinar a equipe no dia da implantação. |
| "O turista vai embora" | Foco em morador e turista que volta na temporada; **não prometer retorno**. |
| "Existe app grátis" | Honestidade: existem (Fidel, Fidelizza). Diferença: feito na região, com cuidado, sem app. |
| "Ver funcionando em outra casa" | Um ou dois pilotos com nome e permissão do dono, tela real, **sem inventar resultado**. |

### A oferta (proposta)
- **Nome (sugestão simples):** "Cartão Fideliza, mês de teste".
- **Pilha:** cartão com a logo e as cores da casa + QR impresso + login do dono + implantação em 10 dias úteis + exportação dos clientes + cancelar sem multa.
- **Preço:** fixo por mês, definido pelo Juan (`pricing.md`: R$ 49,90 como ponto de teste).
- **Teste:** 1 mês grátis e sem implantação para os primeiros da região, com data final.
- **Garantia:** "cancela sem multa a qualquer momento". Garantia de dinheiro de volta **não** foi calculada pelo CFO.
- **Só vender o que existe hoje:** selos e pontos. **Cashback e validade dos pontos ficam fora** até estarem decididos e construídos; Wallet só se estiver funcionando.

### Pontuação (value equation, minha leitura, sem dado real)
Resultado sonhado: moderado (vem do relato do dono, não provado). Probabilidade percebida: **baixa** (não há case com resultado). Tempo: bom (10 dias úteis). Esforço do dono: bom (5 segundos por visita). O ponto fraco é a **prova**.

## The numbers

**Aviso:** os custos fixos (Supabase, Vercel, Apple Developer, câmbio) são **estimativas minhas, não conferidas** (ver `cfo-sources.md`). O tempo do Juan, impostos e custos de mensagem **não entram**. O crescimento (1 novo estabelecimento por mês) é **cenário, não previsão**: o painel teve 0 de 20 compradores. Os "$" da ferramenta são R$.

- **A margem:** cada estabelecimento deixa R$ 39,90 por mês (sem custo variável conhecido). Os fixos estimados somam R$ 293 por mês.
- **A linha para vigiar:** o número de estabelecimentos pagantes. O equilíbrio é **8 estabelecimentos** a R$ 39,90; com 6, a conta passa a ficar no negativo (cenário de metade do volume: perde R$ 1.958 no ano 1).
- **Caixa:** no cenário, a operação precisa de cerca de **R$ 933** antes de se pagar (só infraestrutura; sem tempo do Juan).
- **Três jeitos de melhorar a margem:** (1) preço fixo de R$ 49,90 (equilíbrio cai de 8 para 6, ano 1 passa de -R$ 402 para +R$ 378); (2) R$ 59,90 (equilíbrio 5, ano 1 +R$ 1.158); (3) conferir se os planos pagos do Supabase e da Vercel já são necessários hoje (se algum for grátis, o equilíbrio cai).
- **Condições do conselho sobre dinheiro:** "a conta fecha com um fundador só?" — **ainda não respondida**: faltam os custos reais e o tempo do Juan. A garantia ("devolver implantação") **não foi calculada**, porque a implantação não está nos números.
- Isto não é consultoria financeira nem tributária. Um contador deve conferir impostos e a estrutura.

---

## Unit economics: Bicuíra Fideliza (cenário de assinatura apenas: R$ 39,90 por estabelecimento ao mês; sem implantação e sem % variável)

Every number below comes from the input file. Nothing is looked up or guessed.

### One estabelecimento-mês

| line | per estabelecimento-mês |
| --- | ---: |
| Price | $39.90 |
| Custo variável por estabelecimento (não informado; a definir com o Juan) | -$0.00 |
| **Contribution** (what each estabelecimento-mês leaves to pay the fixed costs) | **$39.90** (100%) |

### The margin that matters

Fixed costs: $293 a month (Supabase Pro (estimativa: US$ 25 x R$ 5,50) $138, Vercel Pro (estimativa: US$ 20 x R$ 5,50) $110, Apple Developer (estimativa: US$ 99/ano ÷ 12 x R$ 5,50) $45).

- **Break-even: 8 estabelecimento-mêss a day.** Below that you lose money every month.
- **Profit margin at your plan** (12 a day): **39%** of every sale, after every cost.
- Capacity: 1000 a day.

### Year 1, month by month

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

### What if

| scenario | margin at plan | break-even a day | year 1 profit |
| --- | ---: | ---: | ---: |
| Base plan | 39% | 8 | -$402 |
| Price -10% | 32% | 9 | -$714 |
| Volume -20% | 24% | 8 | -$1,025 |
| Unit costs +15% | 39% | 8 | -$402 |

### Red flags

- Year 1 loses money on operations (-$402).
- The startup spend is not earned back within year 1.

## Marketing

> Sem orçamento informado (a definir). Nenhum número de alcance, custo por cliente ou conversão foi inventado. Datas abaixo são relativas ao dia 1, que o Juan escolhe.

### Posicionamento
Para o dono de casa de praia da região que quer saber quem volta, **o cartão de fidelidade no celular do cliente, sem aplicativo, feito aqui e com preço fixo**. Concorrentes achados são genéricos, grátis ou sem preço público; o que a evidência permite dizer: ninguém local foi encontrado, **não está provado que não existe** (ver `competitors.md`).

### Canais (os que o próprio projeto já usa)
1. **Conversa direta e WhatsApp** com donos que já conhecem a Bicuíra (clientes de site e automação). Canal principal.
2. **Visita e demonstração no balcão** com o cartão da própria casa em um celular.
3. **Instagram da Bicuíra** com tela real do cartão (fictícia marcada como "dados fictícios de demonstração").
4. **Indicação:** pedir ao primeiro piloto que apresente a outro dono.
Não incluí anúncio pago: sem orçamento e sem prova, seria gastar para vender uma promessa.

### 30 dias de lançamento (dia 1 = escolha do Juan)
- **Dias 1–3:** definir cobrança em uma frase e lista de 10 donos para chamar (restaurantes, pousadas, cafés/padarias que já conhece).
- **Dias 4–10:** chamar os 10 pelo WhatsApp com a mensagem abaixo; oferecer visita e 1 mês de teste.
- **Dias 11–20:** instalar 1 a 3 pilotos; registrar tela real (com permissão do dono) e **números reais** (visitas registradas, retornos) sem arredondar.
- **Dias 21–30:** só depois de dado real, publicar o caso no Instagram e pedir indicações.

### 10 ganchos (sem prometer resultado)
1. "Seu cartão de carimbo tem um problema: você não sabe quem voltou."
2. "Fidelidade sem aplicativo: o cliente escaneia, se cadastra e pronto."
3. "Um preço por mês. Sem porcentagem do seu caixa." *(só se o Juan fechar o preço fixo)*
4. "Registrar uma visita leva poucos segundos. Errou? Desfaz."
5. "Com a logo e as cores da sua casa."
6. "Feito em Garopaba, por quem atende o dono, não um call center."
7. "Seus dados de clientes são seus e você pode exportar quando quiser." *(só depois de confirmar que existe)*
8. "Morador e turista: cartões diferentes, a mesma casa."
9. "Selos ou pontos: você escolhe um." *(sem cashback até existir)*
10. "Quer ver como fica na sua casa? Chama no WhatsApp."

### Mensagem de abertura (WhatsApp)
> "Oi, [nome]! Aqui é o Juan, da Bicuíra. Montei um cartão de fidelidade digital (sem app) para casas aqui da região. Posso te mostrar como ficaria o da [casa], sem compromisso?"

### Quanto dá para pagar por cliente
**Não dá para calcular:** falta o valor de um cliente ao longo do tempo (nenhum cliente pagante, preço indefinido). O CFO só mostra que, a R$ 39,90 por mês fixo, um estabelecimento cobre menos de 1/7 dos custos fixos estimados.

### Números para vigiar
Quantos donos respondem, quantos aceitam o teste, quantos registram visitas na 1ª semana, quantos clientes finais se cadastram por dia, quantos voltam.

## Brand

> A Bicuíra **já tem identidade oficial** (logo, paleta, fontes) e o projeto proíbe redesenhar. Esta skill **não cria nome ou logo novos**; só orienta voz e promessa do Fideliza.

### Nome
**Manter "Bicuíra Fideliza".** Antes de qualquer mudança: checar marca no INPI, domínio e @ (não foram checados aqui, não tenho como confirmar). A busca de concorrentes não achou nada com esse nome, mas a busca era limitada.

### Promessa (uma linha)
"O cartão de fidelidade da sua casa, no celular do cliente, sem aplicativo."

### Tagline (sugestão)
"Tecnologia com raiz local." (já é a da Bicuíra; usar como assinatura, não inventar outra.)

### Voz
Direta, calorosa, do jeito de um vizinho que entende de tecnologia. Frases curtas. Sem "revolucione", "incrível", "garantido". Nunca prometer resultado (regra do projeto). Exemplo ruim: "Aumente suas vendas em 30%!" Exemplo bom: "Veja quem voltou na sua casa."

### Visual
Seguir `site-bicuira/CLAUDE.md`: Baloo 2 ExtraBold em títulos, Sora no resto, cores restinga/sol/areia/oceano/carvão/lima, fotografia costeira, rabiscos à mão, sem sombra pesada, sem gradiente roxo. O cartão de cada cliente usa a identidade **da casa**.

### O que o cliente vê primeiro
O QR impresso (A5), o cartão no celular com a logo da casa, a primeira mensagem do WhatsApp. Cuidar do QR e da primeira tela mais do que de qualquer anúncio.

## Operations

> Baseado no que está nos documentos do projeto (`docs/ONBOARDING-ESTABELECIMENTO.md`, README). Custos de fornecedor reais não foram informados; os do CFO são estimativas.

### Quem faz o quê
Hoje tudo passa por **uma pessoa (Juan)**: vender, configurar o estabelecimento no `/admin`, imprimir o QR, criar login do dono, dar treino e atender suporte. Essa é a maior fragilidade operacional (o painel simulado e o conselho apontaram).

### Rotina de implantação (já descrita no projeto)
1. Ficha do estabelecimento (`docs/NOVO-RESTAURANTE.md`): nome, logo, cores, modelo (selos ou pontos), prêmios, gasto mínimo. Slug confirmado antes de imprimir (não muda depois de impresso).
2. Criar o estabelecimento no `/admin`, criar login do dono (entregar pessoalmente), baixar QR A5.
3. Treinar quem fica no caixa (5 minutos) e fazer um teste com um cliente real.
4. Acompanhar a primeira semana.

### Ferramentas
Next.js + Supabase + Vercel; Apple Wallet e Google Wallet **em configuração**; WhatsApp para suporte.

### Licenças e checagens (a conferir; não são aconselhamento jurídico)
- **LGPD:** já há consentimento versionado e exclusão de dados. Conferir se o aviso de privacidade e o contrato com o dono dizem quem é o responsável pelos dados (o dono do estabelecimento) e que a Bicuíra é operadora.
- **Contrato curto** com o dono: preço, cancelamento sem multa, exportação de dados, o que acontece se a Bicuíra encerrar.
- **Impostos e emissão de nota** da cobrança mensal: ver com contador.

### Registro de riscos
| risco | o que fazer |
|---|---|
| Dono ou funcionário para de registrar visitas | Treino, lembrete no painel, olhar a taxa de registro na 1ª semana; cobrança fixa reduz o incentivo de não registrar |
| Juan é o único ponto de falha | Documentar a implantação (já há docs); definir quem atende se o Juan estiver ocupado na alta temporada |
| Perda de dados / queda do serviço | Backup do banco; plano de exportação para o dono; página de status simples |
| Wallet ainda sem credencial | Vender só o cartão web até estar funcionando |
| Prometer cashback/validade que não existem | Tirar do material comercial até existir |
| Imprimir QR com endereço errado | Conferir o slug antes de imprimir (regra já existente) |
| Suporte na alta temporada | Definir horário de atendimento; página de ajuda para o dono |

## Launch plan

> O teste de verdade vem antes do lançamento. O painel simulado deu 0 de 20; só pessoas reais confirmam. Datas dependem do dia 1 que o Juan escolher (estamos em 09/12/2026, início do verão).

### Teste barato primeiro (antes de vender em escala)
**Pré-venda com preço real.** Chamar 10 donos (lista dos que o Juan já conhece), com uma frase de preço (`pricing.md`) e a oferta de 1 mês de teste. **Meta de teste, escolhida por mim e a ser aceita ou mudada pelo Juan:** pelo menos **2 pilotos** aceitam. Se nenhum dos 10 aceita, **não escalar**; voltar à cobrança e à oferta.

### Contagem regressiva (dia 1 = Juan escolhe)
- **D-7 a D-1:** cobrança fechada em uma frase; confirmar se exporta dados; tirar cashback, validade e "produto pronto com Wallet" do material comercial; definir contrato curto.
- **D1–D10:** 10 conversas; ficha de cada interessado.
- **D11–D20:** implantar 1 a 3 pilotos; registrar tela real (com permissão).
- **D21–D30:** primeira semana de dados reais: registro de visitas, retorno, ticket médio; ouvir o dono.

### Dia de abertura de um piloto (roteiro)
1. Chegar com QR impresso, celular e a ficha. 2. Criar o estabelecimento e o login. 3. Cadastrar um cliente de verdade. 4. Registrar a primeira visita com o dono olhando. 5. Combinar uma conversa de 15 minutos na semana seguinte.

### Primeiros 30 dias: o que medir
Visitas registradas por dia, clientes cadastrados, clientes que voltaram (definição do sistema: visita que não é a primeira), pedidos de ajuda ao Juan, se o dono continua usando na semana 3.
O que mudar: se o dono não registra, mudar o fluxo ou a cobrança, não "insistir".

### Quando parar
Se após 10 conversas **ninguém** aceita um mês de teste grátis, o problema não é a execução, é a proposta. Parar e reabrir `/founder-offer`.

_The panel is simulated buyers and the numbers are projections from your inputs. Confirm demand with real customers and costs with real quotes before you spend. Not financial, legal or tax advice._
