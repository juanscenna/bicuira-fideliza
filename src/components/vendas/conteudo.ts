// Textos e exemplos das páginas de vendas (/ e /funcionalidades). Mude os textos só aqui.
// Com o cadastro aberto, aberto.ts troca o que muda (preços, criar conta).
// Regras: sem preço aqui, sem casas reais por enquanto, sem prometer resultado e sem citar o que ainda não
// existe (cashback, validade dos pontos). Os cartões são ilustrações com prêmios de exemplo.

const WHATSAPP = "554896131754"; // DDI + DDD + número, só números
export const INSTAGRAM = { nome: "@bicuiradigital", url: "https://www.instagram.com/bicuiradigital/" };

export type Modelo = "pontos" | "selos";
export type ExemploPontos = { saldo: number; conta: number; premios: { pontos: number; nome: string }[] };
export type ExemploSelos = { feitos: number; total: number; premio: string };

export type Pergunta = { pergunta: string; resposta: string };

export type Segmento = {
  id: string;
  rotulo: string;
  /** nome que cabe no botão da prévia */
  curto: string;
  /** palavra que o título escreve depois de "Cartão fidelidade digital para" */
  palavra: string;
  /** nome fictício no cartão */
  casa: string;
  cores: { fundo: string; texto: string; destaque: string; sobreDestaque: string };
  /** todo tipo mostra os dois modelos; a página sempre abre em pontos (pedido do Juan) */
  pontos: ExemploPontos;
  selos: ExemploSelos;
  /** usado no /llms.txt */
  resumo: string;
};

const COR = { restinga: "#25433D", areia: "#F2EBDD", carvao: "#292A29", lima: "#B4CD64" };
const VERDE = { fundo: COR.restinga, texto: COR.areia, destaque: COR.lima, sobreDestaque: COR.carvao };
const ESCURO = { fundo: COR.carvao, texto: COR.areia, destaque: COR.lima, sobreDestaque: COR.carvao };
const CLARO = { fundo: COR.areia, texto: COR.carvao, destaque: COR.restinga, sobreDestaque: COR.areia };

export const SEGMENTOS: Segmento[] = [
  {
    id: "restaurante",
    rotulo: "Restaurante",
    curto: "Restaurante",
    palavra: "restaurante",
    casa: "Seu restaurante",
    cores: VERDE,
    pontos: {
      saldo: 240,
      conta: 60,
      premios: [{ pontos: 100, nome: "Refrigerante" }, { pontos: 300, nome: "Sobremesa" }, { pontos: 1000, nome: "Prato da casa" }],
    },
    selos: { feitos: 7, total: 10, premio: "Prato da casa" },
    resumo: "Cada real da conta vira ponto, e o cliente escolhe entre a sobremesa agora ou o prato mais à frente.",
  },
  {
    id: "bar",
    rotulo: "Bar",
    curto: "Bar",
    palavra: "bar",
    casa: "Seu bar",
    cores: ESCURO,
    pontos: {
      saldo: 420,
      conta: 80,
      premios: [{ pontos: 200, nome: "Bebida sem álcool" }, { pontos: 500, nome: "Porção de fritas" }, { pontos: 1000, nome: "Hambúrguer" }],
    },
    selos: { feitos: 6, total: 10, premio: "Porção de fritas" },
    resumo: "Pontos pela conta da noite, e uma mensagem no cartão quando tem música ou evento.",
  },
  {
    id: "cafeteria",
    rotulo: "Cafeteria e padaria",
    curto: "Cafeteria",
    palavra: "cafeteria",
    casa: "Seu café",
    cores: CLARO,
    pontos: {
      saldo: 180,
      conta: 30,
      premios: [{ pontos: 150, nome: "Café" }, { pontos: 300, nome: "Café com bolo" }, { pontos: 600, nome: "Café da manhã" }],
    },
    selos: { feitos: 7, total: 10, premio: "Café com bolo" },
    resumo: "O café de todo dia vira pontos ou selos, sem papel para perder e com o nome de quem sempre volta.",
  },
  {
    id: "pousada",
    rotulo: "Pousada",
    curto: "Pousada",
    palavra: "pousada",
    casa: "Sua pousada",
    cores: VERDE,
    pontos: {
      saldo: 1400,
      conta: 600,
      premios: [{ pontos: 1000, nome: "Late check-out" }, { pontos: 2000, nome: "Café especial" }, { pontos: 5000, nome: "Diária" }],
    },
    selos: { feitos: 3, total: 5, premio: "1 diária" },
    resumo: "Cada estadia soma no cartão, para o hóspede lembrar de você na hora de marcar as próximas férias.",
  },
  {
    id: "barbearia",
    rotulo: "Barbearia",
    curto: "Barbearia",
    palavra: "barbearia",
    casa: "Sua barbearia",
    cores: ESCURO,
    pontos: {
      saldo: 240,
      conta: 50,
      premios: [{ pontos: 200, nome: "Sobrancelha" }, { pontos: 500, nome: "Barba" }, { pontos: 800, nome: "Corte" }],
    },
    selos: { feitos: 8, total: 10, premio: "1 corte" },
    resumo: "Corte, barba e sobrancelha somam no cartão, e quem passou do tempo de voltar pode receber um lembrete.",
  },
  {
    id: "salao-de-beleza",
    rotulo: "Salão de beleza",
    curto: "Salão",
    palavra: "salão de beleza",
    casa: "Seu salão",
    cores: CLARO,
    pontos: {
      saldo: 650,
      conta: 120,
      premios: [{ pontos: 400, nome: "Hidratação" }, { pontos: 800, nome: "Escova" }, { pontos: 1500, nome: "Corte" }],
    },
    selos: { feitos: 5, total: 8, premio: "Hidratação" },
    resumo: "Pontos que respeitam a diferença entre uma escova e uma coloração.",
  },
];

