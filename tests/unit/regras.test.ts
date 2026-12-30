import { describe, expect, it } from "vitest";
import { TIPOS_NEGOCIO, type TipoNegocio } from "@/lib/dominio/negocio";
import { bloqueiosRegras, comNegocio, errosRegras, grupoUnico, lerRegras, planoNecessario, regrasDoBanco, regrasNoPlano, regrasParaPublicar, type LinhaRegras, type Regras } from "@/lib/dominio/regras";

const base: Regras = {
  tipo_negocio: "restaurante", modelo: "selos", separado: false,
  geral: { meta: 10, recompensa: "1 prato" }, turista: { meta: 5, recompensa: "1 sobremesa" },
  gasto_minimo_centavos: 1500, pontos_por_real: 1, premios: [],
};
const linha: LinhaRegras = {
  tipo_negocio: "restaurante", modelo: "selos", gasto_minimo_centavos: 1500, pontos_por_real: 1,
  planos: [
    { tipo: "turista", ativo: false, carimbos_meta: 5, recompensa_texto: "1 sobremesa" },
    { tipo: "morador", ativo: true, carimbos_meta: 10, recompensa_texto: "1 prato" },
  ],
  premios: [],
};

describe("regras do cartão", () => {
  it("lê do banco e do rascunho do mesmo jeito", () => {
    expect(regrasDoBanco(linha)).toEqual(base);
    expect(lerRegras(JSON.parse(JSON.stringify(base)))).toEqual(base);
  });

  it("recusa formato estranho e deixa campo incompleto só no rascunho", () => {
    for (const v of [null, [], { ...base, modelo: "cashback" }, { ...base, tipo_negocio: "toString" }, { ...base, geral: null }, { ...base, premios: "x" }]) expect(lerRegras(v)).toBeNull();
    const incompleta = lerRegras({ ...base, geral: { meta: 7.5, recompensa: " " }, gasto_minimo_centavos: -1 })!;
    expect(incompleta.geral.meta).toBeNull();
    expect(Object.keys(errosRegras(incompleta)).sort()).toEqual(["gasto_minimo", "meta", "recompensa"]);
    expect(errosRegras(base)).toEqual({});
  });

  it("pontos: exige prêmio completo", () => {
    const pontos: Regras = { ...base, modelo: "pontos" };
    expect(errosRegras(pontos).premios).toBeTruthy();
    expect(errosRegras({ ...pontos, premios: [{ nome: "Café", pontos: null }] }).premios).toBeTruthy();
    expect(errosRegras({ ...pontos, premios: [{ nome: "Café", pontos: 50 }] })).toEqual({});
  });

  it("prêmio com mudança marcada aparece como vai ficar", () => {
    const p = { ativo: true, mudanca_em: "2027-01-29T12:00:00Z" };
    const r = regrasDoBanco({ ...linha, modelo: "pontos", premios: [{ id: "a", nome: "Refri", pontos: 100, pontos_novo: 150, ...p }, { id: "b", nome: "Doce", pontos: 80, pontos_novo: null, ...p }] });
    expect(r.premios).toEqual([{ id: "a", nome: "Refri", pontos: 150 }]);
  });

  it("limites por plano: prêmios e morador/turista", () => {
    const premios = Array.from({ length: 4 }, (_, i) => ({ nome: `Prêmio ${i}`, pontos: 100 * (i + 1) }));
    const r: Regras = { ...base, modelo: "pontos", premios };
    expect(planoNecessario(bloqueiosRegras({ ...r, premios: premios.slice(0, 3) }, "gratis"))).toBe("Essencial");
    expect(planoNecessario(bloqueiosRegras(r, "gratis"))).toBe("Profissional");
    expect(bloqueiosRegras({ ...r, separado: true }, "essencial")).toHaveLength(2);
    for (const plano of ["profissional", null] as const) expect(bloqueiosRegras({ ...r, separado: true }, plano)).toEqual([]);
    for (const plano of ["gratis", "essencial"] as const) expect(bloqueiosRegras(regrasNoPlano({ ...r, separado: true }, plano), plano)).toEqual([]);
  });

  it("trocar o negócio muda a sugestão, nunca o que o dono escreveu", () => {
    expect(comNegocio(base, "cafe", false)).toMatchObject({ geral: { recompensa: "1 café" }, gasto_minimo_centavos: 1000 });
    expect(comNegocio({ ...base, geral: { meta: 8, recompensa: "1 pudim" } }, "cafe", false).geral).toEqual({ meta: 8, recompensa: "1 pudim" });
    expect(comNegocio(base, "cafe", true).geral).toEqual(base.geral);
    expect(comNegocio(base, "pousada", true).gasto_minimo_centavos).toBe(0);
    for (const t of Object.keys(TIPOS_NEGOCIO) as TipoNegocio[]) expect(errosRegras(comNegocio(base, t, false)), t).toEqual({});
  });

  it("regra única vai para os dois grupos, com um só ligado", () => {
    expect(grupoUnico(linha.planos, "restaurante")).toBe("morador");
    expect(grupoUnico(linha.planos.map((p) => ({ ...p, ativo: true })), "pousada")).toBe("turista");
    const r = regrasParaPublicar(base, "morador");
    expect(r.planos).toEqual({ morador: { ativo: true, meta: 10, recompensa: "1 prato" }, turista: { ativo: false, meta: 10, recompensa: "1 prato" } });
    expect(regrasParaPublicar({ ...base, separado: true }, "morador").planos.turista).toEqual({ ativo: true, meta: 5, recompensa: "1 sobremesa" });
  });
});
