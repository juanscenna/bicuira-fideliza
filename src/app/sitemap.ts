import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

// Só as páginas de vendas. As páginas dos estabelecimentos e os cartões não entram.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE_URL }, { url: `${SITE_URL}/funcionalidades` }, { url: `${SITE_URL}/como-funciona` }];
}
