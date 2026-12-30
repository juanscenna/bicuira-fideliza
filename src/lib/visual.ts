import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { temaDo } from "@/temas/config";
import { visualNoAr, type Visual } from "@/temas/editavel/visual";

/** Visual publicado no editor, para as imagens do Wallet. `null` = tema do código ou nada publicado. */
export async function visualDoSlug(slug: string): Promise<Visual | null> {
  if (temaDo(slug) !== "basico") return null;
  const { data, error } = await supabaseAdmin().from("estabelecimentos").select("id, visual, plano, teste_ate").eq("slug", slug).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? visualNoAr(data) : null;
}
