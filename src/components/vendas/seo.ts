import type { Metadata } from "next";
import { SITE_URL } from "@/lib/env";

export function metadadosDeVenda(titulo: string, descricao: string, caminho: string): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: titulo },
    description: descricao,
    alternates: { canonical: caminho },
    openGraph: {
      title: titulo,
      description: descricao,
      url: caminho,
      siteName: "Bicuíra Fideliza",
      locale: "pt_BR",
      type: "website",
      images: [
        { url: "/bicuira/og-fideliza.png", width: 1200, height: 630, alt: "Exemplo do cartão fidelidade digital Bicuíra Fideliza" },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}
