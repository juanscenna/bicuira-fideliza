// Textos e exemplos das páginas de vendas (/ e /cartao-fidelidade/<tipo>). Mude os textos só aqui.
// Regras: sem preço, sem casas reais por enquanto, sem prometer resultado e sem citar o que ainda não
// existe (cashback, validade dos pontos). Os cartões são ilustrações com prêmios de exemplo.

const WHATSAPP = "554896131754"; // DDI + DDD + número, só números
export const INSTAGRAM = { nome: "@bicuiradigital", url: "https://www.instagram.com/bicuiradigital/" };

export type Modelo = "pontos" | "selos";
export type ExemploPontos = { saldo: number; conta: number; premios: { pontos: number; nome: string }[] };
export type ExemploSelos = { feitos: number; total: number; premio: string };

export type Pergunta = { pergunta: string; resposta: string };

export type Segmento = {
  /** endereço: /cartao-fidelidade/<id>. Não mude depois de publicar (Google e vídeos apontam para ele). */
  id: string;
  rotulo: string;
  /** nome fictício no cartão */
  casa: string;
  /** entra na mensagem do WhatsApp: "quero saber como fica …" */
  onde: string;
  cores: { fundo: string; texto: string; destaque: string; sobreDestaque: string };
  /** todo tipo mostra os dois modelos; a página sempre abre em pontos (pedido do Juan) */
  pontos: ExemploPontos;
  selos: ExemploSelos;
  /** resumo na página inicial */
  resumo: string;
  seo: { titulo: string; descricao: string };
  h1: string;
  abertura: string;
  usosTitulo: string;
  usos: { titulo: string; texto: string }[];
  /** conta de exemplo de cada modelo */
  regras: Record<Modelo, string>;
  perguntas: Pergunta[];
};

const COR = { restinga: "#25433D", areia: "#F2EBDD", carvao: "#292A29", lima: "#B4CD64" };
const VERDE = { fundo: COR.restinga, texto: COR.areia, destaque: COR.lima, sobreDestaque: COR.carvao };
const ESCURO = { fundo: COR.carvao, texto: COR.areia, destaque: COR.lima, sobreDestaque: COR.carvao };
const CLARO = { fundo: COR.areia, texto: COR.carvao, destaque: COR.restinga, sobreDestaque: COR.areia };

