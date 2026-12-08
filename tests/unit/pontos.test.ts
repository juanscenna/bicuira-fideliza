import { describe, expect, it } from "vitest";
import { formatarPontos, pontosDaVisita, situacaoPontos, statusPontos } from "@/lib/dominio/pontos";

const escada = [
  { id: "c", nome: "Prato", pontos: 1000 },
  { id: "a", nome: "Refri", pontos: 100 },
  { id: "b", nome: "Sobremesa", pontos: 200 },
];

describe("pontos", () => {
  it("R$ 1 = N pontos, centavos para baixo, a partir do mínimo", () => {
    expect(pontosDaVisita(4299, { porReal: 1, gastoMinimo: 0 })).toBe(42);
    expect(pontosDaVisita(4299, { porReal: 2, gastoMinimo: 0 })).toBe(84);
    expect(pontosDaVisita(999, { porReal: 1, gastoMinimo: 1000 })).toBe(0);
    expect(pontosDaVisita(99, { porReal: 1, gastoMinimo: 0 })).toBe(0);
  });

  it("barra vai até o próximo prêmio ainda não alcançado", () => {
    const s = situacaoPontos(142, escada);
    expect(s.liberados.map((p) => p.nome)).toEqual(["Refri"]);
    expect(s.proximo).toMatchObject({ nome: "Sobremesa", faltam: 58 });
    expect(s.progresso).toBeCloseTo(0.42);
    expect(statusPontos(142, escada)).toBe("Faltam 58 para Sobremesa");
  });

  it("todos liberados", () => {
    expect(situacaoPontos(1500, escada).proximo).toBeNull();
    expect(statusPontos(1500, escada)).toBe("Liberado: Prato");
    expect(statusPontos(0, [])).toBe("Prêmios em breve");
  });

  it("singular e plural", () => {
    expect(formatarPontos(1)).toBe("1 ponto");
    expect(formatarPontos(1000)).toBe("1.000 pontos");
  });
});
