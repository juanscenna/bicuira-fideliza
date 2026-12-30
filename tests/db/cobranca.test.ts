import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Client } from "pg";
import { PRECO_CENTAVOS } from "@/lib/dominio/planos";
import { comoAnonimo, comoSistema, comoUsuario, conectar, deveFalhar } from "./ajuda";

const DONO = "a0000000-0000-4000-8000-000000000002";
const CASA = "e0000000-0000-4000-8000-000000000001";
const OUTRA = "e0000000-0000-4000-8000-000000000002";
const DIA = 86_400_000;
let db: Client;
let n = 0;

beforeAll(async () => { db = await conectar(); });
afterAll(async () => { await db.end(); });
beforeEach(async () => { await db.query("begin"); await casa("plano = 'gratis', teste_ate = null, plano_novo = null, plano_muda_em = null"); });
afterEach(async () => { await db.query("rollback"); });

const um = async (sql: string, p: unknown[] = []) => (await db.query(sql, p)).rows[0];
const casa = (campos: string) => db.query(`update estabelecimentos set ${campos} where id = $1`, [CASA]);
const lerCasa = () => um("select * from estabelecimentos where id = $1", [CASA]);
const atual = () => um("select * from assinaturas where estabelecimento_id = $1 and status in ('ativa','cancelada')", [CASA]);
const cobrar = async (plano: string) => (await um("insert into cobrancas (estabelecimento_id, plano, forma, valor_centavos, mp_pagamento_id) values ($1,$2,'pix',preco_do_plano($2),$3) returning id", [CASA, plano, `p${++n}`])).id;
const pagarPix = async (id: string) => (await um("select pagar_pix($1, now()) as r", [id])).r;
const pix = async (plano: string) => pagarPix(await cobrar(plano));
const cartao = async (plano: string) => {
  const { id } = await um("insert into assinaturas (estabelecimento_id, plano, forma, mp_id, comeca_em) values ($1,$2,'cartao',$3,inicio_da_cobranca($1,$2)) returning id", [CASA, plano, `s${++n}`]);
  return id as string;
};
const ativar = async (id: string) => (await um("select ativar_assinatura($1) as r", [id])).r;
const emDias = (d: Date) => (d.getTime() - Date.now()) / DIA;

