# Decisões tomadas durante o piloto

Decisões que não estavam no documento original (`prompt-bicuira-fideliza.md`). Em cada caso foi escolhida a opção mais simples.

## Etapa 1: base

1. **Tarefas agendadas pelo `pg_cron` do Supabase**, que chama rotas da Vercel a cada 5 minutos, em vez do Vercel Cron. No plano gratuito da Vercel o cron roda uma vez por dia, o que não serve para mensagens agendadas com hora marcada. (Será implementado na etapa 7.)
2. **O dono só lê as tabelas.** Toda alteração feita pelo dono (visita, carimbo, resgate, troca de plano) passa por funções do banco que conferem o estabelecimento do login e fazem tudo numa transação só. Assim:
   - dois cliques seguidos no caixa não dão carimbo em dobro;
   - o histórico de carimbos não pode ser alterado por fora;
   - o total nunca fica negativo nem passa do máximo.

   Os testes provam que o dono não consegue inserir, editar nem apagar nada diretamente.
3. **Registros imutáveis de verdade.** `eventos_carimbo` e `auditoria` têm um gatilho que bloqueia alteração e exclusão até para o sistema. Correções viram um novo evento (por exemplo, "desfazer").
4. **Dinheiro em centavos inteiros** (`1500` = R$ 15,00). Datas guardadas em UTC e exibidas em America/Sao_Paulo.
5. **Nomes de tabelas e colunas em português**, para facilitar a leitura no painel do Supabase.
6. **"Desfazer" em vez de "tem certeza?"** para +1/−1 carimbo e registro de visita (etapa 4). Pedem confirmação só: resgatar, trocar plano e excluir dados de cliente.
7. **Cache Components do Next.js 16 desligado.** O sistema é quase todo dinâmico (login, tempo real), e esse recurso exigiria marcações extras em cada tela, sem ganho no piloto.
8. **Sem autocadastro de logins.** O cadastro público de usuários fica desligado no Supabase; só a Bicuíra cria logins (pelo `/admin` ou pelo script `scripts/criar-super-admin.mjs`). **Em produção, isso precisa ser desligado no painel do Supabase** (passo a passo no README).
9. **IP gravado só com hash** (auditoria e limite do formulário), usando o segredo `SEGREDO_HASH`. Dá para comparar acessos sem guardar o endereço real.
10. **Estabelecimento desativado:** o dono ainda consegue entrar, mas o painel mostra "Estabelecimento desativado. Fale com a Bicuíra" no lugar das telas.
11. **Slugs reservados:** `painel`, `admin`, `entrar`, `api` e outros caminhos do sistema não podem ser usados como endereço de estabelecimento.
12. **Telefone guardado no formato internacional** (`+5548999990001`), só celular (9 dígitos depois do DDD).
13. **Chaves novas do Supabase:** o sistema usa a chave pública (`sb_publishable_…`) e a secreta (`sb_secret_…`), que substituem as antigas `anon` e `service_role`.

## Etapa 2: admin

14. **Logo:** PNG, JPG ou WebP, até 2 MB, guardada no Storage do Supabase (pasta pública `logos`). O envio passa pelo servidor.
15. **Mudar o endereço (slug)** de um estabelecimento é permitido, mas o formulário avisa que os QR Codes já impressos deixam de funcionar.
16. **Cores com contraste baixo** são aceitas (a identidade do cliente manda), mas o admin vê um aviso. A cor do texto sobre a cor do estabelecimento é escolhida automaticamente (branco ou quase-preto).
17. **QR Code para impressão:** folha A5 em PDF (nome, chamada, QR grande e endereço) e PNG de 1200 px.
18. **Exclusão de dados (LGPD):** apaga nome e telefone, troca o link secreto do cartão (o antigo para de funcionar) e remove o cartão do Wallet. As visitas ficam, sem identificar a pessoa, para não distorcer as métricas. Para confirmar, é preciso digitar APAGAR.
19. **Senha do dono:** a Bicuíra define a senha inicial e redefine quando preciso. Não há "esqueci minha senha" por e-mail no piloto.

## Etapa 3: cadastro e cartão web

