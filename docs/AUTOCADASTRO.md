# Autocadastro e "esqueci a senha"

> **Situação (30/12/2026):** construído e testado só no ambiente local, com e-mail de mentira. Não publicado. Antes do código, rodar no banco `20261230002400`, `20261230002500`, `20261230002600` e `20261230002700`, nesta ordem.

## Caminho do dono
1. `/comecar`: e-mail → código de 6 números (vale 1 hora) → senha.
2. `/comecar/casa`: nome, endereço da página, contato e aceite dos termos.
3. `/painel/cartao`: monta e publica. Aí aparecem a folha com QR Code e a página dos clientes.

- Quem para no meio continua de onde estava ao entrar de novo.
- "Esqueci a senha" (`/entrar/esqueci`) usa o mesmo código e desconecta os outros aparelhos.
- A tela não revela se um e-mail já tem conta: quem já tem recebe um e-mail explicando.
- Limites: 4 códigos por e-mail e 12 por conexão a cada 10 minutos; 8 tentativas de código.

## Onde fica
`src/app/comecar/acoes.ts` (tudo que decide), `src/components/conta/`, `src/lib/email.ts`, função `criar_casa` no banco, termos em `src/app/termos/page.tsx`.

## Para ligar (Vercel → Environment Variables, depois Redeploy)

| Nome | O que é |
|---|---|
| `RESEND_API_KEY` | chave da conta na Resend (resend.com). Nunca no código nem em mensagens |
| `EMAIL_REMETENTE` | ex.: `Bicuíra Fideliza <conta@bicuirafideliza.com.br>` |
| `EMAIL_RESPOSTA` | para onde vão as respostas dos clientes (o remetente só envia, não é uma caixa de entrada). Vazio: a resposta se perde |
| `CADASTRO_ABERTO` | `true` abre o autocadastro; vazio deixa fechado |

O domínio está na Resend (região São Paulo) e os quatro registros (`resend._domainkey`, `rsend`, `send` e `_dmarc`) foram postos no registro.br em 30/12/2026. Não apagar. Com só as duas primeiras, "Esqueci a senha" já funciona e o cadastro continua fechado. Sem nenhuma, tudo segue como hoje (WhatsApp).

## Antes de abrir o cadastro
- [ ] Juan revisar os termos de uso, de preferência com um advogado (são um rascunho nosso).
- [ ] Colocar nos termos a razão social, o CNPJ e o endereço da Bicuíra: a definir.
- [ ] Limites dos planos e fim do teste funcionando (`docs/PLANOS-SAAS.md`, seção 5).
- [x] Botão "Criar conta" e preços nas páginas de vendas: aparecem sozinhos com `CADASTRO_ABERTO=true` e um **Redeploy**.
- [ ] Cobrança ligada antes (`docs/COBRANCA.md`): o site anuncia Pix e cartão.
- [x] E-mail de verdade no Gmail: cadastro completo feito em 30/12/2026, chegou na caixa de entrada.
- [ ] Conferir no Outlook ou Hotmail.