export const SEGMENTOS: Segmento[] = [
  {
    id: "restaurante",
    rotulo: "Restaurante",
    casa: "Seu restaurante",
    onde: "no meu restaurante",
    cores: VERDE,
    pontos: {
      saldo: 240,
      conta: 60,
      premios: [{ pontos: 100, nome: "Refrigerante" }, { pontos: 300, nome: "Sobremesa" }, { pontos: 1000, nome: "Prato da casa" }],
    },
    selos: { feitos: 7, total: 10, premio: "Prato da casa" },
    resumo: "Cada real da conta vira ponto, e o cliente escolhe entre a sobremesa agora ou o prato mais à frente.",
    seo: {
      titulo: "Cartão fidelidade digital para restaurante | Bicuíra Fideliza",
      descricao:
        "Programa de fidelidade para restaurante sem aplicativo: o cliente lê o QR Code na mesa, junta pontos e troca por prêmios do cardápio. Primeiro mês grátis.",
    },
    h1: "Cartão fidelidade digital para restaurante",
    abertura:
      "O cliente lê o QR Code na mesa e junta pontos a cada conta. Você escolhe os prêmios do cardápio e vê no painel quem está voltando.",
    usosTitulo: "Do almoço da semana ao jantar de sábado",
    usos: [
      {
        titulo: "Conta alta vale mais",
        texto: "Com pontos, a mesa que gastou R$ 180 ganha mais do que a que gastou R$ 40. A regra acompanha o consumo.",
      },
      {
        titulo: "Prêmio que sai da sua cozinha",
        texto: "Refrigerante, sobremesa, prato da casa. Você escolhe a lista, e a gente troca quando você pedir.",
      },
      {
        titulo: "Parceria com pousadas",
        texto:
          "A pousada vizinha ganha um cartão próprio. O que os hóspedes dela consomem fica registrado, com a comissão que vocês combinaram.",
      },
    ],
    regras: {
      pontos: "R$ 1 vale 1 ponto e a sobremesa sai com 300. Se ela custa R$ 12 para você, o prêmio representa 4% do que o cliente gastou.",
      selos: "10 visitas com conta a partir de R$ 40, e o prêmio é o prato da casa. Se ele custa R$ 18 para você, são menos de 5% dos R$ 400 que o cliente gastou.",
    },
    perguntas: [
      {
        pergunta: "Funciona para quem almoça todo dia e para quem vem só no jantar?",
        resposta:
          "Sim. Com pontos, os dois juntam pelo valor que gastam. Se o seu forte é o almoço de preço parecido, o cartão de selos pode ser mais simples, e a gente te ajuda a escolher.",
      },
      {
        pergunta: "O garçom precisa aprender um sistema novo?",
        resposta:
          "O registro é curto: abre o cartão do cliente pelo QR Code ou pelo código, digita o valor da conta e confirma. Se errar, dá para corrigir.",
      },
    ],
  },
  {
    id: "bar",
    rotulo: "Bar",
    casa: "Seu bar",
    onde: "no meu bar",
    cores: ESCURO,
    pontos: {
      saldo: 420,
      conta: 80,
      premios: [{ pontos: 200, nome: "Bebida sem álcool" }, { pontos: 500, nome: "Porção de fritas" }, { pontos: 1000, nome: "Hambúrguer" }],
    },
    selos: { feitos: 6, total: 10, premio: "Porção de fritas" },
    resumo: "Pontos pela conta da noite, e uma mensagem no cartão quando tem música ou evento.",
    seo: {
      titulo: "Cartão fidelidade digital para bar | Bicuíra Fideliza",
      descricao:
        "Cartão fidelidade para bar no celular do cliente, sem aplicativo. Pontos pela conta, prêmios da sua cozinha e avisos de eventos. Primeiro mês grátis.",
    },
    h1: "Cartão fidelidade digital para bar",
    abertura:
      "O cliente lê o QR Code no balcão e junta pontos a cada conta. Na quinta parada, você avisa pelo cartão que tem música ao vivo.",
    usosTitulo: "Para a noite cheia e para a terça vazia",
    usos: [
      {
        titulo: "Registro no fechamento",
        texto: "Na hora de pagar, você digita o valor e os pontos entram no cartão. Nada de procurar carimbo no balcão.",
      },
      {
        titulo: "Aviso de evento",
        texto: "Show, jogo ou petisco novo: a mensagem vai para quem aceitou receber novidades do bar.",
      },
      {
        titulo: "Prêmio de cozinha",
        texto: "Porção e lanche costumam ser prêmios melhores que bebida: o custo é mais fácil de prever.",
      },
    ],
    regras: {
      pontos: "R$ 1 vale 1 ponto e a porção de fritas sai com 500. Se ela custa R$ 20 para você, o prêmio representa 4% do que foi gasto.",
      selos: "10 visitas com conta a partir de R$ 40, e o prêmio é a porção de fritas. Se ela custa R$ 20 para você, são 5% dos R$ 400 que o cliente gastou.",
    },
    perguntas: [
      {
        pergunta: "E quando a mesa divide a conta?",
        resposta:
          "Cada pessoa com cartão pode registrar a parte que pagou. Quem ainda não tem cartão lê o QR Code e cria o seu na hora.",
      },
      {
        pergunta: "Posso definir um gasto mínimo para pontuar?",
        resposta: "Pode. Você escolhe o valor a partir do qual a conta gera pontos.",
      },
    ],
  },
  {
    id: "cafeteria",
    rotulo: "Cafeteria e padaria",
    casa: "Seu café",
    onde: "na minha cafeteria",
    cores: CLARO,
    pontos: {
      saldo: 180,
      conta: 30,
      premios: [{ pontos: 150, nome: "Café" }, { pontos: 300, nome: "Café com bolo" }, { pontos: 600, nome: "Café da manhã" }],
    },
    selos: { feitos: 7, total: 10, premio: "Café com bolo" },
    resumo: "O café de todo dia vira pontos ou selos, sem papel para perder e com o nome de quem sempre volta.",
    seo: {
      titulo: "Cartão fidelidade digital para cafeteria e padaria | Bicuíra",
      descricao:
        "Cartão fidelidade para cafeteria e padaria sem papel e sem aplicativo. O cliente lê o QR Code, junta pontos ou selos e troca pelo café. Primeiro mês grátis.",
    },
    h1: "Cartão fidelidade digital para cafeteria e padaria",
    abertura:
      "O cartão do café sai do papel e vai para o celular. O cliente lê o QR Code no balcão e junta pontos a cada compra, ou selos, se você preferir o “junte 10 e ganhe 1”.",
    usosTitulo: "Feito para a fila da manhã",
    usos: [
      {
        titulo: "Rápido no balcão",
        texto: "O cliente mostra o cartão, você lê o código e confirma. A fila continua andando.",
      },
      {
        titulo: "Cada compra conta certo",
        texto: "Com pontos, o café completo vale mais que o pão avulso. Com selos, você define o gasto mínimo para ganhar um.",
      },
      {
        titulo: "Parceria com pousadas",
        texto:
          "Quem recebe hóspedes de uma pousada vizinha pode dar a ela um cartão próprio, com tudo o que os hóspedes consumiram no mês.",
      },
    ],
    regras: {
      pontos: "R$ 1 vale 1 ponto e o café com bolo sai com 300. Se ele custa R$ 9 para você, o prêmio representa 3% do que o cliente gastou.",
      selos: "10 selos, cada um a partir de R$ 20, e o prêmio é um café com bolo. Se ele custa R$ 9 para você, são menos de 5% dos R$ 200 que o cliente gastou.",
    },
    perguntas: [
      {
        pergunta: "Pontos ou selos para uma cafeteria?",
        resposta:
          "Os dois funcionam. Pontos acompanham a conta que varia, como em padaria com almoço e encomenda. Selos são mais simples quando quase todo mundo pede um café e um acompanhamento.",
      },
      {
        pergunta: "O que faço com os cartões de papel que já entreguei?",
        resposta:
          "Você pode passar os carimbos do papel para o cartão digital: dá para ajustar os selos de cada cliente pelo painel.",
      },
    ],
  },
  {
    id: "pousada",
    rotulo: "Pousada",
    casa: "Sua pousada",
    onde: "na minha pousada",
    cores: VERDE,
    pontos: {
      saldo: 1400,
      conta: 600,
      premios: [{ pontos: 1000, nome: "Late check-out" }, { pontos: 2000, nome: "Café especial" }, { pontos: 5000, nome: "Diária" }],
    },
    selos: { feitos: 3, total: 5, premio: "1 diária" },
    resumo: "Cada estadia soma no cartão, para o hóspede lembrar de você na hora de marcar as próximas férias.",
    seo: {
      titulo: "Programa de fidelidade para pousada | Bicuíra Fideliza",
      descricao:
        "Cartão fidelidade digital para pousada: pontos ou selos por estadia, sem aplicativo, com as cores da sua marca e avisos fora de temporada. Primeiro mês grátis.",
    },
    h1: "Programa de fidelidade para pousada",
    abertura:
      "O hóspede lê o QR Code na recepção e leva o cartão da pousada no celular. Cada estadia vira pontos ou um selo. Na baixa temporada, você tem como chamar quem já conhece a casa.",
    usosTitulo: "O hóspede vai embora, o cartão fica",
    usos: [
      {
        titulo: "Pelo valor ou pela estadia",
        texto: "Com pontos, conta o valor da reserva. Com selos, é um por hospedagem, seja de uma noite ou de uma semana.",
      },
      {
        titulo: "Convite na baixa temporada",
        texto: "Mande uma mensagem pelo cartão para os hóspedes que aceitaram receber novidades.",
      },
      {
        titulo: "Contato que é da pousada",
        texto: "O cadastro é feito com você, e não com o site de reservas.",
      },
    ],
    regras: {
      pontos: "R$ 1 vale 1 ponto e a diária sai com 5000. Um prêmio menor no caminho, como o late check-out com 1000, ajuda quem vem uma vez por ano.",
      selos: "Um selo por hospedagem, e com 5 o prêmio é uma diária. Se parece distante para quem vem uma vez por ano, dá para começar com menos selos e um prêmio menor.",
    },
    perguntas: [
      {
        pergunta: "Faz sentido para quem recebe mais turista do que hóspede fixo?",
        resposta:
          "Faz se parte deles pode voltar. Nesse caso, a meta precisa ser curta, para o prêmio não parecer impossível. A gente olha isso com você antes de começar.",
      },
      {
        pergunta: "O hóspede perde o cartão se trocar de celular?",
        resposta: "Não. Ele recupera o cartão informando o celular e o primeiro nome do cadastro.",
      },
    ],
  },
  {
    id: "barbearia",
    rotulo: "Barbearia",
    casa: "Sua barbearia",
    onde: "na minha barbearia",
    cores: ESCURO,
    pontos: {
      saldo: 240,
      conta: 50,
      premios: [{ pontos: 200, nome: "Sobrancelha" }, { pontos: 500, nome: "Barba" }, { pontos: 800, nome: "Corte" }],
    },
    selos: { feitos: 8, total: 10, premio: "1 corte" },
    resumo: "Corte, barba e sobrancelha somam no cartão, e quem passou do tempo de voltar pode receber um lembrete.",
    seo: {
      titulo: "Cartão fidelidade digital para barbearia | Bicuíra Fideliza",
      descricao:
        "Cartão fidelidade para barbearia no celular, sem aplicativo: pontos ou selos a cada visita, prêmio à sua escolha e lembrete para quem sumiu. Primeiro mês grátis.",
    },
    h1: "Cartão fidelidade digital para barbearia",
    abertura:
      "O cliente lê o QR Code na cadeira e junta pontos a cada serviço, ou um selo por corte. Se passar do tempo de voltar, o cartão pode mandar um lembrete.",
    usosTitulo: "Do primeiro corte ao cliente de todo mês",
    usos: [
      {
        titulo: "Lembrete de quem sumiu",
        texto: "Você define quantos dias sem visita contam como sumiço. O aviso vai só para quem aceitou receber novidades.",
      },
      {
        titulo: "Quanto falta para o prêmio",
        texto: "O cliente abre o cartão e vê. Ninguém precisa perguntar, nem procurar o papel na carteira.",
      },
      {
        titulo: "Histórico de visitas",
        texto: "O painel mostra quando cada cliente veio e quantas vezes voltou.",
      },
    ],
    regras: {
      pontos: "R$ 1 vale 1 ponto e a barba sai com 500. Se ela custa R$ 20 para você, o prêmio representa 4% do que o cliente gastou.",
      selos: "10 cortes e o próximo é por conta da casa. Para quem corta todo mês, isso leva quase um ano. Se quiser um prêmio mais perto, dá para começar com 6 cortes e uma barba.",
    },
    perguntas: [
      {
        pergunta: "Dá para usar com mais de um barbeiro?",
        resposta: "Dá. O registro é feito pelo painel da barbearia, no celular, tablet ou computador que fica no balcão.",
      },
      {
        pergunta: "Barba e sobrancelha também contam?",
        resposta:
          "Você decide. Dá para contar um selo por visita, ou usar pontos e deixar cada serviço valer conforme o preço.",
      },
    ],
  },
  {
    id: "salao-de-beleza",
    rotulo: "Salão de beleza",
    casa: "Seu salão",
    onde: "no meu salão",
    cores: CLARO,
    pontos: {
      saldo: 650,
      conta: 120,
      premios: [{ pontos: 400, nome: "Hidratação" }, { pontos: 800, nome: "Escova" }, { pontos: 1500, nome: "Corte" }],
    },
    selos: { feitos: 5, total: 8, premio: "Hidratação" },
    resumo: "Pontos que respeitam a diferença entre uma escova e uma coloração.",
    seo: {
      titulo: "Cartão fidelidade digital para salão de beleza | Bicuíra",
      descricao:
        "Cartão fidelidade para salão de beleza sem aplicativo: cada serviço vira pontos, e a cliente troca por hidratação, escova ou corte. Primeiro mês grátis.",
    },
    h1: "Cartão fidelidade digital para salão de beleza",
    abertura:
      "A cliente lê o QR Code no salão e cada serviço vira pontos no celular dela. Ela escolhe quando trocar e por qual prêmio.",
    usosTitulo: "Da escova rápida à tarde inteira de coloração",
    usos: [
      {
        titulo: "Cada serviço vale o que custa",
        texto: "Uma coloração rende mais pontos que uma escova. Ninguém precisa criar uma regra para cada procedimento.",
      },
      {
        titulo: "Prêmio que apresenta um serviço",
        texto: "Hidratação ou design de sobrancelha como prêmio: a cliente conhece algo que ainda não fez com você.",
      },
      {
        titulo: "Lembrete de retorno",
        texto: "Quem passou do tempo de voltar pode receber uma mensagem, se tiver aceitado as novidades do salão.",
      },
    ],
    regras: {
      pontos: "R$ 1 vale 1 ponto e a hidratação sai com 400. Se o produto custa R$ 16 para você, são 4% do que a cliente gastou, sem contar o tempo de quem atende.",
      selos: "8 visitas com serviço a partir de R$ 80, e o prêmio é a hidratação. Se o produto custa R$ 16 para você, são menos de 3% dos R$ 640 gastos, sem contar o tempo de quem atende.",
    },
    perguntas: [
      {
        pergunta: "Serve para manicure e esmalteria?",
        resposta:
          "Serve. Quando o serviço tem sempre um preço parecido, o cartão de selos costuma ser o mais fácil de explicar.",
      },
      {
        pergunta: "A cliente pode juntar pontos de um produto que comprou?",
        resposta: "Pode. O que conta é o valor que você registra no cartão.",
      },
    ],
  },
];

