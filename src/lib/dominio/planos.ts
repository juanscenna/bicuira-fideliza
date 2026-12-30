// O que cada plano inclui (docs/PLANOS-SAAS.md). `null` = acordo antigo, sem limites.
import type { TipoAutomatica } from "@/lib/notificacoes/regras";
import type { PlanoSaas } from "@/temas/editavel/visual";

export const PLANOS = ["gratis", "essencial", "profissional"] as const satisfies readonly PlanoSaas[];
export const ehPlano = (v: unknown): v is PlanoSaas => PLANOS.includes(v as PlanoSaas);

/** Iguais a limite_de_clientes() no banco, que é quem decide. */
export const LIMITE_CLIENTES: Record<PlanoSaas, number> = { gratis: 50, essencial: 300, profissional: 2000 };
export const PRECO_MENSAL: Record<PlanoSaas, string> = { gratis: "R$ 0", essencial: "R$ 49,90", profissional: "R$ 99,90" };
/** Igual a preco_do_plano() no banco. */
export const PRECO_CENTAVOS = { essencial: 4990, profissional: 9990 } as const;
export type PlanoPago = keyof typeof PRECO_CENTAVOS;
export const ehPlanoPago = (v: unknown): v is PlanoPago => v === "essencial" || v === "profissional";
/** Dias entre passar do limite e parar de receber clientes novos. */
export const DIAS_DE_FOLGA = 15;

export const ITENS_PLANO: Record<PlanoSaas, string[]> = {
  gratis: ["Até 50 clientes ativos", "1 prêmio", "Modelo Limpo, com a nossa marca", "Sem avisos automáticos"],
  essencial: ["Até 300 clientes ativos", "Até 3 prêmios", "Os 4 modelos, sem a nossa marca", "Aviso de prêmio liberado", "Resumo do mês"],
  profissional: ["Até 2.000 clientes ativos", "Prêmios sem limite", "A Bicuíra cria o seu cartão", "Todos os avisos e mensagens próprias", "Quem voltou e quem sumiu", "Morador, turista e pousadas"],
};

const completo = (p: PlanoSaas | null) => p === null || p === "profissional";
export const temMensagens = completo;
export const temPousadas = completo;
/** regras diferentes para morador e turista */
export const temGrupos = completo;
export const temMetricasCompletas = completo;
export const planoDoAviso = (tipo: TipoAutomatica): PlanoSaas => (tipo === "recompensa_disponivel" ? "essencial" : "profissional");
export const temAviso = (p: PlanoSaas | null, tipo: TipoAutomatica) => completo(p) || (p === "essencial" && planoDoAviso(tipo) === "essencial");

export const ehMaior = (a: PlanoSaas, b: PlanoSaas) => PLANOS.indexOf(a) > PLANOS.indexOf(b);

/** Dia 1º do mês seguinte em São Paulo (sem horário de verão desde 2019). */
export function inicioDoMesSeguinte(agora = new Date()) {
  const sp = new Date(agora.getTime() - 3 * 3_600_000);
  return new Date(Date.UTC(sp.getUTCFullYear(), sp.getUTCMonth() + 1, 1, 3)).toISOString();
}

/** Aviso do Início sobre clientes ativos. `null` = tudo dentro. */
export function situacaoDoLimite(plano: PlanoSaas | null, ativos: number, passouEm: string | null, agora = Date.now()) {
  if (!plano) return null;
  const limite = LIMITE_CLIENTES[plano];
  const para = passouEm ? new Date(Date.parse(passouEm) + DIAS_DE_FOLGA * 86_400_000) : null;
  if (para && para.getTime() <= agora && ativos >= limite) return { limite, parou: true, para: null };
  return ativos > limite ? { limite, parou: false, para: para && para.getTime() > agora ? para.toISOString() : null } : null;
}
