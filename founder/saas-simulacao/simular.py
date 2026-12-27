"""Simulação do Fideliza como SaaS: 24 meses, 20.000 rodadas por cenário. Uso: python3 simular.py
Cada taxa é sorteada (mínimo, mais provável, máximo) e fica fixa durante a rodada."""
import random
N=20000; MESES=24; T=random.triangular
F=dict(conta=(15,80,35),   # R$ de anúncio por conta criada
       paga=(.04,.20,.10), # conta criada -> paga depois do mês grátis (mediana de mercado 8%; SDR ajuda)
       sai=(.03,.12,.06),  # cancelam por mês
       ticket=(50,100,65), # R$ médio por cliente/mês
       frio=(.003,.025,.01)) # contato da base -> conta criada
def pois(l):
    return max(0,round(random.gauss(l,l**.5))) if l>30 else sum(1 for _ in range(200) if random.random()<l/200)
def roda(ads,contatos,com,fix={}):
    p={k:fix.get(k,T(*v)) for k,v in F.items()}
    c=0;cx=0;cx_min=0;antes=0;vend=0;r={}
    for m in range(1,MESES+1):
        novos=pois(antes*p['paga']); c=sum(random.random()>p['sai'] for _ in range(c))+novos; vend+=novos
        antes=ads/p['conta']+contatos*p['frio']
        op=c*p['ticket']*.87-293-2*c           # 13% imposto+taxa de cobrança; R$2 por cliente de sistema
        cx+=op-ads-novos*com; cx_min=min(cx_min,cx)
        if m in(12,24): r[m]=(c,c*p['ticket'],cx,op-ads-novos*com)
    return r,cx_min,vend,p
q=lambda v,x:sorted(v)[int(x*(len(v)-1))]
def mostra(nome,ads,cont,com,sdrs,fix={}):
    random.seed(7); R=[roda(ads,cont,com,fix) for _ in range(N)]
    print(f'\n## {nome}')
    for m in(12,24):
        for i,l in((0,'clientes'),(1,'receita/mês'),(2,'caixa acumulado'),(3,'sobra no mês')):
            v=[r[0][m][i] for r in R]; print(f'mês {m:2} {l:16} ruim {q(v,.1):9.0f} | meio {q(v,.5):9.0f} | bom {q(v,.9):9.0f}')
    print('novos/mês (meio)',round(q([r[2]/(MESES-1) for r in R],.5),1),'| comissão por SDR/mês',round(q([r[2]*com/(MESES-1)/max(1,sdrs) for r in R],.5)))
    print('caixa mais fundo (meio)',round(q([r[1] for r in R],.5)),'(ruim)',round(q([r[1] for r in R],.1)))
    P=lambda f:f"{100*sum(f(r) for r in R)/N:.0f}%"
    print('chance no mês 24: sobra>=10k',P(lambda r:r[0][24][3]>=10000),'| receita>=10k',P(lambda r:r[0][24][1]>=10000),'| caixa no azul',P(lambda r:r[0][24][2]>=0))
mostra('A: R$1.000 anúncio + 1 SDR só nas contas criadas',1000,0,150,1)
mostra('B: A + 2 SDRs chamando 1.300 leads da base por mês',1000,1300,150,2)
mostra('C: R$5.000 anúncio + 2 SDRs + base',5000,1300,150,2)
print('\n# O que mais muda o B')
for n,f in(('cancela 3%',{'sai':.03}),('cancela 12%',{'sai':.12}),('paga 5%',{'paga':.05}),('paga 20%',{'paga':.20}),('ticket 50',{'ticket':50}),('ticket 100',{'ticket':100}),('ticket 300 (pacote)',{'ticket':300})): mostra('B com '+n,1000,1300,150,2,f)
