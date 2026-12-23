// Endurecimento da auditoria (dez/2026): envios sem corrida, dois cliques, auditoria e permissões.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Client } from "pg";
import { comoSistema, comoUsuario, conectar, deveFalhar } from "./ajuda";

const ESTAB = "77777777-0000-4000-8000-0000000000aa";
const DONO = "77777777-0000-4000-8000-0000000000d1";
let a: Client;
let b: Client;
let cliente: string;

// estes testes usam duas conexões ao mesmo tempo, então gravam de verdade e apagam no fim
async function limpar() {
  await a.query("reset role");
  await a.query("alter table auditoria disable trigger user");
  await a.query("delete from auditoria where estabelecimento_id = $1", [ESTAB]);
  await a.query("alter table auditoria enable trigger user");
  await a.query("delete from clientes where estabelecimento_id = $1", [ESTAB]);
  await a.query("delete from selos_dados where estabelecimento_id = $1", [ESTAB]);
  await a.query("delete from estabelecimentos where id = $1", [ESTAB]);
  await a.query("delete from auth.users where id = $1", [DONO]);
}
beforeAll(async () => {
  a = await conectar();
  b = await conectar();
});
afterAll(async () => {
  await a.end();
  await b.end();
});
beforeEach(async () => {
  await limpar();
  await a.query("insert into estabelecimentos (id, slug, nome, max_personalizadas_semana) values ($1, 'endurecimento-t', 'Teste Endurecimento', 1)", [ESTAB]);
  await a.query("insert into auth.users (id, email) values ($1, 'dono-endurecimento@teste.local')", [DONO]);
  await a.query("insert into perfis (user_id, papel, estabelecimento_id) values ($1, 'dono', $2)", [DONO, ESTAB]);
  await a.query("select cadastrar_cliente('endurecimento-t', 'Ana', '+5548999990077', 'morador', $1, true)", ["a".repeat(32)]);
  cliente = (await a.query("select id from clientes where estabelecimento_id = $1", [ESTAB])).rows[0].id;
});
afterEach(async () => {
  await a.query("rollback").catch(() => {});
  await b.query("rollback").catch(() => {});
  await limpar();
});

const reservar = (db: Client, origem: string, automacao: string | null = null) =>
  db.query("select reservar_envio($1, $2, $3, 'oi', null, $4) as r", [ESTAB, cliente, origem, automacao]).then((x) => x.rows[0].r as string | null);
const enviados = async () => (await a.query("select count(*)::int as n from envios where cliente_id = $1 and status = 'enviado'", [cliente])).rows[0].n;

describe("reservar_envio", () => {
  it("dois envios personalizados ao mesmo tempo não passam do limite semanal", async () => {
    const r = await Promise.all([reservar(a, "personalizada"), reservar(b, "personalizada")]);
    expect([...r].sort()).toEqual(["limite de 1 por semana", null].sort());
    expect(await enviados()).toBe(1);
  });

  it("a mesma automática não sai duas vezes no período", async () => {
    for (const tipo of ["sentimos_falta", "falta_pouco"]) {
      const r = await Promise.all([reservar(a, "automatica", tipo), reservar(b, "automatica", tipo)]);
      expect(r.filter((x) => x === null)).toHaveLength(1);
      expect(r).toContain("já enviada");
    }
    // automática não gasta o limite das personalizadas
    expect(await reservar(a, "personalizada")).toBeNull();
  });

  it("quem desligou as novidades não recebe promoção, nem com o envio já em andamento", async () => {
    await a.query("update clientes set novidades_aceitas_em = null where id = $1", [cliente]);
    expect(await reservar(a, "personalizada")).toBe("novidades desligadas");
    expect(await reservar(a, "automatica", "sentimos_falta")).toBe("novidades desligadas");
    expect(await reservar(a, "automatica", "recompensa_disponivel")).toBeNull();
  });

  it("só o servidor chama", async () => {
    await a.query("begin");
    await comoUsuario(a, DONO);
    expect(await deveFalhar(a, "select reservar_envio($1, $2, 'personalizada', 'x')", [ESTAB, cliente])).toMatch(/permission denied/);
  });
});

describe("dois cliques", () => {
  it.each(["desfazer_visita", "remover_visita"])("%s ao mesmo tempo tira um selo só", async (funcao) => {
    await a.query("update estabelecimentos set gasto_minimo_centavos = 0 where id = $1", [ESTAB]);
    await a.query("begin");
    await comoUsuario(a, DONO);
    for (let i = 0; i < 3; i++) await a.query("select registrar_visita($1, 5000, null)", [cliente]);
    await a.query("commit");
    await comoSistema(a);
    const visita = (await a.query("select id from visitas where cliente_id = $1 limit 1", [cliente])).rows[0].id;
    await a.query("begin");
    await b.query("begin");
    await comoUsuario(a, DONO);
    await comoUsuario(b, DONO);
    await a.query(`select ${funcao}($1)`, [visita]);
    const segundo = b.query(`select ${funcao}($1)`, [visita]).then(() => "passou", (e: Error) => e.message);
    await new Promise((r) => setTimeout(r, 200)); // o segundo clique fica esperando a trava
    await a.query("commit");
    expect(await segundo).toMatch(/nao_encontrado/);
    await b.query("rollback");
    await comoSistema(a);
    expect((await a.query("select carimbos_atuais from clientes where id = $1", [cliente])).rows[0].carimbos_atuais).toBe(2);
  });
});

describe("auditoria e permissões", () => {
  it("o dono lê o histórico, mas não o navegador nem o IP; hash fora do formato não entra", async () => {
    await a.query("begin");
    await comoUsuario(a, DONO);
    expect((await a.query("select acao from auditoria")).rowCount).toBeGreaterThan(0);
    for (const coluna of ["ip_hash", "user_agent", "*"]) {
      expect(await deveFalhar(a, `select ${coluna} from auditoria`)).toMatch(/permission denied/);
    }
    await a.query("select ajustar_carimbos($1, 1, null, 'x', $2)", [cliente, "f".repeat(2000)]);
    await a.query("select ajustar_carimbos($1, 1, $2)", [cliente, " ".repeat(20000)]);
    await comoSistema(a);
    const { rows } = await a.query("select ip_hash, length(depois::text) as t from auditoria where acao = 'carimbo.mais' and estabelecimento_id = $1", [ESTAB]);
    expect(rows).toHaveLength(2);
    for (const r of rows) {
      expect(r.ip_hash).toBeNull();
      expect(r.t).toBeLessThan(8000);
    }
  });

  it("ninguém de fora tem TRUNCATE, e o público não toca nas tabelas internas", async () => {
    const r = await a.query(
      `select count(*)::int as n from information_schema.role_table_grants
       where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type in ('TRUNCATE', 'TRIGGER', 'REFERENCES')`,
    );
    expect(r.rows[0].n).toBe(0);
  });
});
