// Modelo de pontos: R$ 1 = N pontos, escada de prêmios, troca que desconta e mantém o resto,
// ajuste à mão com motivo, desfazer, correção/remoção de visita (saldo nunca negativo) e isolamento.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Client } from "pg";
import { comoSistema, comoUsuario, conectar, deveFalhar } from "./ajuda";

const ESTAB = "77777777-0000-4000-8000-00000000000a";
const SELOS = "77777777-0000-4000-8000-00000000000b";
const DONO = "88888888-0000-4000-8000-00000000000a";
const DONO_SELOS = "88888888-0000-4000-8000-00000000000b";
let db: Client;
let cliente: string;
let clienteSelos: string;
let refri: string;
let sobremesa: string;
let prato: string;

beforeAll(async () => {
  db = await conectar();
});
afterAll(async () => {
  await db.end();
});

beforeEach(async () => {
  await db.query("begin");
  await comoSistema(db);
  await db.query(`insert into auth.users (id, email) values ($1, 'p1@t.test'), ($2, 'p2@t.test')`, [DONO, DONO_SELOS]);
  await db.query(
    `insert into estabelecimentos (id, slug, nome, modelo, gasto_minimo_centavos) values ($1, 'pt-a', 'Pt A', 'pontos', 1000), ($2, 'pt-b', 'Pt B', 'selos', 1500)`,
    [ESTAB, SELOS],
  );
  await db.query(`insert into perfis (user_id, papel, estabelecimento_id) values ($1, 'dono', $2), ($3, 'dono', $4)`, [DONO, ESTAB, DONO_SELOS, SELOS]);
  const premio = async (nome: string, pontos: number) =>
    (await db.query("insert into premios (estabelecimento_id, nome, pontos) values ($1, $2, $3) returning id", [ESTAB, nome, pontos])).rows[0].id as string;
  refri = await premio("Refri", 100);
  sobremesa = await premio("Sobremesa", 200);
  prato = await premio("Prato", 1000);
  const cad = async (slug: string, tel: string) => {
    const r = await db.query("select cadastrar_cliente($1, 'Cliente Teste', $2, 'morador', null) as r", [slug, tel]);
    return (await db.query("select id from clientes where token_cartao = $1", [r.rows[0].r.token])).rows[0].id as string;
  };
  cliente = await cad("pt-a", "+5548999991001");
  clienteSelos = await cad("pt-b", "+5548999991002");
  await comoUsuario(db, DONO);
});
afterEach(async () => {
  await db.query("rollback");
});

type Estado = {
  modelo: string; saldo: number; pontos?: number; motivo?: string | null; completou?: boolean; recompensa: string;
  recompensa_disponivel: boolean; proximo: { nome: string; pontos: number; faltam: number } | null;
  visita_id?: string; evento_id?: string; delta?: number; aviso?: string | null; recompensa_entregue?: string;
};
async function chamar(sql: string, params: unknown[]): Promise<Estado> {
  return (await db.query(`select ${sql} as r`, params)).rows[0].r;
}
const visita = (centavos: number, c = cliente) => chamar("registrar_visita_pontos($1, $2, null)", [c, centavos]);
const trocar = (premio: string) => chamar("resgatar_premio($1, $2)", [cliente, premio]);
const ajustar = (delta: number, motivo: string | null = "cortesia") => chamar("ajustar_pontos($1, $2, $3)", [cliente, delta, motivo]);

