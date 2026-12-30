// Visual montado pelo dono no editor (/painel/cartao): poucas escolhas, e daqui saem todas as cores do cartão,
// sempre com contraste suficiente. Usado no servidor e no navegador.
import { contraste, textoSobre } from "@/lib/tema";
import type { FaixaWallet } from "../config";

export const MODELOS = ["limpo", "escuro", "praia", "cafe"] as const;
export type ModeloVisual = (typeof MODELOS)[number];

export const ICONES_SELO = [
  "estrela", "cafe", "prato", "pizza", "hamburguer", "peixe", "cerveja", "drinque", "sorvete", "pao", "bolo",
  "onda", "sol", "palmeira", "cama", "folha", "coracao", "tesoura",
] as const;
export type IconeSelo = (typeof ICONES_SELO)[number];

export type Visual = {
  modelo: ModeloVisual;
  /** cor principal da casa */
  cor: string;
  /** segunda cor; null = a mesma da principal */
  destaque: string | null;
  icone: IconeSelo;
  /** arquivo no bucket "logos" (sempre `<id do estabelecimento>/<nome>.png`) */
  logo: string | null;
  /** selo desenhado para a casa (Profissional); com ele, o ícone não aparece */
  selo: string | null;
  /** foto no topo do cartão (Profissional), .jpg no mesmo bucket */
  foto: string | null;
};

export type PlanoSaas = "gratis" | "essencial" | "profissional";
/** Plano que vale agora: durante o teste, o Profissional. `null` = acordo antigo, sem limites. */
export const planoAtual = (e: { plano: string | null; teste_ate: string | null }, agora = Date.now()): PlanoSaas | null =>
  e.plano && e.teste_ate && Date.parse(e.teste_ate) > agora ? "profissional" : (e.plano as PlanoSaas | null);
export const NOME_PLANO: Record<PlanoSaas, string> = { gratis: "Grátis", essencial: "Essencial", profissional: "Profissional" };

export const NOMES_MODELO: Record<ModeloVisual, { nome: string; descricao: string }> = {
  limpo: { nome: "Limpo", descricao: "Claro, com a logo em destaque" },
  escuro: { nome: "Escuro", descricao: "Fundo escuro e números grandes" },
  praia: { nome: "Praia", descricao: "Sol, mar e areia" },
  cafe: { nome: "Café", descricao: "Papel e carimbo de tinta" },
};

/** Cores de partida de cada modelo (o dono troca depois). */
export const CORES_INICIAIS: Record<ModeloVisual, { cor: string; destaque: string }> = {
  limpo: { cor: "#1F6F5C", destaque: "#1F6F5C" },
  escuro: { cor: "#F2B632", destaque: "#F2B632" },
  praia: { cor: "#0F6E8C", destaque: "#F08A3C" },
  cafe: { cor: "#7A3E22", destaque: "#7A3E22" },
};

/** Ícone sugerido pelo tipo de negócio: o nicho muda ícone e textos, nunca o modelo. */
export function iconeDoNegocio(tipo: string): IconeSelo {
  return ({ cafe: "cafe", bar: "cerveja", pousada: "cama", restaurante: "prato", sorveteria: "sorvete", beleza: "tesoura" } as Record<string, IconeSelo>)[tipo] ?? "estrela";
}

export function visualInicial(tipo: string): Visual {
  return { modelo: "limpo", cor: CORES_INICIAIS.limpo.cor, destaque: null, icone: iconeDoNegocio(tipo), logo: null, selo: null, foto: null };
}

/** Lê um visual vindo do banco ou do navegador. `null` se algum campo não for válido. */
export function lerVisual(v: unknown, estabelecimentoId: string): Visual | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const hex = (x: unknown): x is string => typeof x === "string" && /^#[0-9A-Fa-f]{6}$/.test(x);
  if (!MODELOS.includes(o.modelo as ModeloVisual) || !hex(o.cor) || !ICONES_SELO.includes(o.icone as IconeSelo)) return null;
  if (o.destaque !== null && !hex(o.destaque)) return null;
  // imagens só podem ser arquivos do próprio estabelecimento; campo que ainda não existia no visual guardado = vazio
  const arquivo = (x: unknown, tipo: "png" | "jpg") =>
    x === null || x === undefined || (typeof x === "string" && x.startsWith(`${estabelecimentoId}/`) && new RegExp(`^[0-9a-f-]{36}/[0-9a-f-]{36}\\.${tipo}$`).test(x));
  if (!arquivo(o.logo, "png") || !arquivo(o.selo, "png") || !arquivo(o.foto, "jpg")) return null;
  const texto = (x: unknown) => (x as string | null | undefined) ?? null;
  return { modelo: o.modelo as ModeloVisual, cor: o.cor, destaque: o.destaque as string | null, icone: o.icone as IconeSelo, logo: texto(o.logo), selo: texto(o.selo), foto: texto(o.foto) };
}

