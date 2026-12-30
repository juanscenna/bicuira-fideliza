// Textos da página de ajuda (/ajuda). Mudou uma tela do painel? Confira aqui: os nomes entre aspas são os dos botões.
import type { PlanoSaas } from "@/temas/editavel/visual";

export type Resposta = {
  /** vira o endereço: /ajuda#id */
  id: string;
  pergunta: string;
  /** passos numerados */
  passos?: string[];
  texto?: string[];
  /** link para a tela, só para quem está no painel */
  tela?: { nome: string; href: string };
  /** de qual plano é, quando não é de todos */
  plano?: PlanoSaas;
};
export type Tema = { id: string; titulo: string; perguntas: Resposta[]; /** "editor": casas que montam o próprio cartão. "planos": contas com plano. */ so?: "editor" | "planos" };

export const TEMAS_AJUDA: Tema[] = [
  {
    id: "caixa",
    titulo: "No caixa",
    perguntas: [
      {
        id: "registrar-visita",
        pergunta: "Como registro a visita de um cliente?",
        passos: [
          "No Início do painel, toque em “Escanear QR Code” e aponte para o cartão do cliente. Se preferir, digite o código, como K4827.",
          "Digite quanto ele gastou e confirme.",
          "O selo ou os pontos entram na hora. Toque em “Próximo cliente” para continuar.",
        ],
        tela: { nome: "Abrir o Início", href: "/painel" },
      },
      {
        id: "sem-selo",
        pergunta: "Por que a visita ficou sem selo ou sem pontos?",
        texto: [
          "O valor ficou abaixo do gasto mínimo da sua casa.",
          "Ou o cartão de selos já estava completo: entregue o prêmio, e a próxima visita volta a contar.",
          "A visita fica registrada do mesmo jeito.",
        ],
      },
      {
        id: "corrigir-visita",
        pergunta: "Errei o valor. Como corrijo?",
        texto: [
          "Logo depois de registrar, toque em “Desfazer”. Funciona por 10 minutos.",
          "Depois disso, abra o cliente e procure a visita no histórico. O lápis corrige o valor e a lixeira remove a visita. O selo ou os pontos se acertam sozinhos.",
        ],
        tela: { nome: "Abrir Clientes", href: "/painel/clientes" },
      },
      {
        id: "entregar-premio",
        pergunta: "Como entrego um prêmio?",
        texto: [
          "Abra o cartão do cliente. Com selos, aparece “Recompensa disponível”: toque em “Resgatar” e confirme. O cartão volta a zero.",
          "Com pontos, escolha o prêmio em “Trocar pontos por prêmio”. Só saem os pontos daquele prêmio.",
        ],
      },
      {
        id: "resgate-errado",
        pergunta: "Marquei um prêmio sem querer. E agora?",
        texto: [
          "Com pontos, toque em “Desfazer” no aviso que aparece embaixo.",
          "Com selos, vá em “Ajustar selos à mão”, no cartão do cliente, e devolva os selos com o +1.",
        ],
      },
      {
        id: "camera",
        pergunta: "A câmera não abre. O que faço?",
        texto: [
          "Permita o uso da câmera quando o navegador perguntar. Se você já negou, libere a câmera deste site nas configurações do navegador.",
          "Enquanto isso, digite o código de 1 letra e 4 números que aparece no cartão do cliente.",
        ],
      },
    ],
  },
  {
    id: "clientes",
    titulo: "Seus clientes",
    perguntas: [
      {
        id: "criar-cartao-cliente",
        pergunta: "Como o cliente cria o cartão?",
        passos: [
          "Ele aponta a câmera do celular para o seu QR Code.",
          "Escreve o nome e o celular e aceita os termos.",
          "O cartão abre na hora, sem baixar aplicativo.",
        ],
      },
      {
        id: "baixar-qr",
        pergunta: "Onde baixo o QR Code para imprimir?",
        texto: ["Na Conta, a engrenagem no topo do painel, em “QR Code”. A folha já vem pronta para imprimir. Deixe no balcão ou nas mesas."],
        tela: { nome: "Abrir a Conta", href: "/painel/conta#qr" },
      },
      {
        id: "perdeu-cartao",
        pergunta: "O cliente trocou de celular ou perdeu o cartão",
        passos: [
          "Ele lê o seu QR Code de novo.",
          "Toca em “Já tenho cartão”.",
          "Digita o primeiro nome e o celular do cadastro. Se mudou de número, usa o antigo. O cartão volta com tudo que ele juntou.",
        ],
      },
      {
        id: "tela-inicial",
        pergunta: "Como o cliente guarda o cartão no celular?",
        texto: [
          "No próprio cartão tem “Salvar este cartão na tela inicial”, com os passos para iPhone e Android. Depois, ele abre o cartão por um ícone, como um aplicativo.",
        ],
      },
      {
        id: "apagar-cliente",
        pergunta: "Um cliente pediu para apagar os dados",
        texto: [
          "Abra o cliente e toque em “Apagar cliente”, no fim da página. O cartão e o histórico somem e não dá para desfazer.",
          "O cliente também pode baixar ou apagar os próprios dados pelo cartão, em “Seus dados”.",
        ],
        tela: { nome: "Abrir Clientes", href: "/painel/clientes" },
      },
      {
        id: "baixar-lista",
        pergunta: "Como baixo a lista de clientes?",
        texto: ["Na Conta, em “Baixar a lista”. É uma planilha com nome, celular, visitas e gasto, que abre no Excel e no Google Planilhas."],
        tela: { nome: "Abrir a Conta", href: "/painel/conta" },
      },
    ],
  },
  {
    id: "cartao",
    titulo: "Seu cartão",
    so: "editor",
    perguntas: [
      {
        id: "mudar-visual",
        pergunta: "Como mudo a logo, as cores ou o prêmio?",
        passos: [
          "Abra “Cartão” no menu. Se não aparecer no menu do celular, use “Mudar o visual do cartão”, no Início.",
          "Mude o que quiser. O cartão de cima mostra como vai ficar.",
          "Na última etapa, toque em “Publicar”. Antes disso, os clientes não veem nada.",
        ],
        tela: { nome: "Abrir o Cartão", href: "/painel/cartao" },
      },
      {
        id: "mudar-regra",
        pergunta: "Se eu mudar o prêmio, o que acontece com quem já está juntando?",
        texto: [
          "Com selos, quem já tem algum termina o cartão na regra antiga. A nova vale no próximo cartão.",
          "Com pontos, prêmio novo ou mais barato vale na hora. Prêmio mais caro ou retirado só muda 30 dias depois, com aviso no cartão.",
          "O gasto mínimo e os pontos por real mudam para todos na hora.",
        ],
      },
      {
        id: "selos-ou-pontos",
        pergunta: "Posso trocar de selos para pontos?",
        texto: [
          "Pode, sozinho, até o primeiro cliente se cadastrar.",
          "Depois disso, só a Bicuíra troca, porque todos os clientes recomeçam do zero no modelo novo.",
        ],
      },
      {
        id: "mudar-endereco",
        pergunta: "Posso mudar o endereço da minha página?",
        texto: ["Não. O endereço está no QR Code impresso e nos cartões dos clientes. O nome da casa você muda quando quiser, na Conta."],
        tela: { nome: "Abrir a Conta", href: "/painel/conta" },
      },
    ],
  },
  {
    id: "avisos",
    titulo: "Avisos",
    perguntas: [
      {
        id: "avisos-automaticos",
        pergunta: "Quais avisos saem sozinhos?",
        texto: [
          "Prêmio liberado, falta pouco (só com selos), sentimos sua falta e prêmio esquecido há mais de 15 dias. Em Avisos, “Automáticas”, você liga e desliga cada um.",
        ],
        tela: { nome: "Abrir Avisos", href: "/painel/avisos?aba=automaticas" },
      },
      {
        id: "mandar-mensagem",
        pergunta: "Como mando uma mensagem para os clientes?",
        plano: "profissional",
        passos: [
          "Em Avisos, abra “Nova mensagem” e escreva.",
          "Escolha para quem vai: todos ou só um grupo.",
          "Envie agora ou marque o dia e a hora.",
        ],
        tela: { nome: "Abrir Avisos", href: "/painel/avisos" },
      },
      {
        id: "nao-recebeu",
        pergunta: "O cliente não recebeu o aviso. Por quê?",
        texto: [
          "Toda mensagem enviada aparece dentro do cartão. Para o celular também avisar na tela, o cliente precisa tocar em “Receber avisos” no cartão. No iPhone, só funciona com o cartão salvo na tela inicial.",
          "Mensagens suas e “Sentimos sua falta” só vão para quem aceitou novidades. E há um limite de mensagens suas por semana para cada cliente: quem já chegou nele é pulado.",
        ],
      },
    ],
  },
  {
    id: "pousadas",
    titulo: "Pousadas parceiras",
    so: "planos",
    perguntas: [
      {
        id: "como-pousadas",
        pergunta: "Como funcionam as pousadas parceiras?",
        plano: "profissional",
        texto: [
          "A pousada indica os hóspedes e recebe uma parte do que eles gastam na sua casa. Vocês combinam a porcentagem.",
          "Ligue em Conta, “Pousadas parceiras”. Depois, crie a pousada no menu “Pousadas” e mande o cartão para ela.",
        ],
        tela: { nome: "Abrir a Conta", href: "/painel/conta" },
      },
      {
        id: "lancar-pousada",
        pergunta: "Como lanço o gasto de um hóspede?",
        plano: "profissional",
        texto: [
          "Escaneie ou digite o código da pousada no Início, como o de um cliente, e lance o valor. O hóspede não ganha selo nem pontos: o gasto conta para a pousada.",
          "No mês seguinte, pague o combinado direto para a pousada e toque em “Marcar como pago”. O sistema só faz a conta, não transfere dinheiro.",
        ],
      },
    ],
  },
  {
    id: "plano",
    titulo: "Plano",
    so: "planos",
    perguntas: [
      {
        id: "fim-do-teste",
        pergunta: "O que acontece quando o teste acaba?",
        texto: [
          "A conta passa para o Grátis. Nada é cobrado e nada é apagado.",
          "O que o Grátis não inclui fica guardado e volta se você assinar um plano.",
        ],
        tela: { nome: "Ver o meu plano", href: "/painel/plano" },
      },
      {
        id: "cliente-ativo",
        pergunta: "O que é um cliente ativo?",
        texto: ["É quem teve pelo menos uma visita nos últimos 90 dias. Quem não vem há mais tempo continua com o cartão, mas não conta no limite."],
      },
      {
        id: "passou-do-limite",
        pergunta: "Passei do limite de clientes. E agora?",
        texto: [
          "Você tem 15 dias para mudar de plano. Depois, só os cadastros novos param.",
          "Quem já tem cartão continua juntando e trocando prêmios normalmente.",
        ],
        tela: { nome: "Ver os planos", href: "/painel/plano" },
      },
      {
        id: "pagar-plano",
        pergunta: "Como pago a mensalidade?",
        texto: [
          "No cartão, o Mercado Pago cobra sozinho todo mês. O número do cartão fica só com eles.",
          "No Pix, o código aparece em “Plano” 5 dias antes do vencimento e avisamos por e-mail. É só copiar e pagar no app do seu banco.",
        ],
        tela: { nome: "Ver o meu plano", href: "/painel/plano" },
      },
      {
        id: "pagamento-atrasou",
        pergunta: "Atrasei o pagamento. O que acontece?",
        texto: [
          "O plano continua por 7 dias depois do vencimento. Se o cartão não passou, abra “Plano” e use outro cartão ou pague com Pix.",
          "Depois disso, a conta passa para o Grátis. Nada é apagado, e tudo volta quando você assinar de novo.",
        ],
        tela: { nome: "Ver o meu plano", href: "/painel/plano" },
      },
      {
        id: "mudar-plano",
        pergunta: "Como mudo ou cancelo o plano?",
        texto: [
          "Na Conta, toque em “Plano”. Para um plano maior, toque em “Quero este plano” e escolha cartão ou Pix. O que você já pagou vira dias no plano novo.",
          "Para um plano menor, a troca vale quando acabar o período que você já pagou. Até lá, dá para desistir. Para cancelar, passe para o Grátis.",
        ],
        tela: { nome: "Ver os planos", href: "/painel/plano" },
      },
    ],
  },
  {
    id: "conta",
    titulo: "Conta e senha",
    perguntas: [
      {
        id: "esqueci-senha",
        pergunta: "Esqueci a senha",
        texto: ["Na tela de entrar, toque em “Esqueci a senha” e siga o que aparece. Se um e-mail nosso não chegar, olhe no spam."],
      },
      {
        id: "outro-celular",
        pergunta: "Posso usar o painel em mais de um aparelho?",
        texto: ["Pode. Entre com o mesmo e-mail e a mesma senha no celular, no tablet ou no computador do caixa. Quem tem a senha vê e muda tudo, então passe só para quem você confia."],
      },
      {
        id: "apagar-conta",
        pergunta: "Como apago a minha conta?",
        texto: [
          "Na Conta, lá embaixo, em “Apagar a conta”. Se essa opção não aparece, fale com a Bicuíra.",
          "Isso apaga a casa, os clientes e os cartões deles, e não dá para desfazer. Baixe a lista antes, se quiser guardar.",
        ],
        tela: { nome: "Abrir a Conta", href: "/painel/conta" },
      },
    ],
  },
];