export const enderecoDo = (s: Segmento) => `/cartao-fidelidade/${s.id}`;

export function linkWhatsApp(segmento?: Segmento) {
  const mensagem = `Olá! Vi o Bicuíra Fideliza e quero saber como fica ${segmento?.onde ?? "na minha casa"}.`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
}

export const DEFINICAO =
  "O Bicuíra Fideliza é um cartão fidelidade digital para negócios que recebem o cliente em pessoa. Ele substitui o cartão de papel: o cliente lê um QR Code, faz o cadastro e acompanha pontos ou selos no navegador do celular, sem baixar aplicativo. O dono registra as visitas e vê, em um painel, quem está voltando.";

export const PASSOS = [
  { titulo: "Ler", texto: "O cliente aponta a câmera para o QR Code na mesa, no balcão ou na recepção." },
  { titulo: "Cadastrar", texto: "Ele põe nome e celular, e o cartão abre na hora, com a sua logo." },
  { titulo: "Juntar", texto: "A cada visita, você registra pelo painel e o cartão dele atualiza." },
  { titulo: "Trocar", texto: "Quando o prêmio libera, o cartão mostra. Você confirma a entrega no caixa." },
];

export const RECURSOS = [
  { icone: "clientes", titulo: "Quem voltou, pelo nome", texto: "Cada cliente aparece com as visitas que fez e os prêmios que já trocou." },
  { icone: "avisos", titulo: "Mensagem pelo cartão", texto: "Prato do dia, evento ou horário novo, para quem aceitou receber novidades." },
  { icone: "cartao", titulo: "A cara da sua casa", texto: "Logo, cores e prêmios são seus. O cartão não parece de outra empresa." },
  { icone: "desfazer", titulo: "Errou, corrige", texto: "Valor digitado errado ou selo a mais tem conserto, e o histórico guarda o que mudou." },
] as const;