20. **Limite do formulário público:** 30 cadastros a cada 10 minutos por IP e estabelecimento. É generoso porque muitos clientes usam o mesmo Wi-Fi do restaurante (mesmo IP); serve só para barrar robôs, junto com o campo-isca.
21. **Telefone já cadastrado:** devolve o mesmo cartão, sem alterar nome nem plano. A tela diz apenas "este telefone já tinha um cartão".
22. **Link do cartão:** token aleatório de 48 caracteres. A página não é indexada por buscadores e não envia o endereço para outros sites (`no-referrer`).
23. **Tempo real:** o nome do canal é um hash do token. Pelo canal passa só o aviso "atualizou"; o cartão então busca os dados. Se o tempo real falhar, o cartão também consulta sozinho a cada 30 s e ao voltar para a tela.
24. **Texto do consentimento versionado** (`src/lib/dominio/consentimento.ts`). Cada aceite guarda a versão.

## Etapa 4: painel do dono

25. **"Perto da recompensa"** = faltam 1 ou 2 carimbos.
26. **Desfazer** vale por 10 minutos e só se não houve resgate depois. A visita desfeita fica no histórico, riscada, e não conta nas métricas.
27. **Código digitado:** aceita minúsculas e corrige O→0 e I/L→1 nos números. Com 5 caracteres válidos, a ficha abre sozinha.
28. **Cursor automático:** no computador, o campo do código já começa selecionado. No celular não (o teclado esconderia o botão do QR). Depois de escanear, o cursor vai direto para o valor.
29. **Lista de clientes:** mostra até 200 por vez (busca e filtros resolvem o resto).

## Etapa 5: métricas

30. **Visita de retorno** = qualquer visita do cliente que não seja a primeira dele (mesmo que a primeira tenha sido antes do período escolhido).
31. **Clientes que retornaram** = clientes com pelo menos 1 visita de retorno no período. **Taxa de retorno** = esses clientes ÷ clientes com alguma visita no período.
32. **Ticket médio** = gasto em visitas de retorno ÷ número de visitas de retorno.
33. **Períodos** contam para trás a partir de agora (ex.: últimos 7 × 24 h).
34. **Separação por plano** usa o plano atual de cada cliente.
35. **Clientes inativos** é sempre a situação de agora (não depende do período). Clientes com dados apagados (LGPD) não entram.
36. Visitas desfeitas não contam; visitas corrigidas contam com o valor corrigido.

## Etapa 6: Wallet

37. **Um Pass Type ID (Apple) e um emissor (Google) da Bicuíra** para todos os estabelecimentos. Cada cartão mostra nome, logo e cor do estabelecimento.
38. **Credenciais em base64 nas variáveis de ambiente** (certificados PEM e o JSON da conta de serviço), já que a Vercel não guarda arquivos.
39. **Imagens do pass** (ícone e logo) geradas na hora a partir da logo do estabelecimento ou da inicial do nome.
40. **Notificação na tela de bloqueio (Apple):** os campos de carimbos, situação da recompensa e mensagem têm `changeMessage`. Quando mudam, o iPhone pode avisar o cliente.
41. **Atualização do Wallet depois da resposta** (`after()` do Next.js): o caixa não espera a Apple ou o Google responder.
42. **Google:** a classe do estabelecimento é criada (ou atualizada) quando o primeiro cliente toca em "Adicionar ao Google Wallet". O objeto do cliente só é atualizado depois que ele salvou o cartão.
43. **Mudou nome, logo, cor ou regras no admin:** todos os cartões do estabelecimento são atualizados.
44. **Log do iPhone** (`/v1/log`) vai para o log do servidor (Vercel), sem tabela própria.
45. **Fontes consultadas:** documentação oficial da Apple (web service de atualização de passes) e a especificação oficial da Google Wallet API (discovery document). As páginas de guia do Google não puderam ser abertas deste ambiente; o limite de 3 notificações por cartão a cada 24 h foi confirmado pela página "Trigger push notifications" do Google (resultado de busca) e precisa ser revisado ao ativar o Google Wallet.

## Etapa 7: notificações

46. **Mensagem no cartão = notificação.** O texto vai para o campo de mensagem do cartão: topo do cartão web, verso do Apple Wallet (com `changeMessage`, que pode aparecer na tela de bloqueio) e mensagem do Google Wallet. O status no painel é sempre "enviado", nunca "entregue".
47. **Limite de 150 caracteres** por mensagem, seguro para as duas plataformas, com contador na tela.
48. **Limite das personalizadas:** até o máximo semanal do estabelecimento (padrão 2 em 7 dias, configurável no admin) **e** nenhum envio se o cliente já recebeu 3 mensagens (de qualquer tipo) nas últimas 24 h, por causa do limite do Google. Quem passaria do limite é pulado e aparece no resumo antes de confirmar.
49. **Automáticas não são puladas:** sempre entram no cartão; acima de 3 em 24 h, entram no Google sem notificar.
50. **"Falta pouco" e "Recompensa disponível"** saem uma vez por ciclo do cartão (não repetem se o dono tirar e devolver um carimbo).
51. **"Sentimos sua falta" e "Recompensa esquecida"** rodam na tarefa agendada, só entre 10h e 20h (horário de São Paulo), uma vez por período de inatividade / por recompensa.
52. **Tarefa agendada:** a rota `/api/cron/notificacoes` (protegida por `CRON_SECRET`) roda a cada 5 minutos pelo `pg_cron` + `pg_net` do Supabase (configuração no README). O `vercel.json` também agenda uma execução diária às 11h de São Paulo, como reserva.
53. **Agendamento** aceita até 60 dias à frente. O público é recalculado na hora do envio (quem se cadastrar até lá também recebe).
54. **Seleção manual** de clientes: busca por nome ou código, com caixas de seleção.

