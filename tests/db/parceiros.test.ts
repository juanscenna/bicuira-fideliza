// Cartão de pousada: o gasto do hóspede vai para o cartão da pousada parceira, que recebe cashback
// sobre o total do mês. Mês pago fica congelado. Consumo entra na base do percentual da Bicuíra.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Client } from "pg";
import { comoAnonimo, comoSistema, comoUsuario, conectar, deveFalhar } from "./ajuda";

const ESTAB = "77777777-0000-4000-8000-0000000000c1";
const OUTRO = "77777777-0000-4000-8000-0000000000c2";
const DONO = "88888888-0000-4000-8000-0000000000c1";
const DONO_OUTRO = "88888888-0000-4000-8000-0000000000c2";
let db: Client;
let pousada: string;

beforeAll(async () => {
  db = await conectar();
});
afterAll(async () => {
  await db.end();
});

beforeEach(async () => {
  await db.query("begin");
  await comoSistema(db);
  await db.query(`insert into auth.users (id, email) values ($1, 'c1@t.test'), ($2, 'c2@t.test')`, [DONO, DONO_OUTRO]);
  await db.query(
    `insert into estabelecimentos (id, slug, nome, modelo, parceiros_ativo) values
       ($1, 'cafe-a', 'Café A', 'pontos', true), ($2, 'cafe-b', 'Café B', 'pontos', false)`,
    [ESTAB, OUTRO],
  );
  await db.query(`insert into perfis (user_id, papel, estabelecimento_id) values ($1, 'dono', $2), ($3, 'dono', $4)`, [DONO, ESTAB, DONO_OUTRO, OUTRO]);
  await comoUsuario(db, DONO);
  pousada = (await db.query("select criar_parceiro('Pousada Teste', 10, 'Ana 48 99999-0000') as id")).rows[0].id;
});
afterEach(async () => {
  await db.query("rollback");
});

const lancar = (centavos: number, p = pousada) => db.query("select registrar_gasto_parceiro($1, $2, 'quarto 3') as id", [p, centavos]);
const extrato = async () =>
  (await db.query("select mes::text as mes, lancamentos, gasto_centavos, percentual, cashback_centavos, pago_em from parceiro_por_mes($1, 3)", [pousada])).rows as {
    mes: string; lancamentos: number; gasto_centavos: string; percentual: string; cashback_centavos: string; pago_em: string | null;
  }[];
/** Move um lançamento para o mês passado (simula um mês já encerrado). */
async function paraMesPassado(id: string) {
  await comoSistema(db);
  await db.query("update gastos_parceiros set criado_em = now() - interval '35 days' where id = $1", [id]);
  await comoUsuario(db, DONO);
}
const mesPassado = async () =>
  (await db.query("select (date_trunc('month', now() at time zone 'America/Sao_Paulo') - interval '1 month')::date::text as m")).rows[0].m as string;

describe("código do cartão", () => {
  it("cada pousada ganha um código no formato dos cartões, sem repetir os dos clientes", async () => {
    const { codigo } = (await db.query("select codigo from parceiros where id = $1", [pousada])).rows[0];
    expect(codigo).toMatch(/^[A-HJKMNP-Z][0-9]{4}$/);
    const outra = (await db.query("select criar_parceiro('Pousada Dois', 5, null) as id")).rows[0].id;
    const { codigo: c2 } = (await db.query("select codigo from parceiros where id = $1", [outra])).rows[0];
    expect(c2).not.toBe(codigo);
    await comoSistema(db);
    const repetido = (await db.query("select count(*)::int as n from clientes where codigo in ($1, $2)", [codigo, c2])).rows[0].n;
    expect(repetido).toBe(0);
    await comoUsuario(db, DONO);
  });
});

