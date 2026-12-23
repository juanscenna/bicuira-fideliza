import { describe, expect, it } from "vitest";
import { celula } from "@/lib/dominio/csv";

describe("célula da planilha", () => {
  it("nome com vírgula ou ponto e vírgula fica numa célula só", () => {
    expect(celula("Gil,=8+8,")).toBe('"Gil,=8+8,"');
    expect(celula("Ana;=2+2")).toBe('"Ana;=2+2"');
  });
  it("não deixa a célula começar com fórmula e dobra as aspas", () => {
    expect(celula("=1+1")).toBe(`"'=1+1"`);
    expect(celula('+a"b')).toBe(`"'+a""b"`);
  });
});
