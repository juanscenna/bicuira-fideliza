import { describe, expect, it } from "vitest";
import { contraste } from "@/lib/tema";
import { tamanhoPng } from "@/lib/dominio/png";
import { DESENHO_SELO } from "@/temas/editavel/icones";
import { iconeSvg } from "@/temas/editavel/tracos";
import { bloqueios, estiloDo, faixaDo, ICONES_SELO, lerVisual, MODELOS, visualInicial, visualNoPlano, type Visual } from "@/temas/editavel/visual";

const ID = "e0000000-0000-4000-8000-000000000001";
const base: Visual = { modelo: "limpo", cor: "#1F6F5C", destaque: null, icone: "cafe", logo: null, selo: null, foto: null };

describe("visual do editor", () => {
  it("mantém os textos legíveis com qualquer cor, em todos os modelos", () => {
    const canais = ["00", "55", "AA", "FF"];
    const cores = canais.flatMap((r) => canais.flatMap((g) => canais.map((b) => `#${r}${g}${b}`)));
    for (const modelo of MODELOS)
      for (const cor of cores) {
        const e = estiloDo({ ...base, modelo, cor });
        const caso = `${modelo} ${cor}`;
        expect(contraste(e.texto, e.fundo), caso).toBeGreaterThanOrEqual(4.5);
        expect(contraste(e.suave, e.fundo), caso).toBeGreaterThanOrEqual(4.5);
        expect(contraste(e.acento, e.fundo), caso).toBeGreaterThanOrEqual(4.5);
        expect(contraste(e.sobreAcento, e.acento), caso).toBeGreaterThanOrEqual(4.5);
        // selo cheio: visível no fundo, com desenho nítido dentro; no Café o traço é a própria cor
        expect(contraste(e.destaque, e.fundo), caso).toBeGreaterThanOrEqual(modelo === "cafe" ? 3 : 2);
        expect(contraste(e.sobreDestaque, e.destaque), caso).toBeGreaterThanOrEqual(3);
      }
  });

  it("aceita só campos válidos e logo da própria casa", () => {
    const logo = `${ID}/a0000000-0000-4000-8000-00000000000a.png`;
    expect(lerVisual({ ...base, logo, extra: "x" }, ID)).toEqual({ ...base, logo });
    expect(lerVisual({ ...base, logo }, "e0000000-0000-4000-8000-000000000002")).toBeNull();
    expect(lerVisual({ ...base, logo: `${ID}/../x.png` }, ID)).toBeNull();
    expect(lerVisual({ ...base, cor: "red;background:url(x)" }, ID)).toBeNull();
    expect(lerVisual({ ...base, modelo: "outro" }, ID)).toBeNull();
    expect(lerVisual({ ...base, icone: "constructor" }, ID)).toBeNull();
    expect(lerVisual(null, ID)).toBeNull();
    expect(lerVisual(visualInicial("cafe"), ID)).toEqual({ ...base, icone: "cafe" });
  });

  it("bloqueia só o que o plano Grátis não inclui", () => {
    const completo: Visual = { ...base, modelo: "praia", destaque: "#F08A3C" };
    expect(bloqueios(base, "gratis")).toEqual([]);
    expect(bloqueios(completo, "gratis").map((b) => b.plano)).toEqual(["essencial", "essencial"]);
    for (const plano of ["essencial", "profissional", null] as const) expect(bloqueios(completo, plano)).toEqual([]);
  });

  it("selo próprio e foto são do Profissional, e saem ao usar só o que o plano inclui", () => {
    const criado: Visual = { ...base, modelo: "praia", selo: `${ID}/a0000000-0000-4000-8000-00000000000a.png`, foto: `${ID}/a0000000-0000-4000-8000-00000000000b.jpg` };
    expect(lerVisual(criado, ID)).toEqual(criado);
    expect(lerVisual({ ...criado, foto: criado.selo }, ID)).toBeNull();
    expect(bloqueios(criado, "essencial").map((b) => b.plano)).toEqual(["profissional", "profissional"]);
    for (const plano of ["profissional", null] as const) expect(bloqueios(criado, plano)).toEqual([]);
    for (const plano of ["gratis", "essencial"] as const) expect(bloqueios(visualNoPlano(criado, plano), plano)).toEqual([]);
    expect(visualNoPlano(criado, "essencial").modelo).toBe("praia");
  });

  it("lê visual guardado antes de existirem selo e foto", () => {
    const antigo = { modelo: base.modelo, cor: base.cor, destaque: base.destaque, icone: base.icone, logo: base.logo };
    expect(lerVisual(antigo, ID)).toEqual(base);
  });

  it("tem desenho para todos os ícones, no cartão e no Wallet", () => {
    for (const i of ICONES_SELO) {
      expect(DESENHO_SELO[i].nome).toBeTruthy();
      expect(Buffer.from(iconeSvg(i, "#FFFFFF").split(",")[1], "base64").toString()).toContain("<path");
    }
  });

  it("leva as cores do cartão para o Wallet", () => {
    const e = estiloDo({ ...base, modelo: "praia", destaque: "#F08A3C" });
    expect(faixaDo({ ...base, modelo: "praia", destaque: "#F08A3C" })).toMatchObject({ fundo: e.fundo, pilula: e.acento, aro: e.destaque });
  });
});

describe("tamanhoPng", () => {
  it("lê o cabeçalho e recusa o que não é PNG", () => {
    const png = Buffer.from("89504e470d0a1a0a0000000d4948445200000320000000c8", "hex");
    expect(tamanhoPng(png)).toEqual({ largura: 800, altura: 200 });
    expect(tamanhoPng(Buffer.from("<svg onload=alert(1)></svg>".padEnd(40)))).toBeNull();
  });
});
