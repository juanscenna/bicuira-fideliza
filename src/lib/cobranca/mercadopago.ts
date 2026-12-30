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
export type PagamentoMp = {
  id: number | string;
  status: string;
  transaction_amount: number;
  date_approved: string | null;
  point_of_interaction?: { transaction_data?: { qr_code?: string } };
};
export type CobrancaCartaoMp = { id: number | string; preapproval_id: string; transaction_amount: number | string; debit_date?: string; payment?: { id?: number | string; status?: string } };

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
  criarPix: (p: { ref: string; nome: string; valor: number; email: string; venceEm: number }) =>
    chamar<PagamentoMp>("POST", "/v1/payments", {
      transaction_amount: p.valor / 100,
      description: p.nome,
      payment_method_id: "pix",
      external_reference: p.ref,
      date_of_expiration: dataMp(p.venceEm),
      payer: { email: p.email },
    }, p.ref),
  lerPagamento: (x: string) => chamar<PagamentoMp>("GET", `/v1/payments/${id(x)}`),
  cancelarPagamento: (x: string) => chamar<PagamentoMp>("PUT", `/v1/payments/${id(x)}`, { status: "cancelled" }),
};
