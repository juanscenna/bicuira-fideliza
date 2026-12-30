import "server-only";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { SITE_URL, SUPABASE_URL } from "@/lib/env";
import { qrSvg } from "@/lib/qr";
import { CAMPOS_REGRAS, lerRegras, mudancasMarcadas, regrasDoBanco, type LinhaRegras } from "@/lib/dominio/regras";
import { temaDo } from "@/temas/config";
import { lerVisual, planoAtual, visualInicial } from "@/temas/editavel/visual";

/** Tudo o que o editor precisa de uma casa. `null` = não existe, sem acesso ou com tema feito no código. */
export async function dadosDoEditor(id: string) {
  const supabase = await supabaseServidor();
  const [{ data: e, error }, { count, error: erroClientes }] = await Promise.all([
    supabase
      .from("estabelecimentos")
      .select(`id, slug, nome, plano, teste_ate, visual, visual_rascunho, regras_rascunho, ${CAMPOS_REGRAS}`)
      .eq("id", id)
      .maybeSingle(),
    supabase.from("clientes").select("id", { count: "exact", head: true }).eq("estabelecimento_id", id).is("anonimizado_em", null),
  ]);
  if (error || erroClientes) throw new Error((error ?? erroClientes)!.message);
  const casa = e as unknown as (LinhaRegras & { id: string; slug: string; nome: string; plano: string | null; teste_ate: string | null; visual: unknown; visual_rascunho: unknown; regras_rascunho: unknown }) | null;
  if (!casa || temaDo(casa.slug) !== "basico") return null;

  const visual = lerVisual(casa.visual, id);
  const regras = regrasDoBanco(casa);
  return {
    casa: { id, nome: casa.nome, temClientes: (count ?? 0) > 0 },
    inicial: {
      visual: lerVisual(casa.visual_rascunho, id) ?? visual ?? visualInicial(casa.tipo_negocio),
      regras: lerRegras(casa.regras_rascunho) ?? regras,
    },
    publicado: { visual, regras },
    plano: planoAtual(casa),
    mudancas: mudancasMarcadas(casa),
    baseLogos: `${SUPABASE_URL}/storage/v1/object/public/logos/`,
    enderecoPagina: `${SITE_URL}/${casa.slug}`,
    qrSvg: await qrSvg("EXEMPLO"),
  };
}
