import "server-only";
import { dataMp } from "@/lib/dominio/cobranca";

/** Sem as duas variáveis, "Quero este plano" continua abrindo o WhatsApp. */
export const cobrancaAtiva = () => Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN && process.env.MERCADOPAGO_WEBHOOK_SECRET);

export class ErroMp extends Error {
  constructor(public status: number, texto: string) { super(`Mercado Pago ${status}: ${texto}`); }
}

async function chamar<T>(metodo: "GET" | "POST" | "PUT", caminho: string, corpo?: unknown, chave?: string): Promise<T> {
  const r = await fetch((process.env.MERCADOPAGO_API_URL || "https://api.mercadopago.com") + caminho, {
    method: metodo,
    headers: { Authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`, "Content-Type": "application/json", ...(chave ? { "X-Idempotency-Key": chave } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  const texto = await r.text();
  if (!r.ok) throw new ErroMp(r.status, texto.slice(0, 300));
  return JSON.parse(texto) as T;
}

export type AssinaturaMp = { id: string; init_point: string; status: "pending" | "authorized" | "paused" | "cancelled" };
export type SituacaoMp = "esperando" | "pago" | "devolvido" | "cancelado";
export type PagamentoMp = { id: string; situacao: SituacaoMp; valor: number; pagoEm: string | null; codigo?: string };
type OrdemMp = {
  id: string; status: string; total_amount: string; last_updated_date?: string;
  transactions?: { payments?: { payment_method?: { qr_code?: string } }[] };
};
export type CobrancaCartaoMp = { id: number | string; preapproval_id: string; transaction_amount: number | string; debit_date?: string; payment?: { id?: number | string; status?: string } };

/** O mesmo nome para as situações das duas partes da API (pagamentos do cartão e ordens do Pix). */
const SITUACAO: Record<string, SituacaoMp> = {
  approved: "pago", processed: "pago", refunded: "devolvido", charged_back: "devolvido",
  cancelled: "cancelado", canceled: "cancelado", rejected: "cancelado", expired: "cancelado", failed: "cancelado",
};
const situacao = (status: string) => SITUACAO[status] ?? "esperando";
const lerOrdem = (o: OrdemMp): PagamentoMp => ({
  id: o.id, situacao: situacao(o.status), valor: Math.round(Number(o.total_amount) * 100), pagoEm: o.last_updated_date ?? null,
  codigo: o.transactions?.payments?.[0]?.payment_method?.qr_code,
});

const id = (v: string) => encodeURIComponent(v);
export const mp = {
  criarAssinatura: (a: { ref: string; nome: string; valor: number; email: string; comecaEm: number | null; volta: string }) =>
    chamar<AssinaturaMp>("POST", "/preapproval", {
      reason: a.nome,
      external_reference: a.ref,
      payer_email: a.email,
      back_url: a.volta,
      status: "pending",
      auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: a.valor / 100, currency_id: "BRL", ...(a.comecaEm ? { start_date: dataMp(a.comecaEm) } : {}) },
    }, a.ref),
  lerAssinatura: (x: string) => chamar<AssinaturaMp>("GET", `/preapproval/${id(x)}`),
  mudarValor: (x: string, valor: number) => chamar<AssinaturaMp>("PUT", `/preapproval/${id(x)}`, { auto_recurring: { transaction_amount: valor / 100 } }),
  cancelarAssinatura: (x: string) => chamar<AssinaturaMp>("PUT", `/preapproval/${id(x)}`, { status: "cancelled" }),
  cobrancasDoCartao: async (x: string) => (await chamar<{ results?: CobrancaCartaoMp[] }>("GET", `/authorized_payments/search?preapproval_id=${id(x)}&limit=15`)).results ?? [],
  lerCobrancaCartao: (x: string) => chamar<CobrancaCartaoMp>("GET", `/authorized_payments/${id(x)}`),
  /** Pix pela API de ordens: a antiga (/v1/payments) não aceita contas de teste. */
  criarPix: async (p: { ref: string; nome: string; valor: number; email: string; venceEm: number }) => {
    const valor = (p.valor / 100).toFixed(2);
    const minutos = Math.max(31, Math.round((p.venceEm - Date.now()) / 60_000)); // eles aceitam de 30 minutos a 30 dias
    return lerOrdem(await chamar<OrdemMp>("POST", "/v1/orders", {
      type: "online",
      processing_mode: "automatic",
      external_reference: p.ref,
      description: p.nome,
      total_amount: valor,
      payer: { email: p.email },
      transactions: { payments: [{ amount: valor, expiration_time: `PT${minutos}M`, payment_method: { id: "pix", type: "bank_transfer" } }] },
    }, p.ref));
  },
  /** Pix é ordem (número começa com ORD); cobrança do cartão é pagamento. */
  lerPagamento: async (x: string): Promise<PagamentoMp> => {
    if (x.startsWith("ORD")) return lerOrdem(await chamar<OrdemMp>("GET", `/v1/orders/${id(x)}`));
    const p = await chamar<{ status: string; transaction_amount: number; date_approved: string | null }>("GET", `/v1/payments/${id(x)}`);
    return { id: x, situacao: situacao(p.status), valor: Math.round(p.transaction_amount * 100), pagoEm: p.date_approved };
  },
  cancelarPix: (x: string) => chamar<OrdemMp>("POST", `/v1/orders/${id(x)}/cancel`, undefined, `cancelar-${x}`),
};
