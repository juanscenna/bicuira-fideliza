import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Client } from "pg";
import { comoAnonimo, comoSistema, comoUsuario, conectar, deveFalhar } from "./ajuda";

const NOVO = "a0000000-0000-4000-8000-0000000000aa";
const OUTRO = "a0000000-0000-4000-8000-0000000000ab";
const CRIAR = "select criar_casa($1, $2, $3, $4, 1) as id";
let db: Client;

beforeAll(async () => { db = await conectar(); });
afterAll(async () => { await db.end(); });
beforeEach(async () => {
  await db.query("begin");
  for (const [id, email] of [[NOVO, "novo@casa.test"], [OUTRO, "outro@casa.test"]]) await db.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);
});
afterEach(async () => { await db.query("rollback"); });

describe("autocadastro", () => {
  it("cria a casa em teste, com uma regra só, e o dono vê apenas a dele", async () => {
    const id = (await db.query(CRIAR, [NOVO, " Café Novo ", "cafe-novo", "oi@casa.test"])).rows[0].id;
    await comoUsuario(db, NOVO);
    const { rows } = await db.query("select id, nome, plano, teste_ate > now() + interval '29 days' as teste, termos_versao, percentual_consumo::float as pct from estabelecimentos");
    expect(rows).toEqual([{ id, nome: "Café Novo", plano: "gratis", teste: true, termos_versao: 1, pct: 0 }]);
    expect((await db.query("select tipo, ativo from planos order by tipo")).rows).toEqual([{ tipo: "morador", ativo: true }, { tipo: "turista", ativo: false }]);
  });

  it("o dono não muda o próprio plano nem o fim do teste", async () => {
    await db.query(CRIAR, [NOVO, "Café Novo", "cafe-novo", "oi@casa.test"]);
    await comoUsuario(db, NOVO);
    expect((await db.query("update estabelecimentos set plano = 'profissional', teste_ate = '2099-01-01'")).rowCount).toBe(0);
  });

  it("um login tem uma casa só, e a segunda tentativa não deixa sobra", async () => {
    await db.query(CRIAR, [NOVO, "Café Novo", "cafe-novo", "oi@casa.test"]);
    expect(await deveFalhar(db, CRIAR, [NOVO, "Outra", "cafe-novo-dois", "oi@casa.test"])).toMatch(/perfis_pkey/);
    expect((await db.query("select 1 from estabelecimentos where slug = 'cafe-novo-dois'")).rowCount).toBe(0);
  });

  it("recusa endereço repetido ou do sistema", async () => {
    await db.query(CRIAR, [NOVO, "Café Novo", "cafe-novo", "oi@casa.test"]);
    expect(await deveFalhar(db, CRIAR, [OUTRO, "Outro", "cafe-novo", "oi@casa.test"])).toMatch(/slug_key/);
    expect(await deveFalhar(db, CRIAR, [OUTRO, "Outro", "comecar", "oi@casa.test"])).toMatch(/slug_paginas/);
  });

  it("só o servidor pode chamar", async () => {
    await comoUsuario(db, NOVO);
    expect(await deveFalhar(db, CRIAR, [NOVO, "X1", "casa-x", "oi@casa.test"])).toMatch(/permission denied/);
    await comoAnonimo(db);
    expect(await deveFalhar(db, CRIAR, [NOVO, "X1", "casa-x", "oi@casa.test"])).toMatch(/permission denied/);
    await comoSistema(db);
  });
});