## Publicação

55. **Piloto só com cartão web:** a variável `WALLET_ATIVO` (padrão desligada) esconde os botões de Apple/Google Wallet e não tenta atualizar o Wallet. Para ligar no futuro: `WALLET_ATIVO=true` + credenciais na Vercel e novo deploy, sem mudar código.
56. **Publicação sem terminal:** `supabase/producao.sql` junta todas as migrations para colar no SQL Editor (testado num banco limpo, com os 106 testes passando). O login de administrador é criado pelo painel do Supabase e promovido com um `insert` em `perfis` (guia em `docs/PUBLICAR.md`).

## Design por estabelecimento

57. **A identidade visual sai do admin.** O admin guarda só nome, endereço, regras, contato e cobrança. Logo, cores e layout de cada restaurante ficam no código, em `src/temas/` (um tema por restaurante, ligado ao endereço em `src/temas/config.ts`).
58. **Tema "básico" em preto e branco** para todo estabelecimento que ainda não tem design próprio. O Wallet (quando ligado), o ícone e o manifest usam as cores e a logo do tema.

## Wallet e avisos

59. **Google Wallet com faixa de selos:** a imagem de destaque é gerada por cartão (`/api/wallet/selos/<slug>/<feitos>-<meta>.png`) com a logo do restaurante como selo. O objeto é atualizado com PUT (substitui tudo), levando junto o recado atual.
60. **Recado no topo dos detalhes do Google Wallet:** a notificação do Google tem texto fixo ("Nova mensagem"); por isso o último recado também vai como primeiro bloco de texto do cartão.
61. **Web push (notificação do próprio site):** o cliente toca em "Ativar avisos" no cartão. Título = nome do restaurante, ícone = logo, texto = a mensagem. Android funciona no navegador; iPhone só com o cartão salvo na tela inicial (iOS 16.4+). Sai junto com toda mensagem dos Avisos (manuais e automáticas), sem limite próprio além dos limites já existentes. Inscrições recusadas pelo navegador (404/410) são apagadas; o LGPD apaga as inscrições do cliente.
62. **Limite de 3 em 24 h só para a notificação do Google:** a mensagem personalizada não é mais pulada; ela entra no cartão e no aviso do site, e só deixa de pedir notificação ao Google. O limite semanal (admin) continua valendo.
63. **Remover visita (painel do dono):** a qualquer momento, com confirmação. A visita fica riscada no histórico e sai das métricas; se o carimbo dela ainda está no cartão atual, sai junto (evento compensatório). Se já houve resgate depois, o cartão não muda. O "desfazer" de 10 minutos continua para enganos imediatos.
64. **Clientes e métricas no admin:** por estabelecimento, todos os clientes com visitas, gasto, ticket médio, selos e resgates (desde o início), as métricas do programa por período e uma planilha CSV (ponto e vírgula, abre no Excel). Só o super admin vê. A lista inicial do admin mostra visitas e gasto de cada estabelecimento.
65. **Um QR só para criar ou abrir o cartão:** o aparelho guarda o link do cartão (localStorage); ao escanear o QR da mesa de novo, abre direto o cartão. "Já tenho cartão" abre pelo celular + primeiro nome do cadastro (sem acento nem maiúsculas; a mesma regra vale para o cadastro com telefone repetido). A resposta é igual quando o celular não existe e quando o nome não bate, e há limite por IP e de 5 tentativas por celular por hora (auditoria de dez/2026: só o celular abria o cartão de qualquer pessoa). Apagar os dados pelo cartão pede o celular completo do cadastro. "?novo=1" esquece o cartão guardado ("Não é o seu cartão? Criar outro"). No Android, logo após criar, abre sozinho o "Salvar no Google Wallet" (uma vez).

