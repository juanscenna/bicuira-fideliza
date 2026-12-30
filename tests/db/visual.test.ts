import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import type { Client } from "pg";
import { comoAnonimo, comoUsuario, conectar, deveFalhar } from "./ajuda";

// visual e plano do estabelecimento: o dono lê o seu, mas só o servidor grava
const DONO = "a0000000-0000-4000-8000-000000000002";
const CASA = "e0000000-0000-4000-8000-000000000001";
const OUTRA = "e0000000-0000-4000-8000-000000000002";
let db: Client;

beforeAll(async () => { db = await conectar(); });
afterAll(async () => { await db.end(); });
beforeEach(async () => { await db.query("begin"); });
afterEach(async () => { await db.query("rollback"); });

it("dono não muda o próprio plano nem o visual direto na tabela", async () => {
  await comoUsuario(db, DONO);
  const r = await db.query("update public.estabelecimentos set plano = 'profissional', visual = '{}' where id = $1", [CASA]);
  expect(r.rowCount).toBe(0);
});

it("dono lê o próprio rascunho e não o de outra casa", async () => {
  await db.query("update public.estabelecimentos set visual_rascunho = '{\"modelo\":\"praia\"}'");
  await comoUsuario(db, DONO);
  const { rows } = await db.query("select id, visual_rascunho from public.estabelecimentos where id in ($1, $2)", [CASA, OUTRA]);
  expect(rows).toEqual([{ id: CASA, visual_rascunho: { modelo: "praia" } }]);
});

it("visitante sem login não lê rascunho", async () => {
  await comoAnonimo(db);
  const { rows } = await db.query("select visual_rascunho from public.estabelecimentos").catch(() => ({ rows: [] }));
  expect(rows).toEqual([]);
});

it("recusa plano desconhecido e visual que não é objeto", async () => {
  await deveFalhar(db, "update public.estabelecimentos set plano = 'rede'");
  await deveFalhar(db, "update public.estabelecimentos set visual = '[1]'");
});
