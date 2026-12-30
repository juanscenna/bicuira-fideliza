import "server-only";
import { createSign } from "node:crypto";
import { GoogleAuth } from "google-auth-library";
import { SITE_URL } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { googleConfigurado } from "./config";
import { listaPremios, progresso, regras, statusRecompensa } from "./conteudo";
import type { DadosPass } from "./dados";
import { TEMAS, temaDo } from "@/temas/config";

const API = "https://walletobjects.googleapis.com/walletobjects/v1";

/**
 * Versão do desenho da faixa de selos. A imagem fica em cache por 1 ano (no Google e na Vercel):
 * ao mudar o visual de um tema (`faixa` em src/temas/config.ts), aumente este número.
 */
export const VERSAO_FAIXA = 5;

type ContaServico = { client_email: string; private_key: string };

function conta(): ContaServico {
  return JSON.parse(Buffer.from(process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_BASE64 ?? "", "base64").toString("utf8"));
}

const emissor = () => process.env.GOOGLE_WALLET_ISSUER_ID!;
export const idClasse = (estabelecimentoId: string, issuer = emissor()) => `${issuer}.estab_${estabelecimentoId.replace(/-/g, "")}`;
export const idObjeto = (clienteId: string, issuer = emissor()) => `${issuer}.cliente_${clienteId.replace(/-/g, "")}`;

let auth: GoogleAuth | null = null;
function cliente() {
  auth ??= new GoogleAuth({ credentials: conta(), scopes: ["https://www.googleapis.com/auth/wallet_object.issuer"] });
  return auth;
}

async function chamar<T>(metodo: "GET" | "POST" | "PATCH" | "PUT", caminho: string, corpo?: unknown) {
  const c = await cliente().getClient();
  return c.request<T>({ url: `${API}${caminho}`, method: metodo, data: corpo, validateStatus: () => true });
}

/** Muda quando a escada de prêmios muda (a imagem da barra fica em cache por 1 ano). */
const assinaturaPremios = (d: Pick<DadosPass, "premios">) => assinatura(d.premios.map((p) => `${p.nome}:${p.pontos}`).join("|"));

