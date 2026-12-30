import { describe, expect, it } from "vitest";
import { lerCodigo, lerEmail, lerNomeCasa } from "@/lib/dominio/conta";
import { validarSlug } from "@/lib/dominio/estabelecimento";
import { planoAtual } from "@/temas/editavel/visual";

describe("conta do dono", () => {
  it("lê o e-mail e recusa o que não serve", () => {
    expect(lerEmail(" Dono@Casa.com.br ")).toBe("dono@casa.com.br");
    for (const ruim of ["", "dono", "dono@casa", "a b@casa.com", "a@b.com,c@d.com", "Nome <a@b.com>", `${"a".repeat(250)}@b.com`]) expect(lerEmail(ruim)).toBeNull();
  });
  it("aceita o código colado com espaço", () => {
    expect(lerCodigo("123 456")).toBe("123456");
    expect(lerCodigo("12345")).toBeNull();
    expect(lerCodigo("")).toBeNull();
  });
  it("limpa o nome da casa", () => {
    expect(lerNomeCasa("  Bar\n do\u200b  Zé ")).toBe("Bar do Zé");
  });
  it("as páginas do cadastro não viram endereço de casa", () => {
    for (const s of ["comecar", "termos", "planos", "ajuda"]) expect(validarSlug(s)).toMatch(/reservado/);
  });
  it("o teste dá o Profissional até a data; acordo antigo segue sem limites", () => {
    const agora = Date.parse("2027-01-10T12:00:00Z");
    expect(planoAtual({ plano: "gratis", teste_ate: "2027-01-29T00:00:00Z" }, agora)).toBe("profissional");
    expect(planoAtual({ plano: "gratis", teste_ate: "2027-01-01T00:00:00Z" }, agora)).toBe("gratis");
    expect(planoAtual({ plano: "essencial", teste_ate: null }, agora)).toBe("essencial");
    expect(planoAtual({ plano: null, teste_ate: null }, agora)).toBeNull();
  });
});
