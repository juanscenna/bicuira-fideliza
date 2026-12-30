// Validação dos dados de um estabelecimento (usada pelo /admin).

export const SLUGS_RESERVADOS = [
  "painel", "admin", "entrar", "sair", "api", "privacidade", "cartao", "static", "public",
  "auth", "favicon-ico", "robots-txt", "sitemap-xml", "manifest", "bicuira", "fideliza", "constructor",
  "cartao-fidelidade", "funcionalidades", "como-funciona", "llms-txt", // páginas de vendas
  "comecar", "termos", "precos", "planos", "ajuda", "conta",
];

/** "Bar do Zé & Cia" → "bar-do-ze-cia" */
export function gerarSlug(nome: string) {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

export function validarSlug(slug: string): string | null {
  if (slug.length < 3) return "Use pelo menos 3 caracteres.";
  if (slug.length > 60) return "Use no máximo 60 caracteres.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return "Use só letras minúsculas, números e hífen (sem acento).";
  if (SLUGS_RESERVADOS.includes(slug)) return "Esse endereço é reservado pelo sistema.";
  return null;
}

export const corValida = (cor: string) => /^#[0-9A-Fa-f]{6}$/.test(cor);

export type PlanoForm = { ativo: boolean; carimbos_meta: number; recompensa_texto: string };

/** Modelo de fidelidade: um por estabelecimento (cashback entra depois). */
export type Modelo = "selos" | "pontos";
export const MODELOS: Record<Modelo, string> = { selos: "Selos", pontos: "Pontos" };
export const ehModelo = (v: unknown): v is Modelo => v === "selos" || v === "pontos";

/** Degrau da escada de prêmios (modelo pontos). Sem id = prêmio novo. */
export type PremioForm = { id?: string; nome: string; pontos: number; ativo: boolean };

import { ehTipoNegocio, type TipoNegocio } from "./negocio";

export type DadosEstabelecimento = {
  nome: string;
  slug: string;
  tipo_negocio: TipoNegocio;
  modelo: Modelo;
  /** pontos: quantos pontos cada R$ 1 vale */
  pontos_por_real: number;
  /** pontos: o caixa confirma valores a partir deste (um zero a mais sai caro) */
  valor_alerta_centavos: number;
  /** pontos: percentual da Bicuíra sobre o consumo registrado no mês (1.5 = 1,5%) */
  percentual_consumo: number;
  /** cartões de pousada: parceiras que recebem cashback sobre o gasto dos hóspedes */
  parceiros_ativo: boolean;
  premios: PremioForm[];
  gasto_minimo_centavos: number;
  /** null = sem limite (o cliente nunca vira inativo) */
  dias_inatividade: number | null;
  max_personalizadas_semana: number;
  contato_privacidade: string | null;
  ativo: boolean;
  cobranca_plano: string | null;
  cobranca_status: string | null;
  cobranca_vencimento: string | null;
  morador: PlanoForm;
  turista: PlanoForm;
};

export type ErrosForm = Partial<Record<string, string>>;

/** Confere todas as regras; devolve um erro por campo (vazio = tudo certo). */
export function validarEstabelecimento(d: DadosEstabelecimento): ErrosForm {
  const erros: ErrosForm = {};
  if (d.nome.trim().length < 2 || d.nome.trim().length > 80) erros.nome = "Informe um nome entre 2 e 80 caracteres.";
  const erroSlug = validarSlug(d.slug);
  if (erroSlug) erros.slug = erroSlug;
  if (!ehTipoNegocio(d.tipo_negocio)) erros.tipo_negocio = "Escolha o tipo de negócio.";
  if (!Number.isInteger(d.gasto_minimo_centavos) || d.gasto_minimo_centavos < 0)
    erros.gasto_minimo = "Informe um valor em reais, como 15,00.";
  if (d.dias_inatividade !== null && (!Number.isInteger(d.dias_inatividade) || d.dias_inatividade < 1 || d.dias_inatividade > 3650))
    erros.dias_inatividade = "Entre 1 e 3650 dias, ou marque sem limite.";
  if (!Number.isInteger(d.max_personalizadas_semana) || d.max_personalizadas_semana < 0 || d.max_personalizadas_semana > 14)
    erros.max_personalizadas_semana = "Entre 0 e 14 mensagens.";
  // LGPD art. 41: o cliente precisa de um canal para pedir acesso e exclusão dos dados
  const contato = d.contato_privacidade?.trim() ?? "";
  if (contato.length < 5 || contato.length > 120)
    erros.contato_privacidade = "Informe o e-mail ou telefone para pedidos sobre dados pessoais (aparece na política de privacidade).";
  if (!ehModelo(d.modelo)) erros.modelo = "Escolha selos ou pontos.";
  if (d.modelo === "pontos") {
    if (!Number.isInteger(d.pontos_por_real) || d.pontos_por_real < 1 || d.pontos_por_real > 100)
      erros.pontos_por_real = "Entre 1 e 100 pontos por real.";
    if (!Number.isInteger(d.valor_alerta_centavos) || d.valor_alerta_centavos < 0)
      erros.valor_alerta = "Informe um valor em reais, como 300,00.";
    if (!Number.isFinite(d.percentual_consumo) || d.percentual_consumo < 0 || d.percentual_consumo > 100)
      erros.percentual_consumo = "Informe o percentual, como 1,5.";
    const erroPremios = validarPremios(d.premios);
    if (erroPremios) erros.premios = erroPremios;
  }
  if (!d.morador.ativo && !d.turista.ativo) erros.planos = "Deixe pelo menos um plano ativo.";
  for (const tipo of ["morador", "turista"] as const) {
    const p = d[tipo];
    if (!Number.isInteger(p.carimbos_meta) || p.carimbos_meta < 1 || p.carimbos_meta > 30)
      erros[`${tipo}_meta`] = "Entre 1 e 30 selos.";
    const t = p.recompensa_texto.trim();
    if (t.length < 2 || t.length > 60) erros[`${tipo}_recompensa`] = "Descreva a recompensa (2 a 60 caracteres).";
  }
  return erros;
}

/** Escada de prêmios: pelo menos um ativo, nomes de 2 a 60 caracteres, custo de 1 a 1.000.000 pontos. */
export function validarPremios(premios: PremioForm[]): string | null {
  if (premios.length > 30) return "No máximo 30 prêmios.";
  for (const p of premios) {
    const nome = p.nome.trim();
    if (nome.length < 2 || nome.length > 60) return "Cada prêmio precisa de um nome (2 a 60 caracteres).";
    if (!Number.isInteger(p.pontos) || p.pontos < 1 || p.pontos > 1_000_000) return `“${nome}”: custo entre 1 e 1.000.000 pontos.`;
  }
  if (!premios.some((p) => p.ativo)) return "Cadastre pelo menos um prêmio ativo.";
  return null;
}
