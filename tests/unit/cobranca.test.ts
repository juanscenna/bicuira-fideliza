import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { acabou, assinaturaConfere, avisoDoMomento, dataMp } from "@/lib/dominio/cobranca";
import { PRECO_CENTAVOS, PRECO_MENSAL } from "@/lib/dominio/planos";
import { formatarReais } from "@/lib/dominio/dinheiro";

const vence = "2027-02-10T15:00:00Z";
const em = (dias: number) => Date.parse(vence) + dias * 86_400_000;

describe("mensalidade", () => {
  it("o preço cobrado é o preço mostrado", () => {
    for (const p of ["essencial", "profissional"] as const) expect(formatarReais(PRECO_CENTAVOS[p]).replace(/\s/g, " ")).toBe(PRECO_MENSAL[p]);
  });
  it("cada aviso no seu dia", () => {
    expect([-6, -5, -1, 0, 2, 3, 6.9, 7].map((d) => avisoDoMomento("pix", vence, em(d)))).toEqual([null, "pix_gerado", "pix_gerado", "pix_vence", "pix_vence", "pix_atrasado", "pix_atrasado", null]);
    expect([-1, 0, 0.9, 1, 6.9, 7].map((d) => avisoDoMomento("cartao", vence, em(d)))).toEqual([null, null, null, "cartao_falhou", "cartao_falhou", null]);
    expect([acabou(vence, em(6.9)), acabou(vence, em(7))]).toEqual([false, true]);
  });
  it("data no formato do Mercado Pago é o mesmo instante", () => {
    expect(dataMp(Date.parse(vence))).toBe("2027-02-10T12:00:00.000-03:00");
    expect(Date.parse(dataMp(Date.parse(vence)))).toBe(Date.parse(vence));
  });
  it("aviso falso, trocado ou sem assinatura não passa", () => {
    const segredo = "s3gredo";
    const assinar = (texto: string) => `ts=1742505638683,v1=${createHmac("sha256", segredo).update(texto).digest("hex")}`;
    const boa = assinar("id:ABC9;request-id:r1;ts:1742505638683;");
    const base = { assinatura: boa, pedido: "r1", id: "ABC9", segredo };
    expect(assinaturaConfere(base)).toBe(true);
    expect(assinaturaConfere({ ...base, assinatura: assinar("id:abc9;request-id:r1;ts:1742505638683;") })).toBe(true);
    expect(assinaturaConfere({ ...base, pedido: null, assinatura: assinar("id:ABC9;ts:1742505638683;") })).toBe(true);
    for (const x of [{ id: "ABC8" }, { pedido: "r2" }, { segredo: "outro" }, { assinatura: null }, { assinatura: "" }, { assinatura: "ts=1,v1=" }, { assinatura: boa.replace("ts=17", "ts=18") }]) expect(assinaturaConfere({ ...base, ...x }), JSON.stringify(x)).toBe(false);
  });
});
