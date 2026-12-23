// Textos e exemplos da página de vendas (/). Para mudar um texto ou contato, altere só este arquivo.
// Regras: sem preço na página, sem casas reais por enquanto, sem prometer resultado e sem citar o que
// ainda não existe (cashback, validade dos pontos). Os cartões são ilustrações com prêmios de exemplo.

const WHATSAPP = "554896131754"; // DDI + DDD + número, só números
export const INSTAGRAM = { nome: "@bicuiradigital", url: "https://www.instagram.com/bicuiradigital/" };

type CartaoSelos = { modelo: "selos"; feitos: number; total: number; premio: string };
type CartaoPontos = { modelo: "pontos"; saldo: number; premios: { pontos: number; nome: string }[] };

export type Tipo = {
  id: string;
  /** texto do botão de escolha */
  rotulo: string;
  /** nome fictício no cartão */
  casa: string;
  /** entra na mensagem do WhatsApp: "quero ver como fica …" */
  onde: string;
  /** cores do cartão de exemplo: fundo, texto e destaque */
  cores: { fundo: string; texto: string; destaque: string; sobreDestaque: string };
  cartao: CartaoSelos | CartaoPontos;
};

const COR = { restinga: "#25433D", areia: "#F2EBDD", carvao: "#292A29", lima: "#B4CD64" };
const VERDE = { fundo: COR.restinga, texto: COR.areia, destaque: COR.lima, sobreDestaque: COR.carvao };
const ESCURO = { fundo: COR.carvao, texto: COR.areia, destaque: COR.lima, sobreDestaque: COR.carvao };
const CLARO = { fundo: COR.areia, texto: COR.carvao, destaque: COR.restinga, sobreDestaque: COR.areia };

// O link de cada vídeo pode abrir já no tipo certo: bicuirafideliza.com.br/?tipo=barbearia
export const TIPOS: [Tipo, ...Tipo[]] = [
  {
    id: "restaurante",
    rotulo: "Restaurante",
    casa: "Seu restaurante",
    onde: "no meu restaurante",
    cores: VERDE,
    cartao: {
      modelo: "pontos",
      saldo: 240,
      premios: [
        { pontos: 100, nome: "Refrigerante" },
        { pontos: 300, nome: "Sobremesa" },
        { pontos: 1000, nome: "Prato da casa" },
      ],
    },
  },
  {
    id: "bar",
    rotulo: "Bar",
    casa: "Seu bar",
    onde: "no meu bar",
    cores: ESCURO,
    cartao: {
      modelo: "pontos",
      saldo: 420,
      premios: [
        { pontos: 200, nome: "Bebida da casa" },
        { pontos: 500, nome: "Porção de fritas" },
        { pontos: 1000, nome: "Hambúrguer" },
      ],
    },
  },
  {
    id: "cafe",
    rotulo: "Café ou padaria",
    casa: "Seu café",
    onde: "no meu café",
    cores: CLARO,
    cartao: { modelo: "selos", feitos: 7, total: 10, premio: "1 café com bolo" },
  },
  {
    id: "pousada",
    rotulo: "Pousada",
    casa: "Sua pousada",
    onde: "na minha pousada",
    cores: VERDE,
    cartao: { modelo: "selos", feitos: 3, total: 5, premio: "1 diária" },
  },
  {
    id: "barbearia",
    rotulo: "Barbearia",
    casa: "Sua barbearia",
    onde: "na minha barbearia",
    cores: ESCURO,
    cartao: { modelo: "selos", feitos: 8, total: 10, premio: "1 corte" },
  },
  {
    id: "salao",
    rotulo: "Salão de beleza",
    casa: "Seu salão",
    onde: "no meu salão",
    cores: CLARO,
    cartao: {
      modelo: "pontos",
      saldo: 650,
      premios: [
        { pontos: 400, nome: "Hidratação" },
        { pontos: 800, nome: "Escova" },
        { pontos: 1500, nome: "Corte" },
      ],
    },
  },
];

/** Tipo pedido no endereço (?tipo=…); qualquer outro valor cai no primeiro. */
export function tipoDoEndereco(valor: string | string[] | undefined): Tipo {
  return TIPOS.find((t) => t.id === valor) ?? TIPOS[0];
}

export function linkWhatsApp(tipo: Tipo) {
  const mensagem = `Olá! Vi o Bicuíra Fideliza e quero saber como fica ${tipo.onde}.`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
}

export const PASSOS = [
  {
    titulo: "O cliente lê o QR Code",
    texto: "Na mesa, no balcão ou na recepção. Põe nome e celular, e o cartão abre na hora.",
  },
  {
    titulo: "Você registra a visita",
    texto: "Pelo celular, tablet ou computador do caixa. Errou? Dá para desfazer.",
  },
  {
    titulo: "Ele acompanha e troca",
    texto: "O cartão mostra quanto falta para o prêmio. Quando libera, é só pedir no caixa.",
  },
];

export const PAINEL = [
  { titulo: "Quem voltou", texto: "Cada cliente com nome, visitas e o que já trocou." },
  { titulo: "Quem sumiu", texto: "Um aviso automático de saudade para quem aceitou receber suas novidades." },
  { titulo: "O que você quer contar", texto: "Prato do dia, evento, horário novo: a mensagem chega pelo cartão." },
];

export const PERGUNTAS = [
  {
    pergunta: "Quanto custa?",
    resposta:
      "O primeiro mês é grátis. Depois, o serviço é pago, e você recebe todos os valores no WhatsApp antes de começar.",
  },
  {
    pergunta: "O cliente precisa baixar aplicativo?",
    resposta: "Não. O cartão é uma página que abre no navegador do celular, no iPhone e no Android.",
  },
  {
    pergunta: "Já uso cartão de papel. O que muda?",
    resposta:
      "O cliente não esquece o cartão em casa, e você passa a saber quem são as pessoas que voltam. No papel, essa informação vai embora no bolso de cada um.",
  },
  {
    pergunta: "Selos ou pontos: qual eu escolho?",
    resposta:
      "Selos combinam com quem vem sempre e gasta parecido. Pontos combinam com conta que varia, porque cada real gasto conta. A gente decide junto, olhando para o seu movimento.",
  },
  {
    pergunta: "Os avisos chegam no celular do cliente?",
    resposta:
      "Chegam para quem autorizar. No Android, a permissão aparece no cadastro. No iPhone, o cliente precisa antes salvar o cartão na tela inicial, e o próprio cartão ensina.",
  },
  {
    pergunta: "O que quer dizer “vagas limitadas por região”?",
    resposta:
      "Que não atendemos várias casas do mesmo tipo, uma ao lado da outra. A área de cada uma é combinada na conversa.",
  },
];
