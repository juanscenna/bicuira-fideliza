// Regras puras do modelo de pontos (iguais às do banco: supabase/migrations/20261208001600_pontos.sql).

export type Premio = { id: string; nome: string; pontos: number };

/** Pontos de uma visita: R$ inteiros × pontos por real, a partir do gasto mínimo (centavos para baixo). */
export function pontosDaVisita(centavos: number, regras: { porReal: number; gastoMinimo: number }) {
  if (centavos < regras.gastoMinimo || centavos < 100) return 0;
  return Math.floor(centavos / 100) * regras.porReal;
}

/** "1 ponto" / "42 pontos" */
export function formatarPontos(n: number) {
  return `${n.toLocaleString("pt-BR")} ${Math.abs(n) === 1 ? "ponto" : "pontos"}`;
}

/**
 * Situação do saldo na escada: prêmios liberados (o saldo cobre), o próximo ainda não alcançado
 * e o progresso até ele (0–1, a partir do último degrau alcançado).
 */
export function situacaoPontos(saldo: number, premios: Pick<Premio, "id" | "nome" | "pontos">[]) {
  const escada = [...premios].sort((a, b) => a.pontos - b.pontos);
  const liberados = escada.filter((p) => p.pontos <= saldo);
  const prox = escada.find((p) => p.pontos > saldo) ?? null;
  const base = liberados.at(-1)?.pontos ?? 0;
  const progresso = prox ? Math.min(Math.max((saldo - base) / (prox.pontos - base), 0), 1) : 1;
  return {
    liberados,
    proximo: prox ? { ...prox, faltam: prox.pontos - saldo } : null,
    progresso,
  };
}

/** Texto curto do que falta (cartão, Wallet): "Faltam 58 para Refri" / "Liberado: Sobremesa". */
export function statusPontos(saldo: number, premios: Pick<Premio, "id" | "nome" | "pontos">[]) {
  const s = situacaoPontos(saldo, premios);
  if (s.proximo) return `${s.proximo.faltam === 1 ? "Falta" : "Faltam"} ${s.proximo.faltam.toLocaleString("pt-BR")} para ${s.proximo.nome}`;
  if (s.liberados.length) return `Liberado: ${s.liberados.at(-1)!.nome}`;
  return "Prêmios em breve";
}
