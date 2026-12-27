"""Monta os briefs do painel v6. Uso: python3 founder/panel-v6/montar.py"""
import json, random, pathlib, re
R=pathlib.Path(__file__).resolve().parent; F=R.parent
random.seed(270612)
src=(F/'panel-v5/montar.py').read_text()
BR=re.search(r'BR = """(.*?)"""',src,re.S).group(1).replace('{{','{{').replace('}}','}}')
cfg=json.load(open(F/'customer.json'))
OBJ=[o for o in cfg['objections'] if not o.startswith('R$ 299,90')]+["Mais uma mensalidade todo mês: será que isso se paga?"]
HAB=[h for h in cfg['habits'] if 'Juan' not in h]
# cotas por grupo de 20, seguindo as proporções de customer.json
SEG=['Restaurante ou bar']*11+['Café ou padaria']*9
REND={'Restaurante ou bar':(8000,25000),'Café ou padaria':(5000,15000)}
Q=[4,4,3,3,2,2,2]; COMP=[b for b,n in zip(cfg['behaviours'],Q) for _ in range(n)]
REG=["Garopaba (SC)","Praia do Rosa (SC)","Imbituba (SC)"]
CID=["Uberlândia (MG)","Recife (PE)","Curitiba (PR)","Goiânia (GO)","Campinas (SP)","Fortaleza (CE)","Pelotas (RS)","Belém (PA)","Ribeirão Preto (SP)","Vitória (ES)","Natal (RN)","Londrina (PR)","Gramado (RS)","Salvador (BA)","São Paulo (SP)","Juiz de Fora (MG)","Paraty (RJ)","Cuiabá (MT)","Porto Seguro (BA)","Niterói (RJ)"]
NOM="Carlos Patrícia Marcelo Luciana Roberto Sandra Eduardo Fernanda Antônio Juliana Paulo Cristina Gustavo Renata Diego Simone Fábio Camila Rogério Tatiane Márcio Adriana Leandro Vanessa Jorge Débora Vinícius Marta Sérgio Bruna Hélio Aline Otávio Regina Caio Lúcia Murilo Elaine Ivan Beatriz".split()
ps=[]
for g in (0,1):
    seg=SEG[:]; comp=COMP[:]; obj=(OBJ*3)[:20]; random.shuffle(seg); random.shuffle(comp); random.shuffle(obj)
    for i in range(20):
        lo,hi=REND[seg[i]]; h=random.choice(HAB)
        h+= ("; você já viu o Juan, da Bicuíra, fazer o site de outra casa da região" if i%3==0 else "") if g==0 else "; nunca ouviu falar da Bicuíra e chegou ao site por um vídeo no Instagram"
        ps.append(dict(id=f"P{g*20+i+1:03d}",name=NOM[g*20+i],age=random.randint(28,62),segment=seg[i],income=random.randrange(lo,hi+1,1000),behaviour=comp[i]['name'],behaviour_how=comp[i]['how'],objection=obj[i],habit=h,local=REG[i%3] if g==0 else CID[i]))
json.dump(ps,open(R/'personas.json','w'),ensure_ascii=False,indent=1)
PL='"basico" / "profissional" / "completo" / null se não compraria'
for pasta,pitch in (('grupo-a','pitch-v5.md'),('grupo-b','pitch-v6.md')):
    d=R/pasta; (d/'briefs').mkdir(parents=True,exist_ok=True); (d/'answers').mkdir(exist_ok=True)
    for p in ps:
        (d/'briefs'/f"{p['id']}.md").write_text(BR.format(**{**p,'income':f"{p['income']:,}".replace(',','.')},pitch=(F/pitch).read_text().strip(),planos=PL,out=d/'answers'/f"{p['id']}.json"))
