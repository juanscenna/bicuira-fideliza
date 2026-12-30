import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEMAS_AJUDA } from "@/components/ajuda/conteudo";

const perguntas = TEMAS_AJUDA.flatMap((t) => t.perguntas);
const ler = (pasta: string): string =>
  readdirSync(pasta).map((n) => `${pasta}/${n}`).map((c) => (statSync(c).isDirectory() ? ler(c) : c.includes("components/ajuda") ? "" : readFileSync(c, "utf8"))).join("\n");

describe("página de ajuda", () => {
  it("cada resposta tem endereço próprio e conteúdo", () => {
    expect(new Set(perguntas.map((p) => p.id)).size).toBe(perguntas.length);
    for (const p of perguntas) expect(p.passos?.length || p.texto?.length, p.id).toBeTruthy();
  });
  it("os atalhos levam a telas que existem", () => {
    for (const p of perguntas) if (p.tela) expect(existsSync(`src/app${p.tela.href.split(/[?#]/)[0]}/page.tsx`), p.tela.href).toBe(true);
  });
  it("todo botão citado entre aspas existe com esse nome no sistema", () => {
    const codigo = ler("src");
    const citados = perguntas.flatMap((p) => [...(p.passos ?? []), ...(p.texto ?? [])]).flatMap((t) => [...t.matchAll(/“([^”]+)”/g)].map((m) => m[1]));
    expect(citados.length).toBeGreaterThan(20);
    expect(citados.filter((c) => !codigo.includes(c))).toEqual([]);
  });
});
