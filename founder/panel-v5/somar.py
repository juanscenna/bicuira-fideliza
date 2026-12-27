import json, glob, pathlib, statistics as st
from collections import Counter
R=pathlib.Path(__file__).resolve().parent
def carrega(d):
    ps={p['id']:p for p in json.load(open(R/d/'personas.json'))}
    return [{**ps[pathlib.Path(f).stem], 'p_obj':ps[pathlib.Path(f).stem]['objection'], **json.load(open(f))} for f in sorted(glob.glob(str(R/d/'answers/*.json')))]
c=carrega('controle-v4'); s=carrega('site-3-planos')
G={'controle v4':c,'site, região':s[:20],'site, fora':s[20:]}
M={'basico':49.9,'profissional':99.9,'completo':179.9}; A={'basico':499/12,'profissional':999/12,'completo':1799/12}
for n,g in G.items():
    b=[x for x in g if x['buys']]
    print('\n##',n,len(g),'teste',sum(x['starts_trial'] for x in g),'compra',len(b),'plano',Counter(x['plan'] for x in b),Counter(x['billing'] for x in b))
    print('contato',Counter(x['contact_first'] for x in g),'não:',Counter(x['reason_code'] for x in g if not x['buys']))
    print('buys sem teste',[x['id'] for x in b if not x['starts_trial']])
    print('segmento',{k:(sum(x['buys'] for x in g if x['segment']==k),sum(x['starts_trial'] for x in g if x['segment']==k),sum(x['segment']==k for x in g)) for k in {x['segment'] for x in g}})
    print('comport',{k:(sum(x['buys'] for x in g if x['behaviour']==k),sum(x['behaviour']==k for x in g)) for k in {x['behaviour'] for x in g}})
    print('preços medianos',[st.median(x[k] for x in g) for k in('price_too_cheap','price_cheap','price_expensive','price_too_expensive')])
    if n!='controle v4' and b: print('receita/mês',round(sum((A if x['billing']=='anual' else M)[x['plan']] for x in b),2))
