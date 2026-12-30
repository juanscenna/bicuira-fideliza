import "server-only";
import { obterSessao } from "@/lib/auth";
import { supabaseServidor } from "@/lib/supabase/servidor";

/** Para a Bicuíra ou para o dono desta casa: devolve nome/slug do estabelecimento (ou null). */
export async function estabelecimentoParaQr(id: string) {
  const sessao = await obterSessao();
  if (!sessao || (sessao.papel === "dono" && sessao.estabelecimento.id !== id)) return null;
  const supabase = await supabaseServidor();
  const { data } = await supabase.from("estabelecimentos").select("nome, slug").eq("id", id).maybeSingle();
  return data;
}
