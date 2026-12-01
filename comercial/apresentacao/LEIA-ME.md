# Apresentação comercial — Bicuíra Fideliza

**Fonte atual:** `apresentacao-tela.html` (slides 16:10, 320 × 200 mm). Dela saem os dois arquivos para enviar:
- `Bicuira-Fideliza-Apresentacao.pdf`: o PDF, uma página por slide.
- `Bicuira-Fideliza-Apresentacao-Tela.html`: um arquivo só (imagens e fontes embutidas), abre offline em qualquer navegador.

`apresentacao.html` (A4) é a versão antiga, de antes do case da Sonhos do Rosa. Não está mais em uso.

## Conteúdo
- Três modelos de fidelidade: **selos, pontos e cashback**, um modelo por estabelecimento (slides 6 a 10).
- Os cartões de pontos e cashback são **ilustrações** (desenhadas em HTML), marcadas como tal. Quando as telas reais existirem, troque pelos prints.
- Exemplos (R$ 1 = 1 ponto, 100/250/500/1000 pontos; cashback de 5% válido por 60 dias) são ilustrativos: cada estabelecimento define os seus.
- Preço do piloto: implantação R$ 299,90 + R$ 39,90/mês + R$ 1 por selo. Para pontos ou cashback, o valor por visita de retorno é combinado na conversa (não aparece na apresentação).
- Prints e fotos do case: Pousada Sonhos do Rosa (`img/sonhos/`). As telas são reais, geradas no sistema com hóspedes fictícios de demonstração.
- Contato: Juan Scenna · +55 48 9613-1754.

## Regerar depois de editar
- Versão de tela: `node gerar-tela.mjs`
- PDF: abrir `apresentacao-tela.html` no Chrome → Imprimir → Salvar como PDF (sem margens, com gráficos de fundo). O tamanho da página já vem do arquivo (320 × 200 mm).

## Versão para cafés e padarias
- Fonte: `apresentacao-cafe.html` (cópia adaptada da `apresentacao-tela.html`) · PDF: `Bicuira-Fideliza-Cafes-e-Padarias.pdf`.
- Exemplos de café, padaria e confeitaria são ilustrativos. O case real continua sendo a Pousada Sonhos do Rosa (não há café cliente ainda).
- Regerar o PDF: abrir o HTML no Chrome → Imprimir → Salvar como PDF (sem margens, com gráficos de fundo).
