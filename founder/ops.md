# Operação (como roda no dia 1)

> Baseado no que está nos documentos do projeto (`docs/ONBOARDING-ESTABELECIMENTO.md`, README). Custos de fornecedor reais não foram informados; os do CFO são estimativas.

## Quem faz o quê
Hoje tudo passa por **uma pessoa (Juan)**: vender, configurar o estabelecimento no `/admin`, imprimir o QR, criar login do dono, dar treino e atender suporte. Essa é a maior fragilidade operacional (o painel simulado e o conselho apontaram).

## Rotina de implantação (já descrita no projeto)
1. Ficha do estabelecimento (`docs/NOVO-RESTAURANTE.md`): nome, logo, cores, modelo (selos ou pontos), prêmios, gasto mínimo. Slug confirmado antes de imprimir (não muda depois de impresso).
2. Criar o estabelecimento no `/admin`, criar login do dono (entregar pessoalmente), baixar QR A5.
3. Treinar quem fica no caixa (5 minutos) e fazer um teste com um cliente real.
4. Acompanhar a primeira semana.

## Ferramentas
Next.js + Supabase + Vercel; Apple Wallet e Google Wallet **em configuração**; WhatsApp para suporte.

## Licenças e checagens (a conferir; não são aconselhamento jurídico)
- **LGPD:** já há consentimento versionado e exclusão de dados. Conferir se o aviso de privacidade e o contrato com o dono dizem quem é o responsável pelos dados (o dono do estabelecimento) e que a Bicuíra é operadora.
- **Contrato curto** com o dono: preço, cancelamento sem multa, exportação de dados, o que acontece se a Bicuíra encerrar.
- **Impostos e emissão de nota** da cobrança mensal: ver com contador.

## Registro de riscos
| risco | o que fazer |
|---|---|
| Dono ou funcionário para de registrar visitas | Treino, lembrete no painel, olhar a taxa de registro na 1ª semana; cobrança fixa reduz o incentivo de não registrar |
| Juan é o único ponto de falha | Documentar a implantação (já há docs); definir quem atende se o Juan estiver ocupado na alta temporada |
| Perda de dados / queda do serviço | Backup do banco; plano de exportação para o dono; página de status simples |
| Wallet ainda sem credencial | Vender só o cartão web até estar funcionando |
| Prometer cashback/validade que não existem | Tirar do material comercial até existir |
| Imprimir QR com endereço errado | Conferir o slug antes de imprimir (regra já existente) |
| Suporte na alta temporada | Definir horário de atendimento; página de ajuda para o dono |
