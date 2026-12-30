import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Client } from "pg";
import { comoSistema, comoUsuario, conectar, deveFalhar } from "./ajuda";

// publicar pelo editor: regra nova no próximo cartão, prêmio mais caro só depois de 30 dias
const DONO = "a0000000-0000-4000-8000-000000000002";
const SELOS = "e0000000-0000-4000-8000-000000000001";
const PONTOS = "e0000000-0000-4000-8000-000000000002";
let db: Client;

beforeAll(async () => { db = await conectar(); });
afterAll(async () => { await db.end(); });
beforeEach(async () => { await db.query("begin"); });
afterEach(async () => { await db.query("rollback"); });

const plano = (meta: number, recompensa: string, ativo = true) => ({ ativo, meta, recompensa });
const regras = (mais: object = {}) => ({
  tipo_negocio: "restaurante", modelo: "selos", gasto_minimo_centavos: 0, pontos_por_real: 1,
  planos: { morador: plano(3, "1 prato"), turista: plano(3, "1 prato") }, premios: [], ...mais,
});
const publicar = (casa: string, r: object, trocar = false) =>
  db.query("select publicar_cartao($1, $2, $3, $4)", [casa, { modelo: "limpo" }, JSON.stringify(r), trocar]);
const op = async (sql: string, params: unknown[]) => {
  await comoUsuario(db, DONO);
  const { rows } = await db.query(`select ${sql} as r`, params);
  await comoSistema(db);
  return rows[0].r;
};
async function novoCliente(casa: string, telefone: string) {
  const { rows } = await db.query("insert into clientes (estabelecimento_id, nome, telefone, codigo, plano_tipo) values ($1, 'Teste Regras', $2, gerar_codigo_cartao($1), 'morador') returning id", [casa, telefone]);
  await db.query("insert into passes (estabelecimento_id, cliente_id) values ($1, $2)", [casa, rows[0].id]);
  return rows[0].id as string;
}
const resumo = async (id: string) => (await db.query("select carimbos_atuais, meta, recompensa, recompensa_disponivel from clientes_resumo where id = $1", [id])).rows[0];

describe("regra de selos vale no próximo cartão", () => {
  it("quem está juntando termina na antiga e o cartão seguinte já nasce na nova", async () => {
    await publicar(SELOS, regras());
    const juntando = await novoCliente(SELOS, "+5548977770001");
    const zerado = await novoCliente(SELOS, "+5548977770002");
    await op("registrar_visita($1, 1000, null)", [juntando]);
    await publicar(SELOS, regras({ planos: { morador: plano(2, "1 café"), turista: plano(2, "1 café") } }));

    expect(await resumo(zerado)).toMatchObject({ meta: 2, recompensa: "1 café" });
    expect(await resumo(juntando)).toMatchObject({ carimbos_atuais: 1, meta: 3, recompensa: "1 prato" });
    expect(await op("registrar_visita($1, 1000, null)", [juntando])).toMatchObject({ carimbos: 2, meta: 3, completou: false, falta_um: true });
    expect(await op("registrar_visita($1, 1000, null)", [juntando])).toMatchObject({ carimbos: 3, completou: true });
    expect(await op("resgatar($1)", [juntando])).toMatchObject({ recompensa_entregue: "1 prato", carimbos: 0, meta: 2, recompensa: "1 café" });
  });

  it("duas mudanças seguidas não mexem na regra de quem já juntava", async () => {
    await publicar(SELOS, regras());
    const c = await novoCliente(SELOS, "+5548977770003");
    await op("ajustar_carimbos($1, 1)", [c]);
    for (const meta of [5, 8]) await publicar(SELOS, regras({ planos: { morador: plano(meta, "1 suco"), turista: plano(meta, "1 suco") } }));
    expect(await resumo(c)).toMatchObject({ meta: 3, recompensa: "1 prato" });
    // sem nenhum selo, não há o que terminar: passa para a atual
    await op("ajustar_carimbos($1, -1)", [c]);
    expect(await resumo(c)).toMatchObject({ meta: 8, recompensa: "1 suco" });
  });

  it("trocar de grupo leva para a regra atual do outro grupo", async () => {
    await publicar(SELOS, regras());
    const c = await novoCliente(SELOS, "+5548977770004");
    await op("ajustar_carimbos($1, 1)", [c]);
    await publicar(SELOS, regras({ planos: { morador: plano(9, "1 bolo"), turista: plano(4, "1 suco") } }));
    expect(await op("trocar_plano($1, 'turista')", [c])).toMatchObject({ carimbos: 1, meta: 4, recompensa: "1 suco" });
  });
});