## LGPD: consentimento separado e cookies

66. **Duas caixas no cadastro (texto versão 2):** a obrigatória cobre só o programa (cartão, carimbos e avisos do próprio cartão). A de **novidades e promoções** é opcional, começa desmarcada e não impede o cadastro (LGPD art. 8º, § 4º). O aceite guarda a versão e se as novidades foram aceitas (`consentimentos.novidades`, `clientes.novidades_aceitas_em`).
67. **O que é promoção:** mensagens personalizadas do dono e "Sentimos sua falta" vão só para quem aceitou novidades. "Falta pouco", "Recompensa disponível" e "Recompensa esquecida" são avisos do próprio cartão e continuam para todos. A prévia do envio já conta só quem aceitou.
68. **Desligar no mesmo lugar:** o cartão tem "Novidades e promoções" para ligar e desligar a qualquer momento (art. 8º, § 5º), com registro na auditoria. Telefone já cadastrado que marca a caixa de novo passa a receber; desmarcar no cadastro não desliga (para isso há o botão no cartão).
69. **Quem já estava cadastrado** aceitou a versão 1, que incluía "me envie mensagens pelo cartão": continua recebendo e pode desligar no cartão. Os estabelecimentos passam para a versão 2 do texto.
70. **Cookies:** as páginas públicas não usam cookies de propaganda, análise ou rastreamento, nem scripts de terceiros. O navegador guarda só o endereço do cartão, o recado já fechado e a inscrição dos avisos (necessários ao funcionamento). Por isso não há banner de cookies; a política de privacidade explica. Se um dia entrar analytics ou pixel, ele precisa começar desligado, com botão de recusar do mesmo tamanho.
71. **"Seus dados" no cartão (LGPD art. 18):** o cliente baixa uma cópia (JSON com cadastro, visitas, consentimentos e preferências) e apaga os dados sozinho, com confirmação. Apagar usa a mesma rotina do admin (`src/lib/lgpd.ts`): nome e telefone somem, o link do cartão muda, Wallet e notificações saem, e o aparelho esquece o cartão guardado. Os dois casos ficam na auditoria.
72. **Contato de privacidade obrigatório** no cadastro do estabelecimento (LGPD art. 41: canal de contato; empresa pequena pode usar só um canal). Estabelecimentos antigos sem contato precisam preencher na próxima edição.
73. **Cadastro com uma caixa só (texto versão 3, para todos os estabelecimentos):** "Aceito os termos do cartão fidelidade de …" + link da política. O botão "Criar meu cartão" fica apagado até marcar. Promoções saem do cadastro: logo depois de criar, o cartão pergunta "Quer receber novidades e promoções?" (separado do aceite, LGPD art. 8º, § 4º). Publicar o código ANTES de rodar a migration `20261108001300_consentimento_v3.sql`.

## Wallet igual ao cartão web

74. **Faixa de selos do Google Wallet por tema (`faixa` em `src/temas/config.ts`, obrigatória):** fundo, barra do topo, número, pílula, contorno e espaço vazio copiados do cartão web de cada tema. Antes a imagem tinha as cores da Rosa Norte fixas, e o cartão da pousada (fundo creme) saía escuro e ilegível.
75. **`VERSAO_FAIXA` no endereço da imagem:** a faixa fica em cache por 1 ano; ao mudar o visual de um tema, a versão sobe e o Google busca a nova.
76. **Recompensa sempre visível no Google Wallet** ("Faltam 2 para 1 café da manhã"), como a pílula do cartão web.
77. **Botão do Wallet perto do cartão:** acima do cartão logo depois de criar ou recuperar, logo abaixo nas outras visitas; toda página de cartão de tema recebe `wallet` e um teste confere a posição.
78. **Textos do sistema no vocabulário do negócio:** a notificação de boas-vindas ("avisos da pousada"), o cartão básico, a página padrão e o Apple Wallet ("HÓSPEDE") seguem o tipo de negócio do admin.
79. **Android direto para o Google Wallet:** ao criar o cartão (ou recuperar um que ainda não foi para o Google), a página do cartão abre na hora o "Salvar no Google Wallet", sem espera, com o aviso "Abrindo o Google Wallet…". Uma vez por aparelho (marca no localStorage); ao voltar, o cliente vê o cartão web. Substitui a abertura com 1,5 s de espera, que só valia para cartão novo e por aba.
80. **Também ao recuperar pelo telefone:** quem passa pelo formulário com um telefone já cadastrado também vai direto ao Google Wallet (se o cartão já estiver lá, o Google só mostra o cartão salvo). Se o navegador não sair da página em 6 s, o aviso some e o botão fica à vista.
81. **O link do Google Wallet vem na resposta do formulário (Android):** abrir o Wallet a partir da página do cartão não funcionava no celular de verdade (o Chrome só abre o app do Wallet logo depois de um toque, e havia uma página e uma chamada ao Google no meio). Agora o toque em "Criar meu cartão" leva direto ao Google; o endereço é trocado pelo do cartão web antes de sair, então voltar mostra o cartão. Se o Google falhar, segue para a página do cartão; se o navegador não sair em 6 s, abre o cartão web.
82. **Tablet Android em "modo computador":** tablets (ex.: Samsung) abrem sites como computador e não dizem "Android". A detecção (`src/lib/aparelho.ts`) também considera Linux com tela de toque e as dicas do navegador; iPad em modo computador continua como iPhone.
83. **Cartão do Google Wallet só com o nome do estabelecimento:** título e emissor = nome do admin (antes, slogan cortado). A linha "Recompensa: Faltam 2 para…" saiu da frente (era cortada); quanto falta e a recompensa por extenso estão na faixa de selos (até 2 linhas, letra grande o bastante para o celular) e o texto completo em "Sua recompensa", nos detalhes.
84. **Logo quadrada para o círculo do Google** (`/api/wallet/logo/<slug>.png`, 660 px): a logo larga da pousada ia direto e ficava espremida e cortada. Escala e fundo por tema (`logoWallet`).