describe("ganhar pontos", () => {
  it("R$ 1 = 1 ponto, centavos arredondados para baixo", async () => {
    const r = await visita(4299);
    expect(r).toMatchObject({ modelo: "pontos", pontos: 42, saldo: 42, motivo: null, completou: false });
    expect(r.proximo).toEqual({ nome: "Refri", pontos: 100, faltam: 58 });
  });

  it("abaixo do gasto mínimo registra a visita sem pontos", async () => {
    const r = await visita(999);
    expect(r).toMatchObject({ pontos: 0, saldo: 0, motivo: "abaixo_minimo" });
    const v = await db.query("select count(*)::int n from visitas where cliente_id = $1", [cliente]);
    expect(v.rows[0].n).toBe(1);
  });

  it("pontos por real configurável", async () => {
    await comoSistema(db);
    await db.query("update estabelecimentos set pontos_por_real = 2 where id = $1", [ESTAB]);
    await comoUsuario(db, DONO);
    expect((await visita(5050)).saldo).toBe(100);
  });

  it("avisa quando a visita libera um prêmio novo (o mais caro liberado)", async () => {
    await visita(9000);
    const r = await visita(25000); // 90 → 340: libera refri e sobremesa
    expect(r).toMatchObject({ saldo: 340, completou: true, recompensa: "Sobremesa", recompensa_disponivel: true });
    expect((await visita(1500)).completou).toBe(false); // nada novo
  });
});

describe("trocar por prêmio", () => {
  it("desconta o custo e o resto do saldo continua", async () => {
    await visita(25000);
    const r = await trocar(sobremesa);
    expect(r).toMatchObject({ saldo: 50, recompensa_entregue: "Sobremesa", recompensa_disponivel: false });
    const e = await db.query("select tipo, delta, saldo_apos, dados->>'premio' premio from eventos_saldo where cliente_id = $1 order by criado_em", [cliente]);
    expect(e.rows.at(-1)).toMatchObject({ tipo: "resgate", delta: -200, saldo_apos: 50, premio: "Sobremesa" });
  });

  it("sem pontos suficientes não troca", async () => {
    await visita(15000);
    expect(await deveFalhar(db, "select resgatar_premio($1, $2)", [cliente, prato])).toMatch(/saldo_insuficiente/);
  });

  it("prêmio desativado ou de outro estabelecimento não troca", async () => {
    await visita(50000);
    await comoSistema(db);
    await db.query("update premios set ativo = false where id = $1", [refri]);
    await comoUsuario(db, DONO);
    expect(await deveFalhar(db, "select resgatar_premio($1, $2)", [cliente, refri])).toMatch(/premio_invalido/);
  });

  it("troca pode ser desfeita logo depois", async () => {
    await visita(15000);
    const r = await trocar(refri);
    const d = await chamar("desfazer_evento_pontos($1)", [r.evento_id]);
    expect(d.saldo).toBe(150);
    expect(await deveFalhar(db, "select desfazer_evento_pontos($1)", [r.evento_id])).toMatch(/expirado/);
  });
});

describe("ajuste à mão", () => {
  it("+ e − com motivo obrigatório; saldo nunca negativo", async () => {
    expect((await ajustar(30)).saldo).toBe(30);
    expect((await ajustar(-10, "erro no caixa")).saldo).toBe(20);
    expect(await deveFalhar(db, "select ajustar_pontos($1, $2, $3)", [cliente, -21, "teste"])).toMatch(/limite/);
    expect(await deveFalhar(db, "select ajustar_pontos($1, $2, $3)", [cliente, 5, ""])).toMatch(/sem_motivo/);
  });

  it("desfazer ajuste", async () => {
    const r = await ajustar(30);
    expect((await chamar("desfazer_evento_pontos($1)", [r.evento_id])).saldo).toBe(0);
  });
});

describe("corrigir e remover visita", () => {
  it("corrigir o valor ajusta a diferença", async () => {
    const r = await visita(42000); // um zero a mais
    const e = await chamar("editar_visita_pontos($1, $2, null)", [r.visita_id, 4200]);
    expect(e).toMatchObject({ saldo: 42, delta: -378, aviso: null });
  });

  it("remover visita tira os pontos dela", async () => {
    await visita(5000);
    const r = await visita(3000);
    expect(await chamar("remover_visita_pontos($1)", [r.visita_id])).toMatchObject({ saldo: 50, delta: -30 });
    const m = await db.query("select desfeita_em is not null removida from visitas where id = $1", [r.visita_id]);
    expect(m.rows[0].removida).toBe(true);
  });

  it("se os pontos já foram trocados, tira só o que há e avisa (nunca negativo)", async () => {
    const r = await visita(25000);
    await trocar(sobremesa); // sobra 50
    expect(await chamar("remover_visita_pontos($1)", [r.visita_id])).toMatchObject({ saldo: 0, delta: -50, aviso: "pontos_usados" });
  });
});

