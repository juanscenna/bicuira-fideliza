"""Monta os briefs do painel da rede. Uso: python3 founder/rede/montar.py"""
import json,random,pathlib,re
R=pathlib.Path(__file__).resolve().parent; F=R.parent; random.seed(271226)
BR=re.search(r'BR = """(.*?)"""',(F/'panel-v5/montar.py').read_text(),re.S).group(1)
TUR=["Paraty (RJ)","Gramado (RS)","Porto Seguro (BA)","Búzios (RJ)","Ubatuba (SP)","Bombinhas (SC)","Tiradentes (MG)","Pirenópolis (GO)","Jericoacoara (CE)","Bonito (MS)"]
casas=json.load(open(F/'panel-v6/personas.json'))
for i,p in enumerate(casas[20:]): p['local']=TUR[i%10]   # os 20 de fora passam para cidades turísticas
OBJ=["Meu hóspede já me pergunta onde comer e eu indico de graça","O restaurante vai mesmo me pagar no fim do mês?","A recepção vai esquecer de entregar o cartão","Parece que estou empurrando coisa para o hóspede","Quanto isso dá no fim do mês? Deve ser pouco","Já tenho acordo de boca com um restaurante amigo"]
PER=[("Dono que recebe o hóspede","Faz o check-in e dá as dicas da cidade pessoalmente."),("Com recepcionista","Quem fala com o hóspede é a equipe, e o dono aparece pouco."),("Check-in sem contato","Manda tudo por WhatsApp e quase não vê o hóspede."),("Preocupado com avaliação","Só indica lugar em que confia, porque o hóspede reclama com ele."),("Sempre atrás de renda extra","Topa parceria se der pouco trabalho.")]
nom="Heloísa Rui Mônica Nelson Pietra Álvaro Janaína Osmar Lívia Tadeu Noemi César Raquel Valter Ingrid Douglas Marlene Igor Sônia Breno".split()
pous=[]
for i in range(20):
    b=PER[i%5]; pous.append(dict(id=f"H{i+1:03d}",name=nom[i],age=random.randint(28,62),segment="Pousada",income=random.randrange(8000,30001,1000),behaviour=b[0],behaviour_how=b[1],objection=random.choice(OBJ),habit=f"{random.choice([5,7,9,12,16])} quartos; cheia na temporada, vazia fora dela",local=(["Garopaba (SC)","Praia do Rosa (SC)","Imbituba (SC)"][i%3] if i<10 else TUR[i-10])))
B2=BR.split('Grave {out}')[0]+"""Grave {out} contendo SÓ este JSON:
{{
  "id": "{id}",
  "joins": true/false (entraria na rede?),
  "really_refers": true/false (dois meses depois, ainda entregaria ou mandaria o cartão para a maioria dos hóspedes?),
  "share_of_guests": número de 0 a 100 (de cada 100 hóspedes, quantos receberiam de fato o cartão),
  "reason": "por quê, em uma ou duas frases, na sua voz",
  "objection": "a dúvida que mais pesa",
  "would_change_my_mind": "a única coisa que mudaria a resposta, ou vazio"
}}
"""
for pasta,ps,tpl,pit in(('casas',casas,BR,'pitch-casas.md'),('pousadas',pous,B2,'pitch-pousadas.md')):
    d=R/pasta;(d/'briefs').mkdir(parents=True,exist_ok=True);(d/'answers').mkdir(exist_ok=True)
    json.dump(ps,open(d/'personas.json','w'),ensure_ascii=False,indent=1)
    for p in ps:(d/'briefs'/f"{p['id']}.md").write_text(tpl.format(**{**p,'income':f"{p['income']:,}".replace(',','.')},pitch=(R/pit).read_text().strip(),planos='null (só há uma oferta)',out=d/'answers'/f"{p['id']}.json"))