## Apagar cliente de vez

85. **Exclusão é de vez (substitui as decisões 18 e 71):** o dono pode apagar qualquer cliente do próprio estabelecimento pela ficha ("Apagar cliente", digitando APAGAR). Cadastro, cartão, visitas, carimbos, resgates, consentimentos, envios e notificações saem do banco em cascata; nada fica como "Cliente removido". As métricas passam a não contar esse cliente. Vale também para o admin e para o "Apagar meus dados" do próprio cliente.
86. **Wallet ao apagar:** o Google não deixa o sistema apagar um cartão salvo; ele é encerrado (vai para "expirados", com "Cartão apagado"). A auditoria guarda só o código do cartão, sem nome nem telefone.
87. **Limpeza dos antigos:** a migration `20261108001400_apagar_clientes_removidos.sql` apaga os clientes que ficaram anonimizados pela regra anterior.

## Cobrança: selos dados

88. **"Selos dados" por mês, no painel do dono (Métricas) e no admin (lista e página do estabelecimento):** base da cobrança mensal (valor fixo + valor por selo). Conta +1 por selo ganho (visita com selo, +1 manual, edição que passou a dar selo) e −1 por correção (desfazer/remover visita, −1 manual, edição que tirou o selo). Resgate e troca de plano não mudam a conta. Mês do calendário de Brasília; a correção conta no mês em que foi feita; o mês nunca fica negativo.
89. **Registro próprio (`selos_dados`), sem ligação com o cliente:** apagar um cliente não muda selos já dados. Os clientes apagados antes desta mudança não entram (não estão mais no banco). O dono só lê o próprio estabelecimento; ninguém grava pelo painel (só o gatilho do banco).
90. **Avisos ligados no próprio cadastro (substitui parte da 61):** o toque em "Criar meu cartão" já faz o navegador perguntar se pode notificar, e a inscrição vai junto com o cadastro (com a notificação de boas-vindas). Só pergunta com nome e celular preenchidos; quem recusa ou não responde em 15 s cria o cartão normalmente. iPhone continua só pela tela inicial ("Ativar avisos" no cartão, que segue existindo). No Android, esperar a resposta pode fazer o Google Wallet abrir na página do Google em vez do app: o cartão é salvo do mesmo jeito.
91. **Aceite versão 4: os avisos do cartão estão no aceite** ("… e receber os avisos dos meus pontos e prêmios"). Promoções continuam fora, no cartão (art. 8º, § 4º). O celular ainda pergunta: nenhum site liga notificação sem o "Permitir" do cliente.
92. **Faixa única "Receber avisos" logo abaixo do cartão** (todo tema recebe a peça `avisos`). Desligado: pergunta com o ganho ("Quer saber quando liberar um prêmio?") e um botão. Ligado: uma linha discreta. iPhone fora da tela inicial: os 3 passos na própria faixa. "Salvar na tela inicial" passa a vir fechado.
93. **Sem aviso em dobro:** quem tem a notificação do site recebe só ela; no Google Wallet a mensagem entra no cartão sem notificar.
94. **Métricas mostram "Clientes que recebem avisos no celular (agora)"**: notificação do site ou Apple Wallet registrado. Google Wallet aparece à parte como "abriram", porque o Google não informa quem salvou.

