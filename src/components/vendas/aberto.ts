// Textos das páginas de vendas com o cadastro aberto (CADASTRO_ABERTO). Fechado, valem os de conteudo.ts.
// Preços e limites saem de lib/dominio/planos.ts, para o site nunca anunciar outro valor.
import { LIMITE_CLIENTES, PRECO_MENSAL } from "@/lib/dominio/planos";
import { ABAS, PERGUNTAS, type Pergunta } from "./conteudo";

export const ABAS_ABERTO = [...ABAS, { nome: "Planos", href: "/#planos" }];

const PRECOS = `O Essencial custa ${PRECO_MENSAL.essencial} por mês, e o Profissional, ${PRECO_MENSAL.profissional}. Não há taxa para começar nem porcentagem das suas vendas.`;

const RESPOSTAS: Record<string, string> = {
  "Quanto custa o Bicuíra Fideliza?": `Há um plano grátis, com até ${LIMITE_CLIENTES.gratis} clientes ativos. ${PRECOS} Toda conta começa com 30 dias do Profissional, sem cartão de crédito.`,
  "Quanto custa depois do mês grátis?": `Você escolhe. ${PRECOS} Se não escolher nenhum, a conta passa para o plano grátis, sem cobrança.`,
  "Serve para o meu tipo de negócio?":
    "Serve para quem recebe o cliente em pessoa e quer que ele volte: restaurante, bar, cafeteria, padaria, pousada, barbearia, salão de beleza, manicure. Quem escolhe os prêmios e a regra é você.",
  "Os avisos chegam no celular do cliente?":
    "Chegam para quem autorizar, nos planos pagos. No Android, a permissão aparece no cadastro. No iPhone, o cliente precisa antes salvar o cartão na tela inicial, e o próprio cartão ensina.",
  "Preciso saber se quero pontos ou selos?":
    "Você escolhe quando monta o cartão, e a prévia da página inicial mostra os dois. Depois que os clientes começam a juntar, a troca é feita com a nossa ajuda.",
};
const SAI = "O que quer dizer “vagas limitadas por região”?";

export const perguntasAbertas = (lista: Pergunta[]): Pergunta[] =>
  lista.filter((p) => p.pergunta !== SAI).map((p) => ({ ...p, resposta: RESPOSTAS[p.pergunta] ?? p.resposta }));

export const CANCELAR: Pergunta = {
  pergunta: "Posso cancelar quando quiser?",
  resposta: "Pode, pelo painel. O plano vale até o fim do que você já pagou, e depois a conta passa para o grátis. Nada é apagado.",
};

export const COMECAR_ABERTO = [
  { titulo: "Criar a conta", texto: "E-mail, senha e o nome da casa. Sem cartão de crédito." },
  { titulo: "Montar", texto: "Você escolhe pontos ou selos, os prêmios, a logo e as cores, e vê o cartão na tela." },
  { titulo: "Imprimir", texto: "O QR Code sai do painel, para pôr na mesa ou no balcão." },
  { titulo: "Usar", texto: "Você registra as visitas, e o cartão de cada cliente atualiza." },
];

/** O que a Bicuíra entrega quando cria o cartão (docs/PLANOS-SAAS.md, seção 2). */
export const CRIACAO = [
  "Visual feito só para a sua casa",
  "Prêmios e regras configurados",
  "Placa com QR Code para a mesa ou o balcão",
  "Até 2 rodadas de ajustes",
];

/** Em que plano está cada funcionalidade que não vem em todos. */
export const PLANO_DO_RECURSO: Record<string, string> = {
  selos: "Morador, turista e pousadas: no Profissional.",
  avisos: "Aviso de prêmio: a partir do Essencial. Mensagens e lembretes: no Profissional.",
  metricas: "Resumo do mês: a partir do Essencial. Quem voltou e quem sumiu: no Profissional.",
};

export const conhecidas = [...Object.keys(RESPOSTAS), SAI];
export const PERGUNTAS_ABERTO = [...perguntasAbertas(PERGUNTAS), CANCELAR];
