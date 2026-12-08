import { ImageResponse } from "next/og";
import { SITE_URL } from "@/lib/env";
import { TEMAS, temaDo } from "@/temas/config";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { situacaoPontos } from "@/lib/dominio/pontos";

const LARGURA = 1032; // tamanho recomendado pelo Google para a imagem de destaque
const ALTURA = 336;
const BARRA = 10;

/**
 * Faixa do cartão de pontos no Google Wallet: "/api/wallet/pontos/<slug>/<saldo>.png".
 * Saldo grande, barra até o próximo prêmio ainda não alcançado e quanto falta. Mesmo visual (`faixa` do tema)
 * do cartão web. Os prêmios por extenso ficam nos detalhes do cartão.
 */
export async function GET(_req: Request, { params }: RouteContext<"/api/wallet/pontos/[slug]/[arquivo]">) {
  const { slug, arquivo } = await params;
  const m = /^(\d{1,7})\.png$/.exec(arquivo);
  if (!m || !/^[a-z0-9-]{3,60}$/.test(slug)) return new Response("Não encontrado", { status: 404 });
  const saldo = Number(m[1]);

  const f = TEMAS[temaDo(slug)].faixa;
  const premios = await premiosDo(slug);
  const s = situacaoPontos(saldo, premios);
  const fonte = await fetch(`${SITE_URL}/temas/rosa-norte/montserrat-900.woff`).then((r) => r.arrayBuffer());
  const pilula = s.proximo
    ? `${s.proximo.faltam === 1 ? "Falta" : "Faltam"} ${s.proximo.faltam.toLocaleString("pt-BR")}`
    : premios.length
      ? "Prêmio liberado!"
      : "Prêmios em breve";
  const nome = s.proximo ? curto(`para ${s.proximo.nome}`) : s.liberados.length ? curto(s.liberados.at(-1)!.nome) : null;
  const trilho = f.vazio.fundo === "transparent" ? "rgba(127,127,127,0.3)" : f.vazio.fundo;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", fontFamily: "Montserrat", background: f.fundo }}>
        <div style={{ display: "flex", height: BARRA, width: "100%", background: f.barra }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22, padding: "0 48px" }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 14, color: f.numero, fontSize: 112, fontWeight: 900, lineHeight: 1 }}>
              {saldo.toLocaleString("pt-BR")}
              <span style={{ fontSize: 40, color: f.numeroMeta, marginBottom: 12 }}>{saldo === 1 ? "ponto" : "pontos"}</span>
            </div>
            <div
              style={{
                display: "flex",
                padding: "12px 22px",
                borderRadius: 999,
                background: f.pilula,
                color: f.textoPilula,
                fontSize: 34,
                fontWeight: 900,
                textTransform: f.maiusculas ? "uppercase" : "none",
                whiteSpace: "nowrap",
                marginBottom: 6,
              }}
            >
              {pilula}
            </div>
          </div>
          {s.proximo ? (
            <div style={{ display: "flex", height: 30, borderRadius: 999, background: trilho, overflow: "hidden" }}>
              <div style={{ display: "flex", height: "100%", width: `${Math.max(Math.round(s.progresso * 100), 3)}%`, borderRadius: 999, background: f.pilula }} />
            </div>
          ) : null}
          {nome ? (
            <div style={{ display: "flex", justifyContent: "flex-end", color: f.numeroMeta, fontSize: 32, fontWeight: 900 }}>{nome}</div>
          ) : null}
        </div>
      </div>
    ),
    { width: LARGURA, height: ALTURA, fonts: [{ name: "Montserrat", data: fonte, weight: 900, style: "normal" }], headers: { "Cache-Control": "public, max-age=31536000, immutable" } },
  );
}

/** Escada de prêmios ativos do estabelecimento (só nome e custo: dados públicos do programa). */
async function premiosDo(slug: string) {
  const { data } = await supabaseAdmin()
    .from("premios")
    .select("id, nome, pontos, estabelecimentos!inner(slug)")
    .eq("estabelecimentos.slug", slug)
    .eq("ativo", true)
    .order("pontos");
  return (data ?? []).map((p) => ({ id: p.id as string, nome: p.nome as string, pontos: p.pontos as number }));
}

/** Uma linha: corta numa palavra inteira. */
function curto(texto: string) {
  if (texto.length <= 40) return texto;
  const corte = texto.slice(0, 39);
  return `${corte.slice(0, corte.lastIndexOf(" ") > 15 ? corte.lastIndexOf(" ") : 39).trimEnd()}…`;
}