function assinatura(texto: string) {
  let h = 0;
  for (const c of texto) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

/** Muda a cada publicação no editor; vazio para os temas do código (os endereços deles não mudam). */
const assinaturaVisual = (d: Pick<DadosPass, "visual">) => (d.visual ? `-${assinatura(JSON.stringify(Object.entries(d.visual).sort()))}` : "");

/** O Google mostra no máximo 10 blocos de texto do objeto. */
const MAX_MODULOS = 10;

/**
 * Escada de prêmios nos detalhes: um bloco por prêmio ("50 pontos" / "Cappuccino"), para todos aparecerem sem
 * precisar abrir (o Google recolhe blocos com várias linhas). `outros` = blocos que já ocupam espaço; se não
 * couber um por prêmio, os que sobram vão juntos no último bloco.
 */
export function modulosPremios(d: Pick<DadosPass, "premios">, outros: number) {
  const vagas = MAX_MODULOS - outros;
  if (!d.premios.length) return [{ id: "premios", header: "Prêmios", body: listaPremios(d) }];
  const linha = (p: DadosPass["premios"][number]) => ({ header: `${p.pontos.toLocaleString("pt-BR")} pontos`, body: p.nome });
  const cabem = d.premios.length <= vagas ? d.premios : d.premios.slice(0, vagas - 1);
  const resto = d.premios.slice(cabem.length);
  return [
    ...cabem.map((p, i) => ({ id: `premio_${i + 1}`, ...linha(p) })),
    ...(resto.length ? [{ id: "premios_mais", header: "Mais prêmios", body: listaPremios({ premios: resto }) }] : []),
  ];
}

/** Loyalty Class: uma por estabelecimento (nome, logo e cor). */
export function montarClasse(d: DadosPass, issuer = emissor()) {
  // logo quadrada, centralizada para o recorte em círculo do Google (sem logo: ícone gerado com a inicial)
  const logo = d.logoUrl ? `${SITE_URL}/api/wallet/logo/${d.slug}.png?v=${VERSAO_FAIXA}${assinaturaVisual(d)}` : `${SITE_URL}/${d.slug}/icone/512${d.visual ? `?v=${assinaturaVisual(d).slice(1)}` : ""}`;
  return {
    id: idClasse(d.estabelecimentoId, issuer),
    // o Google mostra os dois no topo: nome do estabelecimento + tipo de cartão (curto, para não ser cortado e
    // não repetir o nome duas vezes)
    issuerName: d.estabelecimento,
    programName: d.tituloWallet ?? (d.modelo === "pontos" ? "Cartão de pontos" : "Cartão fidelidade"),
    programLogo: { sourceUri: { uri: logo }, contentDescription: { defaultValue: { language: "pt-BR", value: d.estabelecimento } } },
    hexBackgroundColor: d.corPrimaria,
    reviewStatus: "UNDER_REVIEW",
    countryCode: "BR",
    multipleDevicesAndHoldersAllowedStatus: "ONE_USER_ALL_DEVICES",
  };
}

/** Loyalty Object: um por cliente. */
export function montarObjeto(d: DadosPass, issuer = emissor()) {
  const tema = TEMAS[temaDo(d.slug)];
  const instagram = tema.wallet?.instagram;
  return {
    id: idObjeto(d.clienteId, issuer),
    classId: idClasse(d.estabelecimentoId, issuer),
    state: "ACTIVE",
    accountId: d.codigo,
    accountName: d.nome,
    // na frente só valores curtos (o Google corta textos longos); quanto falta e a recompensa vão na faixa de selos
    ...(d.modelo === "pontos"
      ? {
          // sem o saldo nativo do Google (aparecia pequeno embaixo do QR): o saldo fica só na imagem, em destaque
          // faixa vira a barra até o próximo prêmio (/api/wallet/pontos); a URL muda a cada saldo e a cada mudança na escada
          heroImage: {
            sourceUri: { uri: `${SITE_URL}/api/wallet/pontos/${d.slug}/${d.saldo}.png?v=${VERSAO_FAIXA}-${assinaturaPremios(d)}${assinaturaVisual(d)}` },
            contentDescription: { defaultValue: { language: "pt-BR", value: `${d.saldo} pontos. ${statusRecompensa(d)}` } },
          },
        }
      : {
          loyaltyPoints: { label: "Selos", balance: { string: progresso(d) } },
          // faixa com os selos (visual do cartão web, `faixa` do tema), gerada em /api/wallet/selos; a URL muda a cada selo
          heroImage: {
            sourceUri: { uri: `${SITE_URL}/api/wallet/selos/${d.slug}/${d.carimbos}-${d.meta}-${d.plano}.png?v=${VERSAO_FAIXA}-${assinatura(d.recompensa)}${assinaturaVisual(d)}` },
            contentDescription: { defaultValue: { language: "pt-BR", value: `${d.carimbos} de ${d.meta} selos. ${statusRecompensa(d)}` } },
          },
        }),
    hexBackgroundColor: d.corPrimaria,
    barcode: { type: "QR_CODE", value: d.codigo, alternateText: d.codigo },
    textModulesData: [
      // o último recado do restaurante fica no topo dos detalhes (sem precisar abrir a aba de mensagens)
      ...(d.mensagem ? [{ id: "recado", header: `Recado · ${d.estabelecimento}`, body: d.mensagem }] : []),
      // texto completo, sem cortes, nos detalhes
      { id: "recompensa", header: d.modelo === "pontos" ? "Próximo prêmio" : "Sua recompensa", body: statusRecompensa(d) },
      ...(d.modelo === "pontos" ? modulosPremios(d, d.mensagem ? 4 : 3) : []),
      { id: "regras", header: "Como funciona", body: regras(d) },
      { id: "bicuira", header: "Tecnologia", body: "por Bicuíra Digital" },
    ],
    // o PUT substitui o objeto inteiro: a mensagem atual vai junto para não sumir da aba de mensagens
    ...(d.mensagem ? { messages: [{ id: "recado", header: d.estabelecimento, body: d.mensagem, messageType: "TEXT" }] } : {}),
    linksModuleData: {
      uris: [
        { id: "cartao", uri: d.urlCartao, description: "Cartão no navegador" },
        ...(instagram ? [{ id: "instagram", uri: `https://instagram.com/${instagram}`, description: `Instagram @${instagram}` }] : []),
        { id: "privacidade", uri: d.urlPrivacidade, description: "Política de privacidade" },
      ],
    },
  };
}

/** Resposta do Google, para mostrar no admin quando algo falha. */
export type ResultadoGoogle = { ok: true } | { ok: false; status: number; erro: string };

function erroGoogle(status: number, dados: unknown): ResultadoGoogle {
  const msg = (dados as { error?: { message?: string } } | undefined)?.error?.message ?? JSON.stringify(dados).slice(0, 300);
  return { ok: false, status, erro: msg };
}

/** Cria a classe do estabelecimento se ainda não existir; senão, atualiza nome/logo/cor. */
async function garantirClasse(d: DadosPass): Promise<ResultadoGoogle> {
  const classe = montarClasse(d);
  const r = await chamar("GET", `/loyaltyClass/${encodeURIComponent(classe.id)}`);
  if (r.status === 404) {
    const novo = await chamar("POST", "/loyaltyClass", classe);
    if (novo.status >= 300) throw new Error(`Google Wallet: classe ${novo.status} ${JSON.stringify(novo.data)}`);
    return { ok: true };
  }
  if (r.status >= 300) throw new Error(`Google Wallet: classe ${r.status}`);
  // o Google exige reviewStatus UNDER_REVIEW (ou DRAFT) também na atualização: sem ele a mudança é recusada e
  // a cor, a logo e o nome do cartão ficavam como na criação
  const r2 = await chamar("PATCH", `/loyaltyClass/${encodeURIComponent(classe.id)}`, classe);
  if (r2.status < 300) return { ok: true };
  console.error("[wallet:google] atualizar classe", r2.status, JSON.stringify(r2.data));
  return erroGoogle(r2.status, r2.data);
}

/** Atualiza o nome, a logo, a cor e o título do cartão (classe) de um estabelecimento no Google Wallet. */
export async function atualizarClasseGoogle(d: DadosPass): Promise<ResultadoGoogle> {
  if (!googleConfigurado()) return { ok: false, status: 0, erro: "Google Wallet não configurado (variáveis de ambiente)." };
  return garantirClasse(d);
}

function base64url(dados: string | Buffer) {
  return Buffer.from(dados).toString("base64url");
}

/** Classes já atualizadas por este servidor (conteúdo + hora): o link de salvar não repete a chamada ao Google à toa. */
const classesEmDia = new Map<string, { conteudo: string; ate: number }>();

async function garantirClasseEmDia(d: DadosPass): Promise<ResultadoGoogle> {
  const conteudo = JSON.stringify(montarClasse(d));
  const feita = classesEmDia.get(d.estabelecimentoId);
  if (feita && feita.conteudo === conteudo && feita.ate > Date.now()) return { ok: true };
  const r = await garantirClasse(d);
  if (r.ok) classesEmDia.set(d.estabelecimentoId, { conteudo, ate: Date.now() + 10 * 60_000 });
  return r;
}

/** Link "Salvar no Google Wallet": JWT assinado pela conta de serviço, com o objeto completo dentro. */
export async function linkSalvarGoogle(d: DadosPass) {
  const classe = await garantirClasseEmDia(d);
  if (!classe.ok) console.error("[wallet:google] classe não atualizada", classe.status, classe.erro);
  const c = conta();
  const objeto = montarObjeto(d);
  const cabecalho = { alg: "RS256", typ: "JWT" };
  const corpo = {
    iss: c.client_email,
    aud: "google",
    typ: "savetowallet",
    iat: Math.floor(Date.now() / 1000),
    origins: [SITE_URL],
    payload: { loyaltyObjects: [objeto] },
  };
  const conteudo = `${base64url(JSON.stringify(cabecalho))}.${base64url(JSON.stringify(corpo))}`;
  const assinatura = createSign("RSA-SHA256").update(conteudo).sign(c.private_key);
  await supabaseAdmin().from("passes").update({ google_object_id: objeto.id }).eq("cliente_id", d.clienteId);
  return `https://pay.google.com/gp/v/save/${conteudo}.${base64url(assinatura)}`;
}

/** Atualiza o objeto do cliente (só se ele já salvou o cartão no Google Wallet). */
export async function atualizarObjetoGoogle(d: DadosPass): Promise<ResultadoGoogle | null> {
  if (!d.googleObjectId) return null;
  if (!googleConfigurado()) {
    console.info(`[wallet:google] modo de teste: atualização do objeto ${d.googleObjectId} registrada`);
    return null;
  }
  // PUT substitui o objeto inteiro (um campo que deixou de existir também some do cartão)
  const r = await chamar("PUT", `/loyaltyObject/${encodeURIComponent(d.googleObjectId)}`, montarObjeto(d));
  if (r.status < 300) return { ok: true };
  if (r.status === 404) return null; // o cliente tirou o cartão do Wallet
  console.error("[wallet:google] atualizar", r.status, JSON.stringify(r.data));
  return erroGoogle(r.status, r.data);
}

/**
 * Mensagem no cartão. Com notificar=true usa TEXT_AND_NOTIFY (o Google limita a 3 por cartão a cada 24 h);
 * se o limite estourar, a mensagem entra sem notificação.
 */
export async function mensagemGoogle(d: DadosPass, texto: string, notificar: boolean): Promise<"notificado" | "sem_notificacao" | "nao_salvo" | "modo_teste" | "erro"> {
  if (!d.googleObjectId) return "nao_salvo";
  if (!googleConfigurado()) {
    console.info(`[wallet:google] modo de teste: mensagem para ${d.googleObjectId}: ${texto}`);
    return "modo_teste";
  }
  const enviar = (tipo: "TEXT" | "TEXT_AND_NOTIFY") =>
    chamar("POST", `/loyaltyObject/${encodeURIComponent(d.googleObjectId!)}/addMessage`, {
      message: { id: `msg_${Date.now()}`, header: d.estabelecimento, body: texto, messageType: tipo },
    });
  if (notificar) {
    const r = await enviar("TEXT_AND_NOTIFY");
    if (r.status < 300) {
      await atualizarObjetoGoogle(d); // recado também no topo dos detalhes
      return "notificado";
    }
    if (r.status === 404) return "nao_salvo";
    if (r.status !== 429 && !/quota/i.test(JSON.stringify(r.data))) {
      console.error("[wallet:google] mensagem", r.status, JSON.stringify(r.data));
      return "erro";
    }
  }
  const r = await enviar("TEXT");
  if (r.status < 300) await atualizarObjetoGoogle(d);
  return r.status < 300 ? "sem_notificacao" : r.status === 404 ? "nao_salvo" : "erro";
}

/**
 * Cliente apagado: encerra o cartão no Google Wallet (o Google não deixa apagar pelo sistema; o cartão
 * vai para "expirados" no celular, sem nome nem selos). Sem credenciais, só registra.
 */
export async function encerrarObjetoGoogle(objetoId: string) {
  if (!googleConfigurado()) {
    console.info(`[wallet:google] modo de teste: encerrar ${objetoId}`);
    return;
  }
  const r = await chamar("PATCH", `/loyaltyObject/${encodeURIComponent(objetoId)}`, {
    state: "EXPIRED",
    accountName: "Cartão apagado",
    loyaltyPoints: { label: "Selos", balance: { string: "-" } },
    textModulesData: [{ id: "apagado", header: "Cartão apagado", body: "Este cartão foi apagado e não vale mais. Pode removê-lo do Wallet." }],
    messages: [],
  });
  if (r.status >= 300 && r.status !== 404) console.error("[wallet:google] encerrar", r.status, JSON.stringify(r.data));
}