## Pontos (dez/2026)

52. **Um modelo por estabelecimento** (`estabelecimentos.modelo`: selos ou pontos), escolhido no admin. Trocar o modelo não apaga nada: os selos (ou pontos) ficam guardados, só deixam de aparecer.
53. **Pontos = R$ inteiros × pontos por real**, a partir do gasto mínimo (centavos para baixo: R$ 42,90 = 42 pontos).
54. **Saldo e histórico genéricos** (`clientes.saldo` + `eventos_saldo`, só inserção) para o cashback entrar depois sem refazer.
55. **Saldo nunca negativo.** Remover/corrigir uma visita cujos pontos já foram trocados tira só o que resta e registra o aviso no histórico.
56. **Ajuste manual de pontos exige motivo.** Ajuste e troca de prêmio podem ser desfeitos em 10 minutos; a visita pode ser removida a qualquer momento (o "Desfazer" depois de registrar é a remoção).
57. **Confirmação de valor alto** no caixa a partir de um valor configurável (padrão R$ 300).
58. **Pontos não vencem** por enquanto (validade a decidir).
59. **Cobrança de pontos: percentual sobre o consumo do mês** (todas as visitas registradas, sem as removidas), padrão 1,5%, configurável por estabelecimento. O dono vê em Métricas o consumo em destaque e o valor do percentual em letra pequena.

## Segurança (dez/2026)

60. **Cadastro com celular que já existe não muda nada antes de conferir o nome.** O banco só devolve o cartão; ligar as novidades acontece depois que o primeiro nome confere. Plano inválido responde igual para quem é e para quem não é cliente.
61. **Envio reservado no banco (`reservar_envio`)**: a conferência do limite semanal e o registro do envio são um passo só. Dois envios ao mesmo tempo não passam do limite nem repetem a mesma automática.
62. **O erro de uma mensagem agendada não para as outras.** Ela é cancelada e o agendador segue para os outros estabelecimentos.
63. **"Meus dados" mostra só o final do celular.** O celular completo confirma "Apagar meus dados"; se saísse no arquivo, o link do cartão bastaria para apagar. Cópia completa: pelo contato de privacidade.
64. **Auditoria:** o dono lê o histórico, mas não o navegador nem o IP (hash) gravados. Eles são uma pista, não uma prova: quem tem o login ainda pode chamar o banco direto e informar outros valores. Usuário, ação, cliente e hora são sempre os reais.
65. **Limites novos:** login (10 tentativas por e-mail e aparelho, 40 por rede, a cada 10 min), apagar dados (5 por hora), Google Wallet (10 a cada 10 min) e Apple Wallet (10 aparelhos por cartão).
66. **Política de conteúdo (CSP)** em `next.config.ts`: a página só carrega o próprio site e o Supabase. Serviço externo novo (mapa, medição, fonte) precisa ser incluído lá.
67. **Endereço de notificação do navegador:** o servidor de push precisa estar escrito por extenso no endereço (sem `%2E` nem parecidos). A biblioteca de envio lê o endereço de outro jeito que o navegador, e um endereço disfarçado fazia o nosso servidor chamar um lugar escolhido por quem o enviou.
68. **Domínio novo (`bicuirafideliza.com.br`) e placas já impressas:** o endereço `bicuira-fideliza.vercel.app` continua ligado. As páginas de entrada (cadastro, login, painel, admin) desviam para o domínio novo; os cartões já criados e a `/api` ficam no antigo, porque a permissão de notificação, o ícone na tela inicial e os cartões do Wallet estão presos a ele. O desvio é temporário (307) para poder mudar de destino sem reimprimir placa.

## Páginas de vendas e busca no Google (dez/2026)

