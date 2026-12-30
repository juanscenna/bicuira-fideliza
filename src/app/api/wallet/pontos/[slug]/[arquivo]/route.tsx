import { ImageResponse } from "next/og";
import { SITE_URL } from "@/lib/env";
import { visualDoSlug } from "@/lib/visual";
import { faixaDo } from "@/temas/editavel/visual";
import { TEMAS, temaDo } from "@/temas/config";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { situacaoPontos } from "@/lib/dominio/pontos";

const LARGURA = 1032; // largura recomendada pelo Google para a imagem de destaque (a altura acompanha a escada)
const BARRA = 10;
const TOPO = 372; // saldo, barra e pílula
const LINHA = 92; // cada prêmio da escada
const ESPACO = 14;
const MAX_LINHAS = 8; // acima disso, a última linha vira "+ N prêmios"

/**
 * Imagem de destaque do cartão de pontos no Google Wallet: "/api/wallet/pontos/<slug>/<saldo>.png".
 * Igual ao cartão web (`faixa` do tema): saldo grande, barra até o próximo prêmio, pílula com quanto falta
 * e a escada de prêmios, com os liberados em destaque. O Google mostra a imagem na largura do cartão e com
 * altura proporcional, então ela cresce com o número de prêmios.
 */
export async function GET(_req: Request, { params }: RouteContext<"/api/wallet/pontos/[slug]/[arquivo]">) {
  const { slug, arquivo } = await params;
  const m = /^(\d{1,7})\.png$/.exec(arquivo);
  if (!m || !/^[a-z0-9-]{3,60}$/.test(slug)) return new Response("Não encontrado", { status: 404 });
  const saldo = Number(m[1]);

  let f = TEMAS[temaDo(slug)].faixa;
  let premios: Awaited<ReturnType<typeof premiosDo>>, fonte: ArrayBuffer;
  try {
    premios = await premiosDo(slug);
    const visual = await visualDoSlug(slug);
    if (visual) f = faixaDo(visual);
    const r = await fetch(`${SITE_URL}/temas/rosa-norte/montserrat-900.woff`);
    if (!r.ok) throw new Error(`fonte: ${r.status}`);
    fonte = await r.arrayBuffer();
  } catch (erro) {
    // imagem incompleta não pode sair: ficaria em cache por 1 ano
    console.error("[wallet:pontos]", erro);
    return new Response("Imagem indisponível", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const s = situacaoPontos(saldo, premios);
  const pilula = s.proximo
    ? curto(`${s.proximo.faltam === 1 ? "Falta" : "Faltam"} ${s.proximo.faltam.toLocaleString("pt-BR")} para ${s.proximo.nome}`, 80)
    : premios.length
      ? "Prêmio liberado!"
      : "Prêmios em breve";
  const trilho = f.vazio.fundo === "transparent" ? "rgba(127,127,127,0.3)" : f.vazio.fundo;
  const bordaVazio = f.vazio.borda.replace(/^\d+px/, "3px");

  const visiveis = premios.length > MAX_LINHAS ? premios.slice(0, MAX_LINHAS - 1) : premios;
  const escondidos = premios.length - visiveis.length;
  const linhas = visiveis.length + (escondidos ? 1 : 0);
  const duasLinhas = pilula.length > 48; // a pílula quebra em duas linhas (como no cartão web)
  const altura = TOPO + (duasLinhas ? 42 : 0) + (linhas ? linhas * LINHA + (linhas - 1) * ESPACO + 44 : 0);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", fontFamily: "Montserrat", background: f.fundo }}>
        <div style={{ display: "flex", height: BARRA, width: "100%", background: f.barra }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 24, padding: "36px 48px 0" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 14, color: f.numero, fontSize: 150, fontWeight: 900, lineHeight: 1 }}>
            {saldo.toLocaleString("pt-BR")}
            <span style={{ fontSize: 52, color: f.numeroMeta, marginBottom: 16 }}>{saldo === 1 ? "ponto" : "pontos"}</span>
          </div>
          <div style={{ display: "flex", height: 30, borderRadius: 999, background: trilho, overflow: "hidden" }}>
            <div style={{ display: "flex", height: "100%", width: `${Math.max(Math.round(s.progresso * 100), 3)}%`, borderRadius: 999, background: f.pilula }} />
          </div>
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                padding: "12px 26px",
                borderRadius: 32,
                lineHeight: 1.2,
                background: f.pilula,
                color: f.textoPilula,
                fontSize: 34,
                fontWeight: 900,
                textTransform: f.maiusculas ? "uppercase" : "none",
              }}
            >
              {pilula}
            </div>
          </div>
        </div>
        {linhas ? (
          <div style={{ display: "flex", flexDirection: "column", gap: ESPACO, padding: "34px 48px 44px" }}>
            {visiveis.map((p) => {
              const liberado = saldo >= p.pontos;
              return (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 22,
                    height: LINHA,
                    padding: "0 28px",
                    borderRadius: 22,
                    border: liberado ? `3px solid ${f.aro}` : bordaVazio,
                    color: liberado ? (f.liberado ?? f.aro) : f.numeroMeta,
                    fontSize: 34,
                    fontWeight: 900,
                  }}
                >
                  {liberado ? <Check cor={f.liberado ?? f.aro} /> : <Presente cor={f.numeroMeta} />}
                  <span style={{ display: "flex", flex: 1, overflow: "hidden", whiteSpace: "nowrap" }}>{curto(p.nome, 34)}</span>
                  <span style={{ display: "flex" }}>{p.pontos.toLocaleString("pt-BR")}</span>
                </div>
              );
            })}
            {escondidos ? (
              <div style={{ display: "flex", alignItems: "center", height: LINHA, padding: "0 28px", color: f.numeroMeta, fontSize: 32, fontWeight: 900 }}>
                {`+ ${escondidos} ${escondidos === 1 ? "prêmio" : "prêmios"} nos detalhes`}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    ),
    { width: LARGURA, height: altura, fonts: [{ name: "Montserrat", data: fonte, weight: 900, style: "normal" }], headers: { "Cache-Control": "public, max-age=31536000, immutable" } },
  );
}

/** Ícones do cartão web (lucide: gift e check), desenhados em SVG para a imagem. */
function Presente({ cor }: { cor: string }) {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13" />
      <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
    </svg>
  );
}

function Check({ cor }: { cor: string }) {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/** Escada de prêmios ativos do estabelecimento (só nome e custo: dados públicos do programa). */
async function premiosDo(slug: string) {
  const { data, error } = await supabaseAdmin()
    .from("premios")
    .select("id, nome, pontos, estabelecimentos!inner(slug)")
    .eq("estabelecimentos.slug", slug)
    .eq("ativo", true)
    .order("pontos");
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({ id: p.id as string, nome: p.nome as string, pontos: p.pontos as number }));
}

/** Uma linha: corta numa palavra inteira. */
function curto(texto: string, max = 40) {
  if (texto.length <= max) return texto;
  const corte = texto.slice(0, max - 1);
  return `${corte.slice(0, corte.lastIndexOf(" ") > 15 ? corte.lastIndexOf(" ") : max - 1).trimEnd()}…`;
}