describe("lançar gasto de hóspede", () => {
  it("soma no mês e calcula o cashback", async () => {
    await lancar(42050);
    await lancar(57950);
    const [atual] = await extrato();
    expect(atual).toMatchObject({ lancamentos: 2, gasto_centavos: "100000", cashback_centavos: "10000", pago_em: null });
  });

  it("entra no consumo do mês do café (base do percentual da Bicuíra)", async () => {
    await lancar(10000);
    const r = await db.query("select gasto_centavos from consumo_por_mes($1, 1)", [ESTAB]);
    expect(Number(r.rows[0].gasto_centavos)).toBe(10000);
  });

  it("removido não conta", async () => {
    const { rows } = await lancar(10000);
    await lancar(5000);
    await db.query("select remover_gasto_parceiro($1)", [rows[0].id]);
    const [atual] = await extrato();
    expect(atual).toMatchObject({ lancamentos: 1, gasto_centavos: "5000", cashback_centavos: "500" });
  });

  it("valor inválido e pousada desativada", async () => {
    expect(await deveFalhar(db, "select registrar_gasto_parceiro($1, 0, null)", [pousada])).toMatch(/^valor_invalido/);
    await db.query("select editar_parceiro($1, 'Pousada Teste', 10, null, false)", [pousada]);
    expect(await deveFalhar(db, "select registrar_gasto_parceiro($1, 1000, null)", [pousada])).toMatch(/^parceiro_inativo/);
  });
});

describe("pagamento do mês", () => {
  it("o mês atual ainda não pode ser marcado como pago", async () => {
    await lancar(10000);
    const hoje = (await extrato())[0].mes;
    expect(await deveFalhar(db, "select marcar_mes_pago($1, $2)", [pousada, hoje])).toMatch(/^mes_aberto/);
  });

  it("mês encerrado: marca pago com o valor congelado e bloqueia remoção", async () => {
    const { rows } = await lancar(80000);
    await paraMesPassado(rows[0].id);
    const mes = await mesPassado();
    await db.query("select marcar_mes_pago($1, $2)", [pousada, mes]);

    // mudar o percentual depois não muda o que foi pago
    await db.query("select editar_parceiro($1, 'Pousada Teste', 15, null, true)", [pousada]);
    const pago = (await extrato()).find((m) => m.mes === mes);
    expect(pago).toMatchObject({ gasto_centavos: "80000", cashback_centavos: "8000" });
    expect(pago?.pago_em).not.toBeNull();

    expect(await deveFalhar(db, "select remover_gasto_parceiro($1)", [rows[0].id])).toMatch(/^mes_pago/);

    // desmarcar volta a calcular com o percentual atual e libera a remoção
    await db.query("select desmarcar_mes_pago($1, $2)", [pousada, mes]);
    const aberto = (await extrato()).find((m) => m.mes === mes);
    expect(aberto).toMatchObject({ cashback_centavos: "12000", pago_em: null });
    await db.query("select remover_gasto_parceiro($1)", [rows[0].id]);
  });
});

describe("acesso", () => {
  it("outro estabelecimento não vê nem lança", async () => {
    await lancar(10000);
    await comoUsuario(db, DONO_OUTRO);
    expect((await db.query("select count(*)::int n from parceiros")).rows[0].n).toBe(0);
    expect((await db.query("select count(*)::int n from gastos_parceiros")).rows[0].n).toBe(0);
    // Café B não tem o recurso ligado; e a pousada não é dele
    expect(await deveFalhar(db, "select registrar_gasto_parceiro($1, 1000, null)", [pousada])).toMatch(/^sem_parceiros/);
  });

  it("recurso desligado bloqueia criar", async () => {
    await comoUsuario(db, DONO_OUTRO);
    expect(await deveFalhar(db, "select criar_parceiro('X Pousada', 10, null)")).toMatch(/^sem_parceiros/);
  });

  it("dono não escreve direto nas tabelas; visitante anônimo não lê", async () => {
    expect(await deveFalhar(db, "insert into gastos_parceiros (estabelecimento_id, parceiro_id, valor_centavos) values ($1, $2, 100)", [ESTAB, pousada])).toMatch(
      /permission denied/,
    );
    expect(await deveFalhar(db, "update parceiros set percentual = 50 where id = $1", [pousada])).toMatch(/permission denied/);
    await comoAnonimo(db);
    expect(await deveFalhar(db, "select * from parceiros")).toMatch(/permission denied/);
    expect(await deveFalhar(db, "select criar_parceiro('X Pousada', 10, null)")).toMatch(/permission denied/);
  });
});
