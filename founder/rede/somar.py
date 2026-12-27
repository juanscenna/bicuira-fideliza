import json,pathlib,statistics as st
from collections import Counter
R=pathlib.Path(__file__).resolve().parent
L=lambda d:[{**p,**{k:v for k,v in json.load(open(R/d/'answers'/f"{p['id']}.json")).items()}} for p in json.load(open(R/d/'personas.json'))]
c=L('casas');v=json.loads('{}')
v5=[json.load(open(R.parent/'panel-v6/grupo-a/answers'/f"P{i:03d}.json")) for i in range(1,41)]
for n,a,b in(('todos',0,40),('região',0,20),('turísticas',20,40)):
    print(n,'teste',sum(x['starts_trial'] for x in c[a:b]),'compra',sum(x['buys'] for x in c[a:b]),'| cartão (v5): teste',sum(x['starts_trial'] for x in v5[a:b]),'compra',sum(x['buys'] for x in v5[a:b]))
print('compra sem teste',[x['id'] for x in c if x['buys'] and not x['starts_trial']])
print('perfil',{k:(sum(x['buys'] for x in c if x['behaviour']==k),sum(x['starts_trial'] for x in c if x['behaviour']==k),sum(x['behaviour']==k for x in c)) for k in dict.fromkeys(x['behaviour'] for x in c)})
print('tipo',{k:(sum(x['buys'] for x in c if x['segment']==k),sum(x['segment']==k for x in c)) for k in dict.fromkeys(x['segment'] for x in c)})
print('não',Counter(x['reason_code'] for x in c if not x['buys']),'contato',Counter(x['contact_first'] for x in c))
print('preço caro mediana',st.median(x['price_expensive'] for x in c),'não compraria',st.median(x['price_too_expensive'] for x in c))
h=L('pousadas'); print('pousadas entram',sum(x['joins'] for x in h),'ainda indicam',sum(x['really_refers'] for x in h),'de',len(h),'| hóspedes que recebem (quem entra): média',round(st.mean([x['share_of_guests'] for x in h if x['joins']] or [0])))
print({k:(sum(x['joins'] for x in h if x['behaviour']==k),sum(x['really_refers'] for x in h if x['behaviour']==k)) for k in dict.fromkeys(x['behaviour'] for x in h)})