/** O que este visual usa e o plano não inclui (docs/PLANOS-SAAS.md). `null` = acordo antigo, sem limites. */
export function bloqueios(v: Visual, plano: PlanoSaas | null): { oque: string; plano: PlanoSaas }[] {
  const b: { oque: string; plano: PlanoSaas }[] = [];
  if (plano === "gratis" && v.modelo !== "limpo") b.push({ oque: `o modelo ${NOMES_MODELO[v.modelo].nome}`, plano: "essencial" });
  if (plano === "gratis" && v.destaque) b.push({ oque: "outra cor nos selos", plano: "essencial" });
  if (plano === "gratis" || plano === "essencial") {
    if (v.selo) b.push({ oque: "selo com desenho próprio", plano: "profissional" });
    if (v.foto) b.push({ oque: "foto no cartão", plano: "profissional" });
  }
  return b;
}

/** O mesmo visual, só com o que o plano inclui. */
export function visualNoPlano(v: Visual, plano: PlanoSaas): Visual {
  const semExtras = plano === "profissional" ? v : { ...v, selo: null, foto: null };
  return plano === "gratis" ? { ...semExtras, modelo: "limpo", destaque: null } : semExtras;
}

/** O visual que os clientes veem: o publicado, só com o que o plano inclui hoje. O resto fica guardado e volta com o plano. */
export function visualNoAr(casa: { id: string; visual: unknown; plano: string | null; teste_ate: string | null }): Visual | null {
  const v = lerVisual(casa.visual, casa.id);
  const plano = planoAtual(casa);
  return v && plano ? visualNoPlano(v, plano) : v;
}

/** Mistura duas cores (0 = a, 1 = b). */
export function misturar(a: string, b: string, t: number) {
  const n = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [n(a), n(b)];
  return `#${x.map((c, i) => Math.round(c + (y[i] - c) * t).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** A cor mais próxima da escolhida que atinge o contraste pedido sobre o fundo. */
export function legivelSobre(cor: string, fundo: string, minimo: number) {
  const alvo = contraste(fundo, "#FFFFFF") > contraste(fundo, "#000000") ? "#FFFFFF" : "#000000";
  for (let t = 0; t <= 1; t += 0.05) {
    const c = misturar(cor, alvo, t);
    if (contraste(c, fundo) >= minimo) return c;
  }
  return alvo;
}

export type Estilo = {
  fundo: string;
  texto: string;
  suave: string;
  /** cor da casa, legível em texto sobre o fundo */
  acento: string;
  sobreAcento: string;
  destaque: string;
  sobreDestaque: string;
  vazio: string;
};

/** Todas as cores do cartão a partir das escolhas do dono. */
export function estiloDo(v: Visual): Estilo {
  const fundo = { limpo: "#FFFFFF", escuro: misturar("#101010", v.cor, 0.06), praia: "#FBF1DF", cafe: "#EFE1C8" }[v.modelo];
  const texto = v.modelo === "escuro" ? "#FFFFFF" : v.modelo === "cafe" ? "#33211A" : "#1C1C1C";
  const acento = legivelSobre(v.cor, fundo, 4.5);
  // selo cheio: o desenho dentro já contrasta, então a cor da marca muda o mínimo; no Café ela é o próprio traço
  const destaque = legivelSobre(v.destaque ?? v.cor, fundo, v.modelo === "cafe" ? 3 : 2);
  return {
    fundo,
    texto,
    suave: legivelSobre(misturar(texto, fundo, 0.35), fundo, 4.5),
    acento,
    // o acento já contrasta 4,5:1 com o fundo do modelo: no escuro o texto sobre ele é o próprio fundo; nos claros, branco
    sobreAcento: v.modelo === "escuro" ? fundo : "#FFFFFF",
    destaque,
    sobreDestaque: textoSobre(destaque),
    vazio: misturar(fundo, texto, v.modelo === "escuro" ? 0.12 : 0.07),
  };
}

/** As mesmas cores no formato do cartão de pontos e do Google Wallet. */
export function faixaDo(v: Visual): FaixaWallet {
  const e = estiloDo(v);
  return {
    fundo: e.fundo,
    barra: e.acento,
    numero: e.acento,
    numeroMeta: e.suave,
    pilula: e.acento,
    textoPilula: e.sobreAcento,
    aro: e.destaque,
    liberado: e.acento,
    vazio: { fundo: e.vazio, borda: `3px dashed ${misturar(e.fundo, e.texto, 0.4)}`, opacidadeSelo: 0.4 },
    presenteNoUltimo: { cor: e.suave, borda: `3px dashed ${misturar(e.fundo, e.texto, 0.4)}` },
    maiusculas: v.modelo === "escuro",
  };
}
