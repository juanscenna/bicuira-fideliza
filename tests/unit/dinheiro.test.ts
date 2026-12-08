import { describe, expect, it } from "vitest";
import { formatarPercentual, formatarReais, lerPercentual, lerReais, percentualDe } from "@/lib/dominio/dinheiro";

describe("dinheiro", () => {
  it.each([
    ["15", 1500],
    ["15,5", 1550],
    ["15,50", 1550],
    ["R$ 15,00", 1500],
    ["1.234,56", 123456],
    ["1.234", 123400],
    ["15.50", 1550],
    ["0", 0],
  ])("lê %s como %i centavos", (texto, centavos) => {
    expect(lerReais(texto)).toBe(centavos);
  });

  it.each(["", "abc", "15,555", "-3", "1,2,3"])("recusa %s", (texto) => {
    expect(lerReais(texto)).toBeNull();
  });

  it("formata em reais", () => {
    expect(formatarReais(1500).replace(/\s/g, " ")).toBe("R$ 15,00");
  });
});

describe("percentual sobre o consumo", () => {
  it("calcula 1,5% em centavos, arredondando", () => {
    expect(percentualDe(1842000, 1.5)).toBe(27630);
    expect(percentualDe(4290, 1.5)).toBe(64); // 64,35 centavos
    expect(percentualDe(0, 1.5)).toBe(0);
    expect(percentualDe(10000, 2)).toBe(200);
  });
  it("formata e lê o percentual", () => {
    expect(formatarPercentual(1.5)).toBe("1,5%");
    expect(formatarPercentual(2)).toBe("2%");
    expect(lerPercentual("1,5")).toBe(1.5);
    expect(lerPercentual("1.5%")).toBe(1.5);
    expect(lerPercentual("abc")).toBeNull();
    expect(lerPercentual("150")).toBeNull();
  });
});
