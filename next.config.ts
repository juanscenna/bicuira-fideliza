import type { NextConfig } from "next";

// Cabeçalhos de segurança em todas as respostas (páginas, API e arquivos).
// A câmera fica liberada só para o próprio site: o painel lê o QR do cartão.
const cabecalhosSeguranca = [
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: cabecalhosSeguranca }];
  },
  // O sistema é quase todo dinâmico (painéis com login, cartão em tempo real).
  // Cache Components fica desligado para manter a renderização simples — ver docs/DECISOES.md.
  cacheComponents: false,
  experimental: {
    // logo do estabelecimento (até 2 MB) é enviada por Server Action
    serverActions: { bodySizeLimit: "3mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