95. **A página inicial virou a página de vendas** (quem chega dos vídeos e do Google). O formato segue o da mobzy.com.br (pedido do Juan), com a identidade da Bicuíra e textos próprios. Todo botão leva ao WhatsApp. **Sem preço**: a página diz que o primeiro mês é grátis e que os valores são passados no WhatsApp antes de começar. Nenhuma casa real aparece por enquanto; os cartões são ilustração.
96. *(Substituída pela 102.)* **Uma página por tipo de negócio** (`/cartao-fidelidade/<tipo>`: restaurante, bar, cafeteria, pousada, barbearia, salao-de-beleza). É o que ocupa os primeiros resultados para "cartão fidelidade digital para …" (busca feita em 23/12/2026). Cada vídeo pode apontar para a página do seu tipo. Não mudar os endereços depois de publicar. `cartao-fidelidade` é endereço reservado: nenhum estabelecimento pode usar.
97. **Textos em `src/components/vendas/conteudo.ts`.** Cada tipo tem título, descrição, exemplos e perguntas próprios (página repetida só com o nome trocado não ajuda na busca). Não citar cashback nem Wallet enquanto não estiverem no ar para todos.
98. **`/sitemap.xml` lista só as páginas de vendas**; `/robots.txt` fecha painel, admin e API. Cartões e extratos de pousada continuam com `noindex`. Sem medição nem cookies (decisão 70).
99. **`/funcionalidades` e `/llms.txt`** (mesma estratégia da mobzy.com.br): uma página que explica cada recurso, com perguntas próprias, e um resumo em texto para assistentes de IA, gerado do mesmo `conteudo.ts`. Só entram recursos que existem no sistema; recurso novo ou removido precisa ser atualizado ali.
100. **Títulos das páginas de vendas em Sora ExtraBold** (`font-titulo`) e **logo da Bicuíra Digital no topo** (`public/bicuira/logo-digital.png`), a pedido do Juan. É exceção só dessas páginas: painel, cartões e o nome "Bicuíra Fideliza" do rodapé seguem em Baloo 2.
101. **Pontos e selos em todos os tipos de negócio.** O cartão de exemplo sempre abre em pontos e tem um botão para trocar por selos (pedido do Juan: a página não escolhe o modelo pelo cliente). Os textos seguem a mesma regra. Quadros de negócio e de recursos seguem o formato da fidelimax.com.br, com a identidade da Bicuíra; os desenhos usam dados de exemplo e dizem isso.
102. **Uma página só para todos os tipos de negócio** (pedido do Juan, 23/12/2026). O título escreve e apaga cada tipo **uma vez só** e para em "qualquer negócio" (`FRASE_FINAL`), sem repetir e sem botão de pausar; com movimento reduzido, já aparece na frase final. O cartão de exemplo não acompanha o título: a pessoa escolhe o negócio e Pontos ou Selos nos botões. O título lido pelo Google e por leitores de tela traz todos os tipos. `/cartao-fidelidade/...` leva à página inicial, e o endereço continua reservado.
103. **Menu no formato da mobzy.com.br:** Início, Funcionalidades, Como funciona e um botão de conversão (pedido do Juan). A terceira aba da Mobzy é um blog; aqui é `/como-funciona`, escolhida pelo Juan, com o passo a passo do cliente e do dono (`como-funciona` é endereço reservado). Os botões dizem o que a pessoa ganha, não "WhatsApp", e cada um abre a conversa com a sua mensagem; o da prévia leva o negócio e o modelo escolhidos. Embaixo dos principais, uma linha avisa que a conversa abre no WhatsApp. A definir com o Juan: o que acontece com quem não quer seguir depois do mês grátis.
104. **No computador, cada seção das páginas de vendas cabe inteira na tela de um notebook** (pedido do Juan, medido em 1408 x 794, a tela dele). Os textos e espaços menores valem só a partir de `lg`; o celular continua com as letras maiores. Ao mexer numa seção, conferir a altura nesse tamanho, descontados os 64 px do topo fixo.
105. **Página inicial mais leve** (pedido do Juan, 23/12/2026: estava com informação demais). Ordem: abertura, 4 passos, painel, 5 perguntas e mês grátis, que fecha as três páginas de vendas no lugar da antiga chamada final. **A abertura não muda** (o Juan gosta do formato, com a prévia interativa). Saíram os quadros por tipo de negócio, porque a prévia já mostra os exemplos. A comparação com o papel e as outras perguntas ficam em `/como-funciona`. Antes de pôr uma seção nova na inicial, ver se ela cabe numa página interna. A seção do painel destaca as **métricas de retorno** e o convite para **chamar de volta quem sumiu** (pedido do Juan); os valores do desenho são de exemplo.

## Fideliza como SaaS (dez/2026)

