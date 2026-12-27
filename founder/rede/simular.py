"""Rede de indicação: 24 meses, começando em janeiro, uma cidade nova a cada 3 meses. Uso: python3 simular.py"""
import random
N=3000; T=random.triangular
OCUP=[.7,.7,.45,.3,.2,.2,.45,.25,.3,.35,.45,.7]          # ocupação das pousadas por mês (suposição)
BASE=dict(casa=(.05,.18,.10),   # casa procurada -> paga (painel: 15%)
          pous=(.08,.30,.18),   # pousada procurada -> indica de verdade (painel: 20%)
          link=(.4,.8,.65),     # hóspedes que recebem o cartão, nas que indicam (painel: 60 a 75%)
          usa=(.02,.15,.06),    # quem recebe e vai a uma casa da rede (suposição)
          conta=(80,220,120))   # R$ por mesa (suposição)
def roda(F,preco,cidades,casas=60,pous=30):
    p={k:T(*v) for k,v in F.items()}; C=[]; cx=0; rec=[]; so=[]; mesas_alta=[];mesas_baixa=[]; cli=0; vend=0
    for m in range(24):
        if m%3==0 and len(C)<cidades: C.append(dict(ini=m,c=0,p=0))
        r=0;custo=293;cli=0
        for x in C:
            idade=m-x['ini']; oc=OCUP[m%12]
            if idade<3:
                custo+=400                                   # viagem e material de cada mês de abertura
                x['c']+=sum(random.random()<p['casa'] for _ in range(casas//3)); x['p']+=sum(random.random()<p['pous'] for _ in range(pous//3))
            elif random.random()<.5: x['c']+=random.random()<p['casa']*2  # entra um ou outro depois
            if not x['c']: continue
            grupos=9*oc*30/3*x['p']                          # 9 quartos, estadia de 3 noites
            mesas=grupos*p['link']*p['usa']/x['c']; (mesas_alta if oc>=.7 else mesas_baixa if oc<=.3 else []).append(mesas)
            pausa=.4 if oc<=.3 else 0
            sai=.04 if mesas>=2.5 else .08 if mesas>=1 else .18
            x['c']-=sum(random.random()<sai*(1-pausa) for _ in range(x['c']))
            pag=x['c'] if idade>0 else 0                     # primeiro mês grátis
            r+=pag*preco*(1-pausa); cli+=x['c']
        s=r*.87-custo-2*cli; cx+=s; rec.append(r); so.append(s)
    md=lambda v:sum(v)/len(v) if v else 0
    return cli,md(rec[12:]),md(so[12:]),cx,md(mesas_alta),md(mesas_baixa)
q=lambda v,x:sorted(v)[int(x*(len(v)-1))]
def mostra(n,F,preco,cid):
    random.seed(5); R=[roda(F,preco,cid) for _ in range(N)]; print('\n##',n)
    for i,l in enumerate(('clientes no mês 24','receita/mês no ano 2','sobra/mês no ano 2','caixa em 24 meses','mesas por casa/mês, alta','mesas por casa/mês, baixa')): v=[r[i] for r in R]; print(f'{l:28} ruim {q(v,.1):8.1f} | meio {q(v,.5):8.1f} | bom {q(v,.9):8.1f}')
    print('chance: sobra>=10k',f"{100*sum(r[2]>=10000 for r in R)/N:.0f}%",'| sobra>=2k',f"{100*sum(r[2]>=2000 for r in R)/N:.0f}%",'| caixa azul',f"{100*sum(r[3]>=0 for r in R)/N:.0f}%")
mostra('A: como testada, 1 cidade',BASE,149,1)
mostra('B: como testada, 6 cidades',BASE,149,6)
M={**BASE,'usa':(.06,.30,.15),'pous':(.15,.45,.30)}
mostra('C: hóspede ganha um mimo (suposição), 1 cidade',M,149,1)
mostra('D: hóspede ganha um mimo (suposição), 6 cidades',M,149,6)
