// Regras do cartão montadas no editor: selos ou pontos, meta, prêmio e gasto mínimo.
// Usado no navegador (prévia e avisos) e no servidor (que decide).
import { NOME_PLANO, type PlanoSaas } from "@/temas/editavel/visual";
import type { Modelo } from "./estabelecimento";
import { ehModelo } from "./estabelecimento";
import { ehTipoNegocio, PADRAO_POR_NEGOCIO, selaPorEstadia, type TipoNegocio } from "./negocio";

/** `null` = campo vazio ou incompleto: pode ficar no rascunho, não publica. */
export type RegraSelos = { meta: number | null; recompensa: string };
export type PremioRegra = { id?: string; nome: string; pontos: number | null };
export type Regras = {
  tipo_negocio: TipoNegocio;
  modelo: Modelo;
  /** morador e turista com regras diferentes (Profissional); sem isso, `geral` vale para todos */
  separado: boolean;
  geral: RegraSelos;
  turista: RegraSelos;
  gasto_minimo_centavos: number | null;
  pontos_por_real: number | null;
  premios: PremioRegra[];
};

export const META_MAX = 20;
export const PREMIOS_POR_PLANO: Record<PlanoSaas, number> = { gratis: 1, essencial: 3, profissional: 30 };

type LinhaPlano = { tipo: string; ativo: boolean; carimbos_meta: number; recompensa_texto: string };
type LinhaPremio = { id: string; nome: string; pontos: number; ativo: boolean; pontos_novo: number | null; mudanca_em: string | null };
export type LinhaRegras = {
  tipo_negocio: string; modelo: string; gasto_minimo_centavos: number; pontos_por_real: number; planos: LinhaPlano[]; premios: LinhaPremio[];
};

/** Colunas do estabelecimento que formam uma LinhaRegras. */
export const CAMPOS_REGRAS =
  "tipo_negocio, modelo, gasto_minimo_centavos, pontos_por_real, planos (tipo, ativo, carimbos_meta, recompensa_texto), premios (id, nome, pontos, ativo, pontos_novo, mudanca_em)";

/** Mudança de prêmio já publicada, esperando a data. `para` null = sai da lista. */
export type MudancaPremio = { nome: string; para: number | null; em: string };
export const mudancasMarcadas = (e: LinhaRegras): MudancaPremio[] =>
  e.premios.filter((p) => p.ativo && p.mudanca_em).map((p) => ({ nome: p.nome, para: p.pontos_novo, em: p.mudanca_em! }));

/** Grupo que recebe os cadastros quando a regra é uma só: o que já está ligado; nenhum preferido = o do negócio. */
export function grupoUnico(planos: Pick<LinhaPlano, "tipo" | "ativo">[], tipo: TipoNegocio): "morador" | "turista" {
  const ativos = planos.filter((p) => p.ativo);
  if (ativos.length === 1) return ativos[0].tipo as "morador" | "turista";
  return selaPorEstadia(tipo) ? "turista" : "morador";
}

/** As regras que valem hoje. Prêmio com mudança marcada aparece como vai ficar. */
export function regrasDoBanco(e: LinhaRegras): Regras {
  const tipo = ehTipoNegocio(e.tipo_negocio) ? e.tipo_negocio : "restaurante";
  const regra = (t: string): RegraSelos => {
    const p = e.planos.find((x) => x.tipo === t);
    return { meta: p?.carimbos_meta ?? 10, recompensa: p?.recompensa_texto ?? "" };
  };
  const separado = e.planos.filter((p) => p.ativo).length > 1;
  return {
    tipo_negocio: tipo,
    modelo: e.modelo === "pontos" ? "pontos" : "selos",
    separado,
    geral: regra(separado ? "morador" : grupoUnico(e.planos, tipo)),
    turista: regra("turista"),
    gasto_minimo_centavos: e.gasto_minimo_centavos,
    pontos_por_real: e.pontos_por_real,
    premios: e.premios
      .filter((p) => p.ativo && !(p.mudanca_em && p.pontos_novo === null))
      .map((p) => ({ id: p.id, nome: p.nome, pontos: p.pontos_novo ?? p.pontos }))
      .sort((a, b) => a.pontos - b.pontos),
  };
}

/** Lê regras vindas do navegador ou do rascunho. `null` se o formato não for o esperado. */
export function lerRegras(v: unknown): Regras | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const numero = (x: unknown, max: number) => (typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= max ? x : null);
  const selos = (x: unknown): RegraSelos | null => {
    const r = x as Record<string, unknown> | null;
    return r && typeof r === "object" && typeof r.recompensa === "string" ? { meta: numero(r.meta, 30), recompensa: r.recompensa.slice(0, 60) } : null;
  };
  const geral = selos(o.geral);
  const turista = selos(o.turista);
  if (!ehTipoNegocio(o.tipo_negocio) || !ehModelo(o.modelo) || typeof o.separado !== "boolean" || !geral || !turista) return null;
  if (!Array.isArray(o.premios) || o.premios.length > 30) return null;
  const premios: PremioRegra[] = [];
  for (const p of o.premios as Record<string, unknown>[]) {
    if (!p || typeof p.nome !== "string") return null;
    const id = typeof p.id === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(p.id) ? p.id : undefined;
    premios.push({ ...(id ? { id } : {}), nome: p.nome.slice(0, 60), pontos: numero(p.pontos, 1_000_000) });
  }
  return {
    tipo_negocio: o.tipo_negocio,
    modelo: o.modelo,
    separado: o.separado,
    geral,
    turista,
    gasto_minimo_centavos: numero(o.gasto_minimo_centavos, 10_000_000),
    pontos_por_real: numero(o.pontos_por_real, 100),
    premios,
  };
}