export const MES_GRATIS = [
  { quando: "Antes de começar", texto: "Você recebe todos os valores no WhatsApp, para decidir sem surpresa." },
  { quando: "Primeiro mês", texto: "Grátis, com o cartão pronto e a sua equipe usando." },
  { quando: "Depois", texto: "O serviço é pago, com os valores que você já conhece." },
];

export const PAPEL = [
  "Fica na outra carteira, molha ou some",
  "Você não sabe quem são os clientes que voltam",
  "Quem parou de vir some sem você perceber",
  "Qualquer carimbo parecido serve",
  "Mudou o prêmio? Precisa imprimir tudo de novo",
];
export const DIGITAL = [
  "Fica no celular e pode ser recuperado pelo número",
  "Cada cliente aparece com nome e visitas",
  "Um lembrete pode chamar quem sumiu",
  "Só quem tem acesso ao painel registra",
  "Mudou o prêmio? O cartão atualiza",
];

export const PERGUNTAS: Pergunta[] = [
  {
    pergunta: "O que é um cartão fidelidade digital?",
    resposta:
      "É a versão do cartão de carimbos que fica no celular do cliente. Em vez de papel, ele tem uma página com os pontos ou selos que já juntou e os prêmios que pode trocar. Quem registra as visitas é o estabelecimento.",
  },
  {
    pergunta: "O cliente precisa baixar aplicativo?",
    resposta: "Não. O cartão abre no navegador do celular, no iPhone e no Android.",
  },
  {
    pergunta: "Pontos ou selos: qual é melhor?",
    resposta:
      "Os dois servem para qualquer tipo de negócio. Com pontos, cada real gasto conta, e o cliente escolhe entre vários prêmios. Com selos, cada visita vale um, e o prêmio sai quando a cartela completa. Cada casa usa um dos dois, e você escolhe.",
  },
  {
    pergunta: "Quanto custa o Bicuíra Fideliza?",
    resposta:
      "O primeiro mês é grátis. Depois, o serviço é pago, e você recebe todos os valores no WhatsApp antes de começar.",
  },
  {
    pergunta: "Os avisos chegam no celular do cliente?",
    resposta:
      "Chegam para quem autorizar. No Android, a permissão aparece no cadastro. No iPhone, o cliente precisa antes salvar o cartão na tela inicial, e o próprio cartão ensina.",
  },
  {
    pergunta: "Como ficam os dados dos meus clientes?",
    resposta:
      "O cadastro pede só nome e celular, com o aceite do cliente. Pelo próprio cartão, ele pode baixar os dados ou apagar tudo, como prevê a LGPD.",
  },
  {
    pergunta: "O que quer dizer “vagas limitadas por região”?",
    resposta:
      "Que não queremos atender várias casas do mesmo tipo, uma ao lado da outra. A área de cada uma é combinada na conversa.",
  },
];

