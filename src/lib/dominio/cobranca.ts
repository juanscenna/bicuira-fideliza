// Regras da mensalidade (docs/COBRANCA.md). Sem acesso a banco nem ao Mercado Pago.
import { createHmac, timingSafeEqual } from "node:crypto";

const DIA = 86_400_000;
/** O Pix do mês seguinte sai com esta antecedência. */
export const DIAS_ANTES = 5;
/** Depois do vencimento, o plano ainda vale estes dias. */
export const DIAS_DE_ATRASO = 7;

export type Forma = "cartao" | "pix";
export type TipoAviso = "pix_gerado" | "pix_vence" | "pix_atrasado" | "cartao_falhou";

export const fimDaTolerancia = (pagoAte: string) => new Date(Date.parse(pagoAte) + DIAS_DE_ATRASO * DIA).toISOString();
export const acabou = (pagoAte: string, agora = Date.now()) => Date.parse(pagoAte) + DIAS_DE_ATRASO * DIA <= agora;

/** Qual e-mail cabe agora sobre este vencimento. Quem chama compara com o último enviado. */
export function avisoDoMomento(forma: Forma, pagoAte: string, agora = Date.now()): TipoAviso | null {
  const falta = (Date.parse(pagoAte) - agora) / DIA;
  if (falta <= -DIAS_DE_ATRASO) return null;
  if (forma === "cartao") return falta <= -1 ? "cartao_falhou" : null;
  if (falta <= -3) return "pix_atrasado";
  if (falta <= 0.5) return "pix_vence";
  return falta <= DIAS_ANTES ? "pix_gerado" : null;
}

/** Data no formato do Mercado Pago, no horário de São Paulo. */
export const dataMp = (t: number) => new Date(t - 3 * 3_600_000).toISOString().replace("Z", "-03:00");

/** Confere se o aviso veio do Mercado Pago (mesma conta do WebhookSignatureValidator do pacote oficial). */
export function assinaturaConfere(h: { assinatura: string | null; pedido: string | null; id: string | null; segredo: string }): boolean {
  const partes = new Map((h.assinatura ?? "").split(",").map((p) => { const i = p.indexOf("="); return [p.slice(0, i).trim().toLowerCase(), p.slice(i + 1).trim()] as const; }));
  const ts = partes.get("ts");
  const recebido = partes.get("v1");
  if (!ts || !/^\d+$/.test(ts) || !recebido) return false;
  // a documentação antiga pede o id em minúsculas e o pacote usa como veio: aceita os dois
  return [h.id, h.id?.toLowerCase()].some((id) => {
    const texto = `${id ? `id:${id};` : ""}${h.pedido ? `request-id:${h.pedido};` : ""}ts:${ts};`;
    const certo = Buffer.from(createHmac("sha256", h.segredo).update(texto).digest("hex"));
    const veio = Buffer.from(recebido);
    return certo.length === veio.length && timingSafeEqual(certo, veio);
  });
}
