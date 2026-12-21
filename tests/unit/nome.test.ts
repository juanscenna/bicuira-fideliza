import { describe, expect, it } from "vitest";
import { mesmoPrimeiroNome, primeiroNome } from "@/lib/dominio/nome";

describe("primeiro nome", () => {
  it.each([
    ["João Pedro Souza", "joao"],
    ["  MARIA   da Silva ", "maria"],
    ["Ângela", "angela"],
    ["Zé", "ze"],
    ["", ""],
  ])("%s → %s", (entrada, esperado) => {
    expect(primeiroNome(entrada)).toBe(esperado);
  });

  it("aceita sem acento, maiúsculas e só o primeiro nome", () => {
    expect(mesmoPrimeiroNome("joao", "João Pedro Souza")).toBe(true);
    expect(mesmoPrimeiroNome("JOÃO SOUZA", "João Pedro")).toBe(true);
  });

  it("recusa outro nome, sobrenome no lugar do nome e vazio", () => {
    expect(mesmoPrimeiroNome("Pedro", "João Pedro")).toBe(false);
    expect(mesmoPrimeiroNome("Jo", "João")).toBe(false);
    expect(mesmoPrimeiroNome("", "")).toBe(false);
    expect(mesmoPrimeiroNome("   ", "Ana")).toBe(false);
  });
});
