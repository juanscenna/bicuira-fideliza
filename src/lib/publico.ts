import "server-only";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { TEMAS, temaDo, type IdTema } from "@/temas/config";
import { urlLogo } from "@/lib/logo";
import { estiloDo, lerVisual, planoAtual, type Visual } from "@/temas/editavel/visual";
import { ehTipoNegocio, type TipoNegocio } from "@/lib/dominio/negocio";

export type PlanoPublico = { tipo: "morador" | "turista"; carimbos_meta: number; recompensa_texto: string };

export type EstabelecimentoPublico = {
  id: string;
  slug: string;
  nome: string;
  tema: IdTema;
  /** visual publicado no editor (só com o tema "editavel") */
  visual?: Visual;
  semMarca: boolean;
  logoUrl: string | null;
  cor_primaria: string;
  cor_secundaria: string;
  ativo: boolean;
  /** conta nova que ainda não publicou o cartão: a página não recebe cadastros */
  emMontagem: boolean;
  gasto_minimo_centavos: number;
  /** restaurante, bar ou pousada: define o vocabulário dos textos ao cliente */
  tipo_negocio: TipoNegocio;
  /** pousada: 1 selo por estadia (sem gasto mínimo) */
  porEstadia: boolean;
  contato_privacidade: string | null;
  versao_politica: number;
  planos: PlanoPublico[];
};

/** Dados públicos de um estabelecimento pelo endereço (só campos que podem aparecer na página). */
export const estabelecimentoPorSlug = cache(async (slug: string): Promise<EstabelecimentoPublico | null> => {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const { data } = await supabaseAdmin()
    .from("estabelecimentos")
    .select(
      "id, slug, nome, ativo, gasto_minimo_centavos, tipo_negocio, contato_privacidade, versao_politica, plano, teste_ate, visual, planos (tipo, ativo, carimbos_meta, recompensa_texto)",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const planos = (data.planos as (PlanoPublico & { ativo: boolean })[])
    .filter((p) => p.ativo)
    .sort((a, b) => a.tipo.localeCompare(b.tipo))
    .map(({ tipo, carimbos_meta, recompensa_texto }) => ({ tipo, carimbos_meta, recompensa_texto }));
  // tema feito no código tem prioridade; sem ele, vale o que o dono publicou no editor; sem os dois, o básico
  const tema = temaDo(data.slug);
  const visual = tema === "basico" ? (lerVisual(data.visual, data.id) ?? undefined) : undefined;
  const cores = visual ? { cor_primaria: estiloDo(visual).acento, cor_secundaria: estiloDo(visual).destaque } : TEMAS[tema];
  const emMontagem = data.plano !== null && !visual && tema === "basico";
  return {
    id: data.id,
    slug: data.slug,
    nome: data.nome,
    tema: visual ? "editavel" : tema,
    visual,
    semMarca: !["gratis", null].includes(planoAtual(data)),
    logoUrl: visual ? urlLogo(visual.logo) : TEMAS[tema].logoUrl,
    cor_primaria: cores.cor_primaria,
    cor_secundaria: cores.cor_secundaria,
    ativo: data.ativo && !emMontagem,
    emMontagem,
    gasto_minimo_centavos: data.gasto_minimo_centavos,
    tipo_negocio: ehTipoNegocio(data.tipo_negocio) ? data.tipo_negocio : "restaurante",
    porEstadia: data.tipo_negocio === "pousada",
    contato_privacidade: data.contato_privacidade,
    versao_politica: data.versao_politica,
    planos,
  };
});
