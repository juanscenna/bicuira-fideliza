import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Client } from "pg";
import { LIMITE_CLIENTES } from "@/lib/dominio/planos";
import { comoAnonimo, comoSistema, comoUsuario, conectar, deveFalhar } from "./ajuda";

const DONO = "a0000000-0000-4000-8000-000000000002";
const CASA = "e0000000-0000-4000-8000-000000000001";
let db: Client;

beforeAll(async () => { db = await conectar(); });
afterAll(async () => { await db.end(); });
beforeEach(async () => {
  await db.query("begin");
  await db.query("update planos set ativo = true where estabelecimento_id = $1", [CASA]);
});
afterEach(async () => { await db.query("rollback"); });

const casa = (campos: string) => db.query(`update estabelecimentos set ${campos} where id = $1`, [CASA]);
const lerCasa = async () => (await db.query("select * from estabelecimentos where id = $1", [CASA])).rows[0];
const conferir = async () => (await db.query("select conferir_planos() as id")).rows.map((r) => r.id);
const cadastrar = async (n: number, plano = "turista") =>
  (await db.query("select cadastrar_cliente('restaurante-teste', 'Teste Limite', $1, $2, null) as r", [`+55489666${String(n).padStart(5, "0")}`, plano])).rows[0].r;
/** n clientes ativos no total (os que já existem deixam de contar) */
async function ativos(n: number) {
  await db.query("update clientes set ultima_visita_em = now() - interval '91 days' where estabelecimento_id = $1", [CASA]);
  await db.query(
    `insert into clientes (estabelecimento_id, nome, telefone, codigo, plano_tipo, ultima_visita_em)
     select $1, 'Ativo', '+55479' || lpad(i::text, 8, '0'), 'W' || lpad(i::text, 4, '0'), 'morador', now() from generate_series(1, $2::int) i`, [CASA, n]);
}

describe("limites dos planos", () => {
  it("banco e tela usam os mesmos números", async () => {
    for (const [p, n] of Object.entries(LIMITE_CLIENTES)) expect((await db.query("select limite_de_clientes($1) as n", [p])).rows[0].n).toBe(n);
  });

  it("passou do limite: 15 dias de folga, depois só os novos param", async () => {
    await casa("plano = 'gratis', teste_ate = null");
    await ativos(51);
    await conferir();
    expect((await lerCasa()).limite_passou_em).not.toBeNull();
    expect(await cadastrar(1)).toMatchObject({ status: "criado" });
    await casa("limite_passou_em = now() - interval '16 days'");
    expect(await cadastrar(2)).toEqual({ status: "limite" });
    expect(await cadastrar(1)).toMatchObject({ status: "existente" });
    // rodar de novo não recomeça a contagem
    await conferir();
    expect(await cadastrar(2)).toEqual({ status: "limite" });
    // subiu de plano: volta na hora
    await casa("plano = 'essencial'");
    expect(await cadastrar(2)).toMatchObject({ status: "criado" });
    await conferir();
    expect((await lerCasa()).limite_passou_em).toBeNull();
  });

  it("no teste vale o limite do Profissional, e o acordo antigo não tem limite", async () => {
    await ativos(51);
    await casa("plano = 'gratis', teste_ate = now() + interval '3 days'");
    await conferir();
    expect((await lerCasa()).limite_passou_em).toBeNull();
    await casa("plano = null, teste_ate = null, limite_passou_em = now() - interval '99 days'");
    expect(await cadastrar(3)).toMatchObject({ status: "criado" });
  });

  it("morador e turista só são separados no Profissional; quem já é turista continua", async () => {
    const tipo = async (r: { token: string }) => (await db.query("select plano_tipo from clientes where token_cartao = $1", [r.token])).rows[0].plano_tipo;
    await casa("plano = 'profissional'");
    const antigo = await cadastrar(4);
    expect(await tipo(antigo)).toBe("turista");
    await casa("plano = 'essencial'");
    expect(await tipo(await cadastrar(5))).toBe("morador");
    expect(await tipo(antigo)).toBe("turista");
    await casa("plano = null");
    expect(await tipo(await cadastrar(6))).toBe("turista");
  });
});

describe("tarefa agendada", () => {
  it("aplica a troca marcada só na data e avisa quais cartões mudaram, uma vez", async () => {
    await casa("plano = 'profissional', plano_novo = 'essencial', plano_muda_em = now() + interval '1 day'");
    expect(await conferir()).toContain(CASA);
    expect((await lerCasa()).plano).toBe("profissional");
    expect(await conferir()).not.toContain(CASA);
    await casa("plano_muda_em = now()");
    expect(await conferir()).toContain(CASA);
    expect(await lerCasa()).toMatchObject({ plano: "essencial", plano_novo: null, plano_muda_em: null });
  });
  it("o fim do teste também conta como mudança", async () => {
    await casa("plano = 'gratis', teste_ate = now() + interval '1 day'");
    await conferir();
    await casa("teste_ate = now() - interval '1 minute'");
    expect(await conferir()).toContain(CASA);
  });
});

describe("quem pode", () => {
  it("dono e visitante não chamam as funções de plano nem mudam o próprio plano", async () => {
    await comoUsuario(db, DONO);
    for (const f of ["conferir_planos()", `clientes_ativos('${CASA}')`, `aceita_clientes('${CASA}')`]) expect(await deveFalhar(db, `select ${f}`)).toMatch(/permission denied/);
    expect((await db.query("update estabelecimentos set plano = 'profissional', limite_passou_em = null")).rowCount).toBe(0);
    await comoAnonimo(db);
    expect(await deveFalhar(db, "select conferir_planos()")).toMatch(/permission denied/);
    await comoSistema(db);
  });
});
