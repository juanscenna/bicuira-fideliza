import json, pathlib
from collections import Counter
R=pathlib.Path(__file__).resolve().parent
ps=json.load(open(R/'personas.json'))
def c(d): return [{**p,'p_obj':p['objection'],**json.load(open(R/d/'answers'/f"{p['id']}.json"))} for p in ps]
a,b=c('grupo-a'),c('grupo-b')
P={'grupo-a':{'basico':49.9,'profissional':99.9,'completo':179.9},'grupo-b':{'basico':49.9,'profissional':99.9,'completo':399.9}}
AN={'grupo-a':{'basico':499,'profissional':999,'completo':1799},'grupo-b':{'basico':499,'profissional':999,'completo':3999}}
for n,g in(('grupo-a',a),('grupo-b',b)):
    print('\n##',n,'(proposta v5)' if n=='grupo-a' else '(proposta v6)')
    for t,s in(('todos',g),('região',g[:20]),('fora',g[20:])): print(t,len(s),'teste',sum(x['starts_trial'] for x in s),'compra',sum(x['buys'] for x in s))
    k=[x for x in g if x['buys']]
    print('planos',Counter(x['plan'] for x in k),Counter(x['billing'] for x in k),'não:',Counter(x['reason_code'] for x in g if not x['buys']),'contato',Counter(x['contact_first'] for x in g))
    r=sum(AN[n][x['plan']]/12 if x['billing']=='anual' else P[n][x['plan']] for x in k); print('receita/mês',round(r,2),'média',round(r/max(1,len(k)),2))
    for f in('segment','behaviour'): print({v:(sum(x['buys'] for x in g if x[f]==v),sum(x['starts_trial'] for x in g if x[f]==v),sum(x[f]==v for x in g)) for v in dict.fromkeys(x[f] for x in g)})
    print('compra sem teste:',[x['id'] for x in k if not x['starts_trial']])
print('\nmudaram:',[(x['id'],x['behaviour'],x['buys'],y['buys']) for x,y in zip(a,b) if x['buys']!=y['buys']])
