import type { MetadataRoute } from "next";
import { enderecoDo, SEGMENTOS } from "@/components/vendas/conteudo";
import { SITE_URL } from "@/lib/env";

// Só as páginas de vendas. As páginas dos estabelecimentos e os cartões não entram.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE_URL }, { url: `${SITE_URL}/funcionalidades` }, ...SEGMENTOS.map((s) => ({ url: SITE_URL + enderecoDo(s) }))];
}
