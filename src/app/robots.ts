import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

// Libera buscadores e assistentes de IA nas páginas públicas. Os cartões dos clientes ficam fora da busca
// pelo noindex da própria página, e não por aqui: bloquear a leitura esconderia esse aviso.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/painel", "/admin", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
