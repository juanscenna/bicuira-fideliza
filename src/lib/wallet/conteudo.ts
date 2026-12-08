// Textos do cartão, iguais no Apple Wallet, no Google Wallet e no cartão web.
import { formatarReais } from "@/lib/dominio/dinheiro";
import { statusPontos } from "@/lib/dominio/pontos";
import type { DadosPass } from "./dados";

type ComModelo = Partial<Pick<DadosPass, "modelo" | "saldo" | "premios" | "pontosPorReal">>;

export function progresso(d: Pick<DadosPass, "carimbos" | "meta"> & ComModelo) {
  if (d.modelo === "pontos") return (d.saldo ?? 0).toLocaleString("pt-BR");
  return `${d.carimbos}/${d.meta}`;
}

export function statusRecompensa(d: Pick<DadosPass, "carimbos" | "meta" | "recompensa"> & ComModelo) {
  if (d.modelo === "pontos") return statusPontos(d.saldo ?? 0, d.premios ?? []);
  return d.carimbos >= d.meta ? `Disponível: ${d.recompensa}` : `${d.meta - d.carimbos === 1 ? "Falta" : "Faltam"} ${d.meta - d.carimbos} para ${d.recompensa}`;
}

/** Escada de prêmios por extenso (verso do cartão): "100 pontos: Refri" por linha. */
export function listaPremios(d: Pick<DadosPass, "premios">) {
  return d.premios.length ? d.premios.map((p) => `${p.pontos.toLocaleString("pt-BR")} pontos: ${p.nome}`).join("\n") : "Prêmios em breve.";
}

export function regras(d: Pick<DadosPass, "meta" | "recompensa" | "gastoMinimoCentavos"> & { porEstadia?: boolean } & ComModelo) {
  if (d.modelo === "pontos") {
    const n = d.pontosPorReal ?? 1;
    return [
      `Cada R$ 1 gasto vale ${n === 1 ? "1 ponto" : `${n} pontos`}${d.gastoMinimoCentavos > 0 ? `, em visitas a partir de ${formatarReais(d.gastoMinimoCentavos)}` : ""}.`,
      "Troque seus pontos pelo prêmio que quiser: o valor do prêmio sai do saldo e o resto continua no cartão.",
      `Mostre o QR Code ou o código ${d.porEstadia ? "na recepção" : "no caixa"}.`,
    ].join(" ");
  }
  // pousada: 1 selo por estadia, entregue na recepção
  if (d.porEstadia)
    return [
      "Ganhe 1 selo a cada hospedagem.",
      `Com ${d.meta} selos você ganha: ${d.recompensa}.`,
      "Mostre o QR Code ou o código na recepção. A recompensa é entregue na recepção e o cartão recomeça.",
    ].join(" ");
  return [
    d.gastoMinimoCentavos > 0 ? `Ganhe 1 selo a cada visita a partir de ${formatarReais(d.gastoMinimoCentavos)}.` : "Ganhe 1 selo a cada visita.",
    `Com ${d.meta} selos você ganha: ${d.recompensa}.`,
    "Mostre o QR Code ou o código no caixa. A recompensa é entregue no balcão e o cartão recomeça.",
  ].join(" ");
}

/** "#25433D" → "rgb(37, 67, 61)" (formato do pass.json da Apple) */
export function rgb(hex: string) {
  const h = hex.replace("#", "");
  return `rgb(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)})`;
}

/** Limite de caracteres das mensagens personalizadas, seguro para Apple e Google. */
export const LIMITE_MENSAGEM = 150;