// ---- /funcionalidades ----

export const FUNCIONALIDADES: { id: string; titulo: string; texto: string; itens: string[] }[] = [
  {
    id: "cadastro",
    titulo: "Cadastro por QR Code",
    texto:
      "Um QR Code serve para todo mundo. Quem é novo cria o cartão com nome e celular. Quem já tem abre o cartão que está guardado no aparelho.",
    itens: ["Sem aplicativo e sem senha", "Cartão recuperado pelo celular e primeiro nome", "Página com a sua logo e as suas cores"],
  },
  {
    id: "pontos",
    titulo: "Programa de pontos",
    texto: "O valor da conta vira pontos, e o cliente escolhe entre vários prêmios. Quando ele troca, o resto do saldo continua no cartão.",
    itens: ["Você escolhe quantos pontos vale cada real", "Lista de prêmios do pequeno ao grande", "O cartão mostra quanto falta para o próximo"],
  },
  {
    id: "selos",
    titulo: "Cartão de selos",
    texto: "O cliente completa a cartela e ganha um prêmio. Você define quantos selos, qual prêmio e o gasto mínimo de cada visita.",
    itens: ["Bom para café, corte e almoço de preço parecido", "Regras diferentes para morador e turista, se quiser", "Pousadas podem contar um selo por hospedagem"],
  },
  {
    id: "caixa",
    titulo: "Registro no caixa",
    texto: "Quem atende lê o QR Code do cartão ou digita o código, confere o nome e registra a visita. Funciona no celular, no tablet e no computador.",
    itens: ["Confirmação extra para valor muito alto", "Correção de visita registrada errado", "Histórico do que foi feito em cada cartão"],
  },
  {
    id: "avisos",
    titulo: "Avisos no cartão e no celular",
    texto:
      "O cartão avisa quando o prêmio libera. Você também pode escrever mensagens para os clientes que aceitaram receber novidades.",
    itens: ["Mensagem na hora ou agendada", "Lembrete para quem está há dias sem voltar", "Limite por semana, para não cansar o cliente"],
  },
  {
    id: "metricas",
    titulo: "Métricas de retorno",
    texto: "O painel mostra quantos clientes se cadastraram, quantos voltaram e quantos estão sumidos. Os números vêm das visitas que você registra.",
    itens: ["Clientes que retornaram e taxa de retorno", "Valor gasto e ticket médio de quem voltou", "Prêmios entregues no período"],
  },
];

