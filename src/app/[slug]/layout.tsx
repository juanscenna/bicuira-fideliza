import type { Metadata } from "next";
import { iconesDo } from "@/temas/config";

// Todas as páginas do restaurante (cadastro, cartão, privacidade) usam a logo dele como ícone da aba.
export async function generateMetadata({ params }: LayoutProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return /^[a-z0-9-]{3,60}$/.test(slug) ? { icons: iconesDo(slug) } : {};
}

export default function LayoutEstabelecimento({ children }: LayoutProps<"/[slug]">) {
  return children;
}
