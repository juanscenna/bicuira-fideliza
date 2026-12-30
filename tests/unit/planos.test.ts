import { describe, expect, it } from "vitest";
import { ehMaior, inicioDoMesSeguinte, situacaoDoLimite, temAviso, temMensagens, temMetricasCompletas } from "@/lib/dominio/planos";
import { visualInicial, visualNoAr } from "@/temas/editavel/visual";

const DIA = 86_400_000;
const agora = Date.parse("2027-01-20T12:00:00Z");
const ha = (dias: number) => new Date(agora - dias * DIA).toISOString();

describe("o que cada plano inclui", () => {
  it("avisos: nenhum no Grátis, só o prêmio no Essencial, todos no Profissional e no acordo antigo", () => {
    const tipos = ["recompensa_disponivel", "falta_pouco", "sentimos_falta", "recompensa_esquecida"] as const;
    expect(tipos.map((t) => temAviso("gratis", t))).toEqual([false, false, false, false]);
    expect(tipos.map((t) => temAviso("essencial", t))).toEqual([true, false, false, false]);
    expect(tipos.every((t) => temAviso("profissional", t) && temAviso(null, t))).toBe(true);
  });
  it("mensagens próprias e métricas completas só no Profissional e no acordo antigo", () => {
    for (const tem of [temMensagens, temMetricasCompletas]) expect([null, "profissional", "essencial", "gratis"].map((p) => tem(p as never))).toEqual([true, true, false, false]);
  });
  it("sabe o que é subir", () => {
    expect(ehMaior("profissional", "gratis")).toBe(true);
    expect(ehMaior("gratis", "gratis")).toBe(false);
  });
});

describe("limite de clientes ativos", () => {
  it("avisa, dá 15 dias e só então para", () => {
    expect(situacaoDoLimite("gratis", 50, null, agora)).toBeNull();
    expect(situacaoDoLimite("gratis", 51, null, agora)).toMatchObject({ limite: 50, parou: false, para: null });
    expect(situacaoDoLimite("gratis", 51, ha(5), agora)).toMatchObject({ parou: false, para: ha(-10) });
    expect(situacaoDoLimite("gratis", 51, ha(16), agora)).toMatchObject({ parou: true });
    expect(situacaoDoLimite("gratis", 50, ha(16), agora)).toMatchObject({ parou: true });
    expect(situacaoDoLimite("gratis", 49, ha(16), agora)).toBeNull();
    expect(situacaoDoLimite("essencial", 51, ha(16), agora)).toBeNull();
    expect(situacaoDoLimite(null, 9999, null, agora)).toBeNull();
  });
});

describe("troca de plano", () => {
  it("descer vale no dia 1º do mês seguinte, no horário de São Paulo", () => {
    expect(inicioDoMesSeguinte(new Date("2026-12-31T23:00:00Z"))).toBe("2027-01-01T03:00:00.000Z");
    expect(inicioDoMesSeguinte(new Date("2027-01-01T02:00:00Z"))).toBe("2027-01-01T03:00:00.000Z");
    expect(inicioDoMesSeguinte(new Date("2027-01-01T04:00:00Z"))).toBe("2027-02-01T03:00:00.000Z");
  });
  it("o visual do plano maior fica guardado e volta com ele", () => {
    const id = "e0000000-0000-4000-8000-000000000001";
    const visual = { ...visualInicial("cafe"), modelo: "praia", destaque: "#F08A3C", foto: `${id}/${id}.jpg` };
    const ver = (plano: string | null, teste_ate: string | null = null) => visualNoAr({ id, visual, plano, teste_ate });
    expect(ver("gratis")).toMatchObject({ modelo: "limpo", destaque: null, foto: null, cor: visual.cor });
    expect(ver("essencial")).toMatchObject({ modelo: "praia", destaque: "#F08A3C", foto: null });
    for (const v of [ver("profissional"), ver(null), ver("gratis", "2999-01-01T00:00:00Z")]) expect(v).toMatchObject({ modelo: "praia", foto: visual.foto });
  });
});
