// Campanha com público malformado não é aceita, e o erro de uma não para as outras nem as automáticas.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { inserir, cancelar, enviar, vencidas, casa } = vi.hoisted(() => ({
  casa: { ativo: true, plano: null as string | null, teste_ate: null },
  inserir: vi.fn(),
  cancelar: vi.fn(),
  enviar: vi.fn(),
  vencidas: [{ id: "ruim" }, { id: "boa" }],
}));

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/auth", () => ({ exigirDono: async () => ({ userId: "u", estabelecimento: { id: "e", ativo: true, plano: null } }) }));
vi.mock("@/lib/auditoria", () => ({ registrarAuditoria: async () => {} }));
vi.mock("@/lib/supabase/servidor", () => ({ supabaseServidor: async () => ({}) }));
vi.mock("@/lib/wallet/conteudo", () => ({ LIMITE_MENSAGEM: 200 }));
vi.mock("@/lib/notificacoes/publico", () => ({ resolverPublico: async () => ["c"] }));
vi.mock("@/lib/notificacoes/enviar", () => ({ enviarMensagens: enviar, simularPersonalizada: async () => null }));
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: () => ({
    from: (tabela: string) => {
      const filtros: Record<string, unknown> = {};
      let mudanca: { status?: string } | null = null;
      const q = {
        select: () => q,
        insert: (linha: unknown) => (inserir(linha), q),
        update: (m: { status?: string }) => ((mudanca = m), q),
        eq: (c: string, v: unknown) => ((filtros[c] = v), q),
        lte: () => q,
        order: () => q,
        limit: () => q,
        single: async () => ({ data: { id: "nova" }, error: null }),
        maybeSingle: async () => ({
          data: tabela === "campanhas" ? { id: filtros.id, estabelecimento_id: "e", texto: "Oi", publico: { tipo: "todos" } } : casa,
        }),
        then: (ok: (r: unknown) => void) => {
          if (mudanca?.status === "cancelada") cancelar(filtros.id);
          ok({ data: vencidas, error: null });
        },
      };
      return q;
    },
  }),
}));

import { criarCampanha } from "@/app/painel/avisos/acoes";
import { processarCampanhasVencidas } from "@/lib/notificacoes/campanhas";
import type { Publico } from "@/lib/notificacoes/publico";

beforeEach(() => vi.clearAllMocks());

describe("campanhas", () => {
  it("recusa público que não é uma lista de clientes", async () => {
    for (const publico of [{ tipo: "selecao", clientes: "veneno" }, { tipo: "constructor" }, { tipo: "selecao", clientes: [1, "x"] }, null]) {
      expect((await criarCampanha("Promo", publico as unknown as Publico, "2099-01-01T10:00")).ok).toBe(false);
    }
    expect(inserir).not.toHaveBeenCalled();
  });

  it("o erro de uma campanha não para a seguinte", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    enviar.mockRejectedValueOnce(new Error("falhou")).mockResolvedValueOnce({ enviados: 1, pulados: 0, motivosPulo: {} });
    expect(await processarCampanhasVencidas()).toEqual({ campanhas: 2, enviados: 1 });
    expect(cancelar).toHaveBeenCalledWith("ruim");
    expect(cancelar).not.toHaveBeenCalledWith("boa");
  });

  it("mensagem agendada não sai se o plano deixou de incluir mensagens", async () => {
    casa.plano = "essencial";
    expect(await processarCampanhasVencidas()).toEqual({ campanhas: 2, enviados: 0 });
    casa.plano = null;
    expect(enviar).not.toHaveBeenCalled();
    expect(cancelar).toHaveBeenCalledWith("boa");
  });
});