106. **Três planos: Grátis, Essencial (R$ 49,90) e Profissional (R$ 99,90)**, com mensalidade fixa, sem implantação, sem valor por selo e sem percentual. O Juan descartou o plano de R$ 199,90 e pediu o gratuito (30/12/2026). Vale para clientes novos; os atuais mantêm o acordo. Substitui a decisão 59 para quem entrar nos planos. Limites, regras e o que falta construir em `docs/PLANOS-SAAS.md`. O preço continua fora do site até o autocadastro existir.
107. **No Profissional (R$ 99,90), a Bicuíra cria o cartão inteiro** (pedido do Juan, 30/12/2026); no Grátis e no Essencial, o dono monta sozinho. Desenho do editor em `docs/EDITOR-CARTAO.md`.
108. **Revisão geral das telas (30/12/2026, com as skills ui-ux-pro-max, taste, Emil Kowalski e impeccable):** refinamento, sem mudar a identidade nem as páginas de vendas. O que passa a valer:
   - **Métricas abre com quantos clientes voltaram**; a base da cobrança (selos dados ou consumo) desce para o fim da página. Os números ficam em linhas (`components/painel/Indicadores.tsx`), porque em quadradinhos os valores em reais vazavam no celular.
   - **Menu do celular com no máximo 5 itens.** Com Pousadas ligada, "Cartão" sai da barra e vira atalho no Início. No admin (1 item só), a barra não aparece.
   - **A palavra é sempre "selo"** no painel, no cartão e nos avisos automáticos (antes misturava com "carimbo"). O texto do aceite e a política de privacidade não mudaram, por serem textos legais com versão.
   - **Botões afundam ao toque** (regra em `globals.css`; link com cara de botão usa a classe `toque`).
   - Página não encontrada, erro e carregamento têm tela própria, em português.
   - Mudança no painel se confere também nos temas dos clientes: as cores são trocadas por CSS e um texto pode sumir no fundo.
109. **Editor do cartão com regras (30/12/2026):** quatro passos (Modelo, Cores, Regras, Conferir) e sete tipos de negócio (entraram sorveteria, salão e loja). Regra nova de selos vale no próximo cartão, inclusive quando mudada pelo `/admin`. Prêmio de pontos mais caro ou retirado espera 30 dias (sugestão nossa, a confirmar com o Juan). Detalhes em `docs/EDITOR-CARTAO.md`. O Juan decidiu publicar tudo de uma vez, no fim.
110. **Autocadastro (30/12/2026):** e-mail, código de 6 números, senha, nome e endereço da casa, e cai no editor. A casa só nasce com o e-mail confirmado e começa com 30 dias do Profissional. O código sai do próprio sistema (Resend) e o cadastro direto do Supabase continua desligado. O dono baixa o próprio QR Code. Até publicar o cartão, a página da casa mostra "Em breve". Detalhes em `docs/AUTOCADASTRO.md`.
111. **Limites dos planos (30/12/2026):** clientes ativos, avisos, métricas, morador/turista, pousadas e visual seguem o plano, conferidos no servidor. Prêmio já publicado continua valendo depois de descer de plano, porque o cliente já estava juntando para ele. Descer vale no dia 1º do mês seguinte; subir, por enquanto, é pelo WhatsApp e o Juan muda no admin. O dono pode apagar a própria conta com a senha. Casas com acordo antigo não têm limites. Detalhes em `docs/PLANOS-SAAS.md`, seção 7.
112. **Página de ajuda (30/12/2026):** `/ajuda`, com busca e perguntas por tema, aberta sem login. Quem está logado vê só o que existe para a sua casa, com atalho para a tela. No Grátis, o fim da página leva aos planos; nos outros e no acordo antigo, ao WhatsApp. Fora do Google enquanto o cadastro estiver fechado. A folha do QR Code passou a ficar também na Conta.
113. **Cobrança pelo Mercado Pago (30/12/2026):** escolha do Juan, que já tem a conta e ainda não tem CNPJ. Cartão cobra sozinho; no Pix, o sistema gera o código todo mês e avisa. Pix Automático fica para depois: o Banco Central só deixa receber com CNPJ aberto há 6 meses, e as assinaturas do Mercado Pago não têm. Assinar no teste não tira dias; trocar de plano converte o que já foi pago em dias; 7 dias de tolerância e depois Grátis, sem apagar nada. Detalhes em `docs/COBRANCA.md`.
114. **Preços e "Criar conta" nas páginas de vendas (30/12/2026):** seguem `CADASTRO_ABERTO`. Fechado, o site é o mesmo de antes (tudo no WhatsApp, sem preço). Aberto: os botões criam a conta, a inicial mostra os três planos no lugar do bloco do mês grátis e o menu ganha "Planos". A abertura mantém título, texto e prévia (decisão 105). Sai "Vagas limitadas por região", que não combina com cadastro livre. A criação do cartão pela Bicuíra aparece em `/como-funciona`, como parte do Profissional. Textos em `src/components/vendas/aberto.ts`; preços e limites vêm de `src/lib/dominio/planos.ts`.
