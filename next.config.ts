import type { NextConfig } from "next";

// Cabeçalhos de segurança em todas as respostas (páginas, API e arquivos).
// A câmera fica liberada só para o próprio site: o painel lê o QR do cartão.
const supabase = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
const dev = process.env.NODE_ENV !== "production";

// De onde a página pode carregar coisas. O Next usa scripts embutidos na página, por isso 'unsafe-inline';
// 'unsafe-eval' é só do ambiente de desenvolvimento. O Supabase entra pelo tempo real do cartão.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  `connect-src 'self' ${supabase} ${supabase.replace(/^http/, "ws")}${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

const cabecalhosSeguranca = [
  { key: "Content-Security-Policy", value: csp },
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
