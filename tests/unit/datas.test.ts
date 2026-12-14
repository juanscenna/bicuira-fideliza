import { describe, expect, it } from "vitest";
import { formatarMes, inicioDoMes } from "@/lib/dominio/datas";

describe("meses (cartão de pousada)", () => {
  it("início do mês no horário de Brasília", () => {
    expect(inicioDoMes(new Date("2026-12-15T15:00:00Z"))).toBe("2026-12-01T03:00:00.000Z");
    // 1º de janeiro às 01:00 UTC ainda é 31 de dezembro em Brasília
    expect(inicioDoMes(new Date("2027-01-01T01:00:00Z"))).toBe("2026-12-01T03:00:00.000Z");
  });
  it("nome do mês", () => {
    expect(formatarMes("2026-12-01")).toBe("dezembro de 2026");
  });
});