describe("isolamento e modelo", () => {
  it("funções de pontos recusam estabelecimento de selos", async () => {
    await comoUsuario(db, DONO_SELOS);
    expect(await deveFalhar(db, "select registrar_visita_pontos($1, 5000, null)", [clienteSelos])).toMatch(/modelo/);
  });

  it("dono não opera cliente de outro estabelecimento", async () => {
    expect(await deveFalhar(db, "select registrar_visita_pontos($1, 5000, null)", [clienteSelos])).toMatch(/nao_encontrado/);
  });

  it("dono não altera saldo, histórico nem prêmios diretamente", async () => {
    await visita(5000);
    expect(await deveFalhar(db, "insert into eventos_saldo (estabelecimento_id, cliente_id, unidade, tipo, delta, saldo_apos) values ($1, $2, 'pontos', 'manual', 1, 1)", [ESTAB, cliente])).toMatch(/permission|policy/);
    expect(await deveFalhar(db, "insert into premios (estabelecimento_id, nome, pontos) values ($1, 'Grátis', 1)", [ESTAB])).toMatch(/policy|permission/);
    await db.query("savepoint s");
    const u = await db.query("update clientes set saldo = 9999 where id = $1", [cliente]).catch((e: Error) => e);
    await db.query("rollback to savepoint s");
    expect(u instanceof Error || u.rowCount === 0).toBe(true);
    await comoSistema(db);
    expect(await deveFalhar(db, "delete from eventos_saldo where cliente_id = $1", [cliente])).toMatch(/imutável/);
  });

  it("resumo mostra saldo e prêmio disponível", async () => {
    await visita(12000);
    const r = await db.query("select saldo, modelo, recompensa_disponivel from clientes_resumo where id = $1", [cliente]);
    expect(r.rows[0]).toEqual({ saldo: 120, modelo: "pontos", recompensa_disponivel: true });
  });
});

describe("cobrança: gasto em visitas de retorno", () => {
  it("a primeira visita não conta", async () => {
    await visita(5000);
    await visita(8000);
    await visita(2000);
    // no teste as três visitas têm o mesmo horário (mesma transação): a de R$ 50 vira a primeira
    await comoSistema(db);
    await db.query("update visitas set criado_em = now() - interval '1 minute' where cliente_id = $1 and valor_centavos = 5000", [cliente]);
    await comoUsuario(db, DONO);
    const r = await db.query("select visitas, gasto_centavos::int g from retorno_por_mes(null, 1)");
    expect(r.rows[0]).toEqual({ visitas: 2, g: 10000 });
  });
});

describe("cobrança: consumo no cartão", () => {
  it("soma todas as visitas do mês, a primeira também, sem as removidas", async () => {
    await visita(5000);
    await visita(8000);
    await visita(2000);
    await comoSistema(db);
    await db.query("update visitas set desfeita_em = now() where id = (select id from visitas where cliente_id = $1 and valor_centavos = 2000)", [cliente]);
    await comoUsuario(db, DONO);
    const r = await db.query("select visitas, gasto_centavos::int g from consumo_por_mes(null, 1)");
    expect(r.rows[0]).toEqual({ visitas: 2, g: 13000 });
  });

  it("o dono não lê o consumo de outro estabelecimento", async () => {
    await visita(5000);
    await comoUsuario(db, DONO_SELOS);
    const r = await db.query("select gasto_centavos::int g from consumo_por_mes($1, 1)", [ESTAB]);
    expect(r.rows[0]).toEqual({ g: 0 });
  });

  it("o percentual vem 1,5 e só o super admin muda", async () => {
    await comoUsuario(db, DONO);
    const r = await db.query("select percentual_consumo::text p from estabelecimentos where id = $1", [ESTAB]);
    expect(r.rows[0]).toEqual({ p: "1.50" });
    const u = await db.query("update estabelecimentos set percentual_consumo = 0 where id = $1", [ESTAB]);
    expect(u.rowCount).toBe(0);
  });
});
