import { redirect } from "next/navigation";
import { exigirDono } from "@/lib/auth";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { SITE_URL, SUPABASE_URL } from "@/lib/env";
import { qrSvg } from "@/lib/qr";
import { temaDo } from "@/temas/config";
import { lerVisual, visualInicial, type PlanoSaas } from "@/temas/editavel/visual";
import { Editor } from "@/components/editor/Editor";

export default async function PaginaCartao() {
  const { estabelecimento: e } = await exigirDono();
  if (temaDo(e.slug) !== "basico") redirect("/painel");
  const supabase = await supabaseServidor();
  const [{ data, error }, { data: planos }, { data: premios }] = await Promise.all([
    supabase.from("estabelecimentos").select("plano, visual, visual_rascunho").eq("id", e.id).single(),
    supabase.from("planos").select("tipo, ativo, carimbos_meta, recompensa_texto").eq("estabelecimento_id", e.id).order("tipo"),
    supabase.from("premios").select("id, nome, pontos").eq("estabelecimento_id", e.id).eq("ativo", true).order("pontos"),
  ]);
  if (error) throw new Error(error.message);

  const publicado = lerVisual(data.visual, e.id);
  const rascunho = lerVisual(data.visual_rascunho, e.id);
  const regra = planos?.find((p) => p.ativo) ?? planos?.[0];

  return (
    <Editor
      inicial={rascunho ?? publicado ?? visualInicial(e.tipo_negocio)}
      publicado={publicado}
      plano={data.plano as PlanoSaas | null}
      baseLogos={`${SUPABASE_URL}/storage/v1/object/public/logos/`}
      enderecoPagina={`${SITE_URL}/${e.slug}`}
      casa={{
        nome: e.nome,
        porEstadia: e.tipo_negocio === "pousada",
        modelo: e.modelo,
        meta: regra?.carimbos_meta ?? 10,
        recompensa: regra?.recompensa_texto ?? "",
        premios: premios ?? [],
      }}
      qrSvg={await qrSvg("EXEMPLO")}
    />
  );
}