describe("prêmios de pontos", () => {
  const premios = async () => (await db.query("select id, nome, pontos, pontos_novo, mudanca_em from premios where estabelecimento_id = $1 and ativo order by pontos", [PONTOS])).rows;
  const comPremios = (p: object[]) => regras({ modelo: "pontos", premios: p });

  it("mais barato e novo valem na hora; mais caro e retirado, 30 dias depois", async () => {
    await novoCliente(PONTOS, "+5548977770005");
    const [refri, sobremesa] = await premios();
    const pedido = comPremios([{ id: refri.id, nome: "Refri", pontos: 90 }, { id: sobremesa.id, nome: "Sobremesa", pontos: 260 }, { id: null, nome: "Café", pontos: 40 }]);
    await publicar(PONTOS, pedido);
    let lista = await premios();
    expect(lista.map((p) => [p.nome, p.pontos, p.pontos_novo])).toEqual([["Café", 40, null], ["Refri", 90, null], ["Sobremesa", 200, 260], ["1 prato do dia", 1000, null]]);
    expect(lista.map((p) => Boolean(p.mudanca_em))).toEqual([false, false, true, true]);
    expect((lista[2].mudanca_em.getTime() - Date.now()) / 86_400_000).toBeCloseTo(30, 0);

    // publicar o mesmo de novo não empurra a data
    await db.query("update premios set mudanca_em = now() + interval '3 days' where estabelecimento_id = $1 and mudanca_em is not null", [PONTOS]);
    await publicar(PONTOS, comPremios([{ id: lista[0].id, nome: "Café", pontos: 40 }, ...pedido.premios.slice(0, 2)]));
    expect((await premios()).filter((p) => p.mudanca_em).every((p) => p.mudanca_em.getTime() < Date.now() + 4 * 86_400_000)).toBe(true);

    expect((await db.query("select * from aplicar_premios_agendados()")).rows).toEqual([]);
    await db.query("update premios set mudanca_em = now() - interval '1 minute' where estabelecimento_id = $1 and mudanca_em is not null", [PONTOS]);
    expect((await db.query("select aplicar_premios_agendados() as casa")).rows).toEqual([{ casa: PONTOS }]);
    lista = await premios();
    expect(lista.map((p) => [p.nome, p.pontos, p.mudanca_em])).toEqual([["Café", 40, null], ["Refri", 90, null], ["Sobremesa", 260, null]]);
  });

  it("desistir do aumento cancela a mudança marcada", async () => {
    await novoCliente(PONTOS, "+5548977770006");
    const antes = await premios();
    const mesmos = antes.map((p) => ({ id: p.id, nome: p.nome, pontos: p.pontos }));
    await publicar(PONTOS, comPremios(mesmos.map((p) => ({ ...p, pontos: p.pontos + 10 }))));
    await publicar(PONTOS, comPremios(mesmos));
    expect((await premios()).map((p) => [p.pontos, p.mudanca_em])).toEqual(antes.map((p) => [p.pontos, null]));
  });
});

describe("quem publica e o que fica preso", () => {
  it("selos ↔ pontos trava depois do primeiro cliente, menos para a Bicuíra", async () => {
    await novoCliente(SELOS, "+5548977770007");
    const pontos = regras({ modelo: "pontos", premios: [{ id: null, nome: "Café", pontos: 50 }] });
    expect(await deveFalhar(db, "select publicar_cartao($1, '{}', $2)", [SELOS, JSON.stringify(pontos)])).toMatch(/modelo_preso/);
    await publicar(SELOS, pontos, true);
    expect((await db.query("select modelo, visual_rascunho, regras_rascunho from estabelecimentos where id = $1", [SELOS])).rows).toEqual([{ modelo: "pontos", visual_rascunho: null, regras_rascunho: null }]);
  });

  it("dono logado não chama a função nem muda a regra direto", async () => {
    await comoUsuario(db, DONO);
    expect(await deveFalhar(db, "select publicar_cartao($1, '{}', $2)", [SELOS, JSON.stringify(regras())])).toMatch(/permission denied/);
    expect(await deveFalhar(db, "select aplicar_premios_agendados()")).toMatch(/permission denied/);
    expect((await db.query("update planos set carimbos_meta = 1")).rowCount).toBe(0);
    expect(await deveFalhar(db, "update clientes set regra_meta = 1")).toMatch(/permission denied/);
  });

  it("não toca nos prêmios de outra casa", async () => {
    const { rows } = await db.query("select id from premios where estabelecimento_id = $1 limit 1", [PONTOS]);
    await publicar(SELOS, regras({ modelo: "pontos", premios: [{ id: rows[0].id, nome: "Invadido", pontos: 1 }] }), true);
    expect((await db.query("select count(*)::int as n from premios where estabelecimento_id = $1 and nome = 'Invadido'", [PONTOS])).rows[0].n).toBe(0);
  });
});
