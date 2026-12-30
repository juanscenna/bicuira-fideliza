import { SUPABASE_URL } from "@/lib/env";

/** URL pública da logo guardada no Storage (bucket "logos"). */
export function urlLogo(logoPath: string | null) {
  return logoPath ? `${SUPABASE_URL}/storage/v1/object/public/logos/${logoPath}` : null;
}

/** Logo em data URI para as imagens geradas (ícone e Wallet). `null` se não der para ler: quem chama mostra a inicial. */
export async function logoEmbutida(url: string | null) {
  if (!url) return null;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    return `data:${r.headers.get("content-type") ?? "image/png"};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch (erro) {
    console.error("[logo]", url, erro);
    return null;
  }
}