describe("cobrança dos planos", () => {
  it("banco e tela usam os mesmos preços", async () => {
    for (const p of ["essencial", "profissional"] as const) expect((await um("select preco_do_plano($1) as n", [p])).n).toBe(PRECO_CENTAVOS[p]);
  });

  it("pix pago libera o plano por um mês, e o mesmo pix não conta duas vezes", async () => {
    const c = await cobrar("essencial");
    expect(await pagarPix(c)).toBe(true);
    expect(await pagarPix(c)).toBe(false);
    expect((await lerCasa()).plano).toBe("essencial");
    expect(emDias((await atual()).pago_ate)).toBeGreaterThan(27);
    expect(emDias((await atual()).pago_ate)).toBeLessThan(31.1);
  });

  it("pagar durante o teste não tira os dias de teste", async () => {
    await casa("teste_ate = now() + interval '20 days'");
    await pix("essencial");
    expect(emDias((await atual()).pago_ate)).toBeGreaterThan(47);
  });

  it("renovar com atraso segue o vencimento antigo", async () => {
    await pix("essencial");
    await db.query("update assinaturas set pago_ate = now() - interval '3 days' where estabelecimento_id = $1", [CASA]);
    await pix("essencial");
    expect(emDias((await atual()).pago_ate)).toBeLessThan(28.1);
    expect((await db.query("select 1 from assinaturas where estabelecimento_id = $1", [CASA])).rowCount).toBe(1);
  });

  it("subir de plano: o que já foi pago vira dias na proporção do preço", async () => {
    await pix("essencial");
    await db.query("update assinaturas set pago_ate = now() + interval '20 days' where estabelecimento_id = $1", [CASA]);
    const inicio = (await um("select inicio_da_cobranca($1, 'profissional') as i", [CASA])).i;
    expect(emDias(inicio)).toBeCloseTo(20 * (4990 / 9990), 2);
    await pix("profissional");
    expect((await lerCasa()).plano).toBe("profissional");
  });

  it("cartão: autorizar no teste não cobra antes e já guarda o plano", async () => {
    await casa("teste_ate = now() + interval '10 days'");
    const id = await cartao("profissional");
    expect(await ativar(id)).toBe(true);
    expect(await ativar(id)).toBe(false);
    expect(emDias((await atual()).pago_ate)).toBeCloseTo(10, 1);
    expect((await lerCasa()).plano).toBe("profissional");
    const pagar = async () => (await um("select pagar_cartao($1, 'mp-1', 9990, now() + interval '10 days') as r", [id])).r;
    expect(await pagar()).toBe(true);
    expect(await pagar()).toBe(false);
    expect(emDias((await atual()).pago_ate)).toBeGreaterThan(37);
  });

  it("trocar de cartão para pix manda cancelar o cartão no Mercado Pago", async () => {
    const id = await cartao("essencial");
    await ativar(id);
    await pix("essencial");
    const velha = await um("select * from assinaturas where id = $1", [id]);
    expect(velha).toMatchObject({ status: "encerrada", mp_cancelar: true });
    expect((await atual()).forma).toBe("pix");
    // cobrança que escapou na assinatura velha: fica registrada, sem dar mais um mês
    const antes = (await atual()).pago_ate;
    expect((await um("select pagar_cartao($1, 'mp-9', 4990, now()) as r", [id])).r).toBe(true);
    expect((await atual()).pago_ate).toEqual(antes);
  });

  it("cartão deixado pela metade não vale depois de outro pagamento", async () => {
    const id = await cartao("profissional");
    await pix("essencial");
    expect(await ativar(id)).toBe(false);
    expect((await lerCasa()).plano).toBe("essencial");
  });

  it("descer: paga o preço novo e só muda na data marcada", async () => {
    await pix("profissional");
    await casa("plano_novo = 'essencial', plano_muda_em = now() + interval '2 days'");
    await db.query("update assinaturas set pago_ate = now() + interval '2 days' where estabelecimento_id = $1", [CASA]);
    await pix("essencial");
    expect(await lerCasa()).toMatchObject({ plano: "profissional", plano_novo: "essencial" });
    await casa("plano_muda_em = now()");
    await db.query("select conferir_planos()");
    expect((await lerCasa()).plano).toBe("essencial");
    expect(await atual()).toMatchObject({ plano: "essencial", status: "ativa" });
  });

  it("cancelar vale até o fim do que foi pago; encerrar vai para o Grátis", async () => {
    await pix("essencial");
    await db.query("update assinaturas set status = 'cancelada' where estabelecimento_id = $1", [CASA]);
    await casa("plano_novo = 'gratis', plano_muda_em = now()");
    await db.query("select conferir_planos()");
    expect((await lerCasa()).plano).toBe("gratis");
    expect(await atual()).toBeUndefined();
    const id = await cartao("essencial");
    await ativar(id);
    expect((await um("select encerrar_assinatura($1) as r", [id])).r).toBe(true);
    expect((await um("select mp_cancelar from assinaturas where id = $1", [id])).mp_cancelar).toBe(true);
    expect((await lerCasa()).plano).toBe("gratis");
  });

  it("apagar a casa guarda o registro do pagamento, sem a casa", async () => {
    await db.query("insert into estabelecimentos (id, slug, nome, contato_privacidade) values ('e0000000-0000-4000-8000-0000000000aa', 'casa-cobranca', 'Casa', 'a@b.test')");
    await db.query("insert into cobrancas (estabelecimento_id, plano, forma, valor_centavos, status, mp_pagamento_id) values ('e0000000-0000-4000-8000-0000000000aa', 'essencial', 'pix', 4990, 'paga', 'fica')");
    await db.query("delete from estabelecimentos where id = 'e0000000-0000-4000-8000-0000000000aa'");
    expect(await um("select estabelecimento_id, status from cobrancas where mp_pagamento_id = 'fica'")).toEqual({ estabelecimento_id: null, status: "paga" });
  });

  it("o dono só lê o que é dele e ninguém de fora escreve nem paga", async () => {
    await pix("essencial");
    await db.query("insert into cobrancas (estabelecimento_id, plano, forma, valor_centavos) values ($1, 'essencial', 'pix', 4990)", [OUTRA]);
    await comoUsuario(db, DONO);
    expect((await db.query("select distinct estabelecimento_id from cobrancas")).rows).toEqual([{ estabelecimento_id: CASA }]);
    expect(await deveFalhar(db, "update cobrancas set status = 'paga'")).toMatch(/permission/);
    expect(await deveFalhar(db, "update assinaturas set pago_ate = now() + interval '9 years'")).toMatch(/permission/);
    for (const f of ["pagar_pix(gen_random_uuid(), now())", "pagar_cartao(gen_random_uuid(), 'x', 1, now())", "ativar_assinatura(gen_random_uuid())", "encerrar_assinatura(gen_random_uuid())", "assumir_assinatura(gen_random_uuid(), now())"])
      expect(await deveFalhar(db, `select ${f}`), f).toMatch(/permission/);
    await comoAnonimo(db);
    expect(await deveFalhar(db, "select * from cobrancas")).toMatch(/permission/);
    await comoSistema(db);
  });
});