export type ErrosRegras = Partial<Record<"meta" | "recompensa" | "turista_meta" | "turista_recompensa" | "gasto_minimo" | "pontos_por_real" | "premios", string>>;

/** O que falta para publicar, um erro por campo. */
export function errosRegras(r: Regras): ErrosRegras {
  const e: ErrosRegras = {};
  const nomeOk = (t: string) => t.trim().length >= 2;
  if (r.gasto_minimo_centavos === null) e.gasto_minimo = "Informe um valor em reais, como 15,00.";
  if (r.modelo === "selos") {
    const conferir = (x: RegraSelos, prefixo: "" | "turista_") => {
      if (!x.meta || x.meta > META_MAX) e[`${prefixo}meta`] = `Escolha de 1 a ${META_MAX} selos.`;
      if (!nomeOk(x.recompensa)) e[`${prefixo}recompensa`] = "Escreva o que o cliente ganha.";
    };
    conferir(r.geral, "");
    if (r.separado) conferir(r.turista, "turista_");
    return e;
  }
  if (!r.pontos_por_real) e.pontos_por_real = "Informe de 1 a 100 pontos.";
  if (!r.premios.length) e.premios = "Coloque pelo menos um prêmio.";
  else if (r.premios.some((p) => !nomeOk(p.nome) || !p.pontos)) e.premios = "Cada prêmio precisa de nome e de pontos.";
  return e;
}

/** O que estas regras usam e o plano não inclui. `null` = acordo antigo ou Bicuíra, sem limites. */
export function bloqueiosRegras(r: Regras, plano: PlanoSaas | null): { oque: string; plano: PlanoSaas }[] {
  if (!plano) return [];
  const b: { oque: string; plano: PlanoSaas }[] = [];
  const limite = PREMIOS_POR_PLANO[plano];
  if (r.modelo === "pontos" && r.premios.length > limite)
    b.push({ oque: `${r.premios.length} prêmios`, plano: r.premios.length <= PREMIOS_POR_PLANO.essencial ? "essencial" : "profissional" });
  if (r.separado && plano !== "profissional") b.push({ oque: "regras diferentes para morador e turista", plano: "profissional" });
  return b;
}

/** As mesmas regras, só com o que o plano inclui. */
export function regrasNoPlano(r: Regras, plano: PlanoSaas): Regras {
  return { ...r, separado: r.separado && plano === "profissional", premios: r.premios.slice(0, PREMIOS_POR_PLANO[plano]) };
}

/** "Para publicar X, é preciso o plano Y" (o maior dos planos pedidos). */
export function planoNecessario(b: { plano: PlanoSaas }[]) {
  return NOME_PLANO[b.some((x) => x.plano === "profissional") ? "profissional" : "essencial"];
}

/**
 * Troca o tipo de negócio. O nicho muda textos e sugestões; o que o dono já escreveu fica.
 * Com clientes no cartão, as regras não mudam sozinhas.
 */
export function comNegocio(r: Regras, tipo: TipoNegocio, temClientes: boolean): Regras {
  if (tipo === r.tipo_negocio) return r;
  const porEstadia = selaPorEstadia(tipo);
  const base = { ...r, tipo_negocio: tipo, gasto_minimo_centavos: porEstadia ? 0 : r.gasto_minimo_centavos };
  if (temClientes) return base;
  const sugestao = (t: TipoNegocio) => PADRAO_POR_NEGOCIO[t][selaPorEstadia(t) ? "turista" : "morador"];
  const igual = (x: RegraSelos, t: TipoNegocio) => x.meta === sugestao(t).carimbos_meta && x.recompensa === sugestao(t).recompensa_texto;
  const nova = sugestao(tipo);
  const intocada = !r.geral.recompensa.trim() || igual(r.geral, r.tipo_negocio) || igual(r.geral, "restaurante");
  const gastoIntocado = r.gasto_minimo_centavos === PADRAO_POR_NEGOCIO[r.tipo_negocio].gasto_minimo_centavos;
  return {
    ...base,
    geral: intocada ? { meta: nova.carimbos_meta, recompensa: nova.recompensa_texto } : r.geral,
    gasto_minimo_centavos: gastoIntocado ? PADRAO_POR_NEGOCIO[tipo].gasto_minimo_centavos : base.gasto_minimo_centavos,
  };
}

/** Formato da função publicar_cartao do banco. Só para regras sem erros. */
export function regrasParaPublicar(r: Regras, unico: "morador" | "turista") {
  const plano = (x: RegraSelos, ativo: boolean) => ({ ativo, meta: x.meta, recompensa: x.recompensa.trim() });
  // regra única: os dois grupos recebem a mesma, para ninguém ficar com uma antiga
  const turista = r.separado ? r.turista : r.geral;
  return {
    tipo_negocio: r.tipo_negocio,
    modelo: r.modelo,
    gasto_minimo_centavos: selaPorEstadia(r.tipo_negocio) ? 0 : r.gasto_minimo_centavos,
    pontos_por_real: r.pontos_por_real || 1,
    planos: { morador: plano(r.geral, r.separado || unico === "morador"), turista: plano(turista, r.separado || unico === "turista") },
    premios: r.modelo === "pontos" ? r.premios.map((p) => ({ id: p.id ?? null, nome: p.nome.trim(), pontos: p.pontos })) : [],
  };
}
