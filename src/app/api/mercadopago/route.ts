// Avisos do Mercado Pago (docs/COBRANCA.md). Endereço para cadastrar lá: https://<site>/api/mercadopago
import { cobrancaAtiva, receberAviso } from "@/lib/cobranca";
import { assinaturaConfere } from "@/lib/dominio/cobranca";

export const maxDuration = 30;

export async function POST(req: Request) {
  if (!cobrancaAtiva()) return new Response(null, { status: 404 });
  const url = new URL(req.url);
  const id = url.searchParams.get("data.id");
  if (!id || id.length > 80 || !assinaturaConfere({ assinatura: req.headers.get("x-signature"), pedido: req.headers.get("x-request-id"), id, segredo: process.env.MERCADOPAGO_WEBHOOK_SECRET! }))
    return new Response("Não autorizado", { status: 401 });
  const corpo = (await req.json().catch(() => null)) as { type?: unknown } | null;
  try {
    await receberAviso(url.searchParams.get("type") ?? String(corpo?.type ?? ""), id);
  } catch (erro) {
    console.error("[mercadopago]", id, erro instanceof Error ? erro.message : erro);
    return new Response(null, { status: 500 }); // eles mandam de novo
  }
  return new Response(null, { status: 200 });
}