/** onde o título para, depois de escrever todos os tipos */
export const FRASE_FINAL = "qualquer negócio";

/** abas do menu; o botão de conversão fica ao lado */
export const ABAS = [
  { nome: "Início", href: "/" },
  { nome: "Funcionalidades", href: "/funcionalidades" },
  { nome: "Como funciona", href: "/como-funciona" },
];

/** Cada botão abre a conversa com a sua própria mensagem, para o Juan saber o que a pessoa quer. */
export const linkWhatsApp = (mensagem = "Olá! Vi o Bicuíra Fideliza e quero saber como fica no meu negócio.") =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;

/** "Seu bar" → "no meu bar"; "Sua pousada" → "na minha pousada" */
export const noMeuNegocio = (s: Segmento) => s.casa.replace(/^Seu/, "no meu").replace(/^Sua/, "na minha");

export const DEFINICAO =
  "O Bicuíra Fideliza é um cartão fidelidade digital para negócios que recebem o cliente em pessoa. Ele substitui o cartão de papel: o cliente lê um QR Code, faz o cadastro e acompanha pontos ou selos no navegador do celular, sem baixar aplicativo. O dono registra as visitas e vê, em um painel, quem está voltando.";

export const PASSOS = [
  { titulo: "Ler", texto: "O cliente aponta a câmera para o QR Code na mesa, no balcão ou na recepção." },
  { titulo: "Cadastrar", texto: "Ele põe nome e celular, e o cartão abre na hora, com a sua logo." },
  { titulo: "Juntar", texto: "A cada visita, você registra pelo painel e o cartão dele atualiza." },
  { titulo: "Trocar", texto: "Quando o prêmio libera, o cartão mostra. Você confirma a entrega no caixa." },
];

export const RECURSOS = [
  { titulo: "Painel de métricas", texto: "Quantos clientes voltaram, a taxa de retorno e quanto gastam, em média, quando voltam." },
  { titulo: "Chame quem sumiu", texto: "O painel separa quem está há dias sem vir. Você escreve, e a mensagem vai para quem aceitou receber novidades." },
  { titulo: "Quem voltou, pelo nome", texto: "Cada cliente aparece com as visitas que fez e os prêmios que já trocou." },
  { titulo: "A cara da sua casa", texto: "Logo, cores e prêmios são seus. O cartão não parece de outra empresa." },
];

export const MES_GRATIS = [
  { quando: "Antes de começar", texto: "Você recebe todos os valores no WhatsApp, para decidir sem surpresa." },
  { quando: "Primeiro mês", texto: "Grátis, com o cartão pronto e a sua equipe usando." },
  { quando: "Depois", texto: "O serviço é pago, com os valores que você já conhece." },
];

export const COMECAR = [
  { titulo: "Conversar", texto: "Você conta como é o seu negócio e recebe todos os valores pelo WhatsApp." },
  { titulo: "Escolher", texto: "Pontos ou selos, os prêmios e a regra para juntar. A gente ajuda a decidir." },
  { titulo: "Montar", texto: "A Bicuíra prepara o cartão com a sua marca, o QR Code e o painel." },
  { titulo: "Usar", texto: "A equipe aprende a registrar as visitas, e o mês grátis começa." },
];

export const VOCE_MANDA = ["A logo e as cores da casa", "Os prêmios que quer dar", "Quem da equipe vai registrar as visitas"];
export const VOCE_RECEBE = [
  "Cartão digital com a sua marca",
  "QR Code para imprimir e pôr na mesa ou no balcão",
  "Painel para registrar visitas e ver quem volta",
  "Explicação para a equipe usar no dia a dia",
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
    pergunta: "Serve para o meu tipo de negócio?",
    resposta:
      "Serve para quem recebe o cliente em pessoa e quer que ele volte: restaurante, bar, cafeteria, padaria, pousada, barbearia, salão de beleza, manicure. Os prêmios e a conta são montados com você.",
  },
  {
    pergunta: "O que faço com os cartões de papel que já entreguei?",
    resposta:
      "Você pode passar os carimbos do papel para o cartão digital: dá para ajustar o saldo de cada cliente pelo painel.",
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

const [O_QUE_E, APLICATIVO, MODELO, SERVE, PAPEL_ANTIGO, CUSTO, AVISOS, DADOS, VAGAS] = PERGUNTAS;

/** Só as dúvidas de quem está chegando; as outras ficam em /como-funciona. */
export const PERGUNTAS_INICIO: Pergunta[] = [APLICATIVO, MODELO, PAPEL_ANTIGO, CUSTO, AVISOS];

// ---- /como-funciona ----

export const PERGUNTAS_COMO_FUNCIONA: Pergunta[] = [
  O_QUE_E,
  SERVE,
  { ...CUSTO, pergunta: "Quanto custa depois do mês grátis?" },
  {
    pergunta: "O que preciso ter para começar?",
    resposta:
      "A logo, as cores e uma ideia dos prêmios. Para registrar as visitas, basta um celular, tablet ou computador com internet.",
  },
  {
    pergunta: "Preciso saber se quero pontos ou selos?",
    resposta: "Não. Você conta como os seus clientes compram, e a gente ajuda a escolher na conversa.",
  },
  {
    pergunta: "Posso testar com os meus clientes?",
    resposta: "Pode. No primeiro mês, eles já se cadastram pelo QR Code, juntam pontos ou selos e trocam por prêmios.",
  },
  DADOS,
  VAGAS,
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
