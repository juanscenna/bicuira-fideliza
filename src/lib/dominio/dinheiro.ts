const formatador = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 1500 → "R$ 15,00" */
export function formatarReais(centavos: number) {
  return formatador.format(centavos / 100);
}

/**
 * Converte o que o dono digitou em centavos. Aceita "15", "15,5", "15,50", "1.234,56", "R$ 15".
 * Devolve null se não for um valor válido.
 */
export function lerReais(texto: string): number | null {
  const limpo = texto.replace(/[R$\s]/g, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$|^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  let normalizado: string;
  if (limpo.includes(",")) normalizado = limpo.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) normalizado = limpo.replace(/\./g, "");
  else normalizado = limpo;
  const valor = Math.round(Number(normalizado) * 100);
  return Number.isFinite(valor) && valor >= 0 ? valor : null;
}

/** Parte da Bicuíra sobre o consumo: 1.842.000 centavos a 1,5% → 27.630 (arredonda para o centavo mais próximo). */
export function percentualDe(centavos: number, percentual: number) {
  return Math.round((centavos * Math.round(percentual * 100)) / 10000);
}

/** 1.5 → "1,5%" · 2 → "2%" */
export function formatarPercentual(percentual: number) {
  return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(percentual)}%`;
}

/** "1,5", "1.5", "2", "1,5%" → 1.5 · inválido → null */
export function lerPercentual(texto: string): number | null {
  const limpo = texto.replace(/[%\s]/g, "").replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(limpo)) return null;
  const valor = Number(limpo);
  return valor >= 0 && valor <= 100 ? valor : null;
}
