"""Monta os briefs do painel v5. Uso: python3 founder/panel-v5/montar.py"""
import json, random, pathlib
R = pathlib.Path(__file__).resolve().parent; F = R.parent
random.seed(301762)
base = json.load(open(F/'panel-v4/personas.json')); cfg = json.load(open(F/'panel-v4/panel.json'))
NEUTRA = "Mais uma mensalidade todo mês: será que isso se paga?"
def fix(p, local):
    p = dict(p)
    if p['objection'].startswith('R$ 299,90'): p['objection'] = NEUTRA
    p['local'] = local; return p
reg = [fix(p, "Garopaba, Praia do Rosa ou Imbituba (SC)") for p in base]
# fora da região: mesmo perfil de cada um dos 20 (segmento, comportamento, renda, objeção), outra cidade e sem conhecer a Bicuíra
cid = ["Uberlândia (MG)","Recife (PE)","Curitiba (PR)","Goiânia (GO)","Campinas (SP)","Fortaleza (CE)","Pelotas (RS)","Belém (PA)","Ribeirão Preto (SP)","Vitória (ES)","Natal (RN)","Londrina (PR)","Gramado (RS)","Salvador (BA)","São Paulo (SP)","Juiz de Fora (MG)","Paraty (RJ)","Cuiabá (MT)","Porto Seguro (BA)","Niterói (RJ)"]
nom = ["Carlos","Patrícia","Marcelo","Luciana","Roberto","Sandra","Eduardo","Fernanda","Antônio","Juliana","Paulo","Cristina","Gustavo","Renata","Diego","Simone","Fábio","Camila","Rogério","Tatiane"]
JUAN = "você já viu o Juan, da Bicuíra, fazer o site de outra casa da região"
fora = []
for i,p in enumerate(reg):
    q = dict(p, id=f"P{i+21:03d}", name=nom[i], age=max(28,min(62,p['age']+random.randint(-6,6))), local=cid[i])
    q['habit'] = "você nunca ouviu falar da Bicuíra; chegou ao site por um vídeo no Instagram" if p['habit']==JUAN else p['habit']+"; nunca ouviu falar da Bicuíra e chegou ao site por um vídeo no Instagram"
    fora.append(q)
BR = """Você é um comprador simulado num painel. O dono do produto quer saber, antes de gastar, se gente como você compraria. A resposta só serve se for honesta: a maioria das pessoas não compra a maioria das coisas, e um sim educado é pior que um não claro.

=== QUEM VOCÊ É ===
{name}, {age}. {segment} em {local}. Você tira cerca de R$ {income} por mês do negócio e decide o que contratar.
Como você compra: {behaviour}. {behaviour_how}
Seu dia: {habit}.
A primeira coisa que vem à cabeça com uma oferta dessas: "{objection}"

=== O QUE ESTÁ SENDO OFERECIDO (você vê pela primeira vez) ===
{pitch}
=== FIM ===

Decida como {name} decidiria, com o dinheiro, os hábitos e as dúvidas dessa pessoa, numa semana normal. Não seja simpático. Não invente fatos sobre a empresa.

Grave {out} contendo SÓ este JSON:
{{
  "id": "{id}",
  "starts_trial": true/false (começaria o mês grátis?),
  "buys": true/false (seguiria pagando depois do mês grátis?),
  "plan": {planos},
  "billing": "mensal" / "anual" / null,
  "contact_first": "nenhum" / "whatsapp" / "ligacao" (falaria com alguém antes de decidir?),
  "reason_code": price / habit / need / trust / quality / convenience / timing / values / other,
  "reason": "por quê, em uma ou duas frases, na sua voz",
  "objection": "a dúvida que mais pesa",
  "would_change_my_mind": "a única coisa que mudaria a resposta, ou vazio",
  "price_too_cheap": número, "price_cheap": número, "price_expensive": número, "price_too_expensive": número (R$ por mês, em ordem crescente: barato demais para ser bom / pechincha / começa a ficar caro / não compraria)
}}
"""
def grava(pasta, ps, pitch, planos):
    d = R/pasta; (d/'briefs').mkdir(parents=True, exist_ok=True); (d/'answers').mkdir(exist_ok=True)
    json.dump(ps, open(d/'personas.json','w'), ensure_ascii=False, indent=1)
    for p in ps:
        s = BR.format(**{**p,'income':f"{p['income']:,}".replace(',','.')}, pitch=pitch, planos=planos, out=d/'answers'/f"{p['id']}.json")
        (d/'briefs'/f"{p['id']}.md").write_text(s)
grava('controle-v4', reg, cfg['pitch'], 'null (só há uma oferta)')
grava('site-3-planos', reg+fora, (F/'pitch-v5.md').read_text().strip(), '"basico" / "profissional" / "completo" / null se não compraria')