export const PERGUNTAS_FUNCIONALIDADES: Pergunta[] = [
  {
    pergunta: "Preciso comprar algum equipamento?",
    resposta: "Não. O painel abre no navegador do celular, tablet ou computador que você já usa. O QR Code é impresso.",
  },
  {
    pergunta: "Funciona junto com o meu sistema de caixa?",
    resposta:
      "Funciona ao lado dele, sem integração. Você fecha a conta como sempre e registra a visita no painel do Fideliza.",
  },
  {
    pergunta: "O que acontece se eu registrar uma visita errada?",
    resposta: "Você corrige o valor ou remove a visita pela ficha do cliente. O histórico guarda a mudança.",
  },
  {
    pergunta: "O cliente consegue se dar selos sozinho?",
    resposta: "Não. Ler o QR Code só cria ou abre o cartão. Pontos e selos entram quando alguém com acesso ao painel registra.",
  },
  {
    pergunta: "E se o cliente trocar de celular?",
    resposta: "Ele lê o QR Code de novo, informa o celular e o primeiro nome do cadastro, e o cartão volta com tudo o que já juntou.",
  },
  {
    pergunta: "Posso usar pontos e selos ao mesmo tempo?",
    resposta: "Cada casa usa um modelo. Assim o cliente entende a regra, e a mesma conta não gera dois prêmios.",
  },
  {
    pergunta: "Qual a diferença entre cartão fidelidade e programa de fidelidade?",
    resposta:
      "O cartão é a parte que o cliente vê. O programa é o conjunto: a regra para juntar, os prêmios, os avisos e o acompanhamento de quem volta. O Bicuíra Fideliza reúne os dois.",
  },
];
