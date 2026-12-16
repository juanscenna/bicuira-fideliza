import { Coffee, Gift } from "lucide-react";
import type { PropsCartao } from "../tipos";
import { FONTES_DOM, FOTO_DOM } from "./estilo";

/**
 * Cartão de selos da Dom (a Dom usa pontos; este fica pronto se um dia passar para selos):
 * creme, barra oliva, selos de xícara em oliva escuro, número em terracota.
 */
export function CartaoDom({ estab, cliente, carimbos, meta, recompensa, qrSvg, carimboNovo }: PropsCartao) {
  const cheio = carimbos >= meta;
  const colunas = meta <= 5 ? meta : meta <= 10 ? 5 : 6;
  return (
    <article
      aria-label={`Cartão fidelidade ${estab.nome}`}
      className={`${FONTES_DOM} relative mx-auto w-full max-w-[380px] overflow-hidden rounded-3xl border bg-[#F2EAD7] font-[family-name:var(--fonte-dom)] text-[#3B2A1E] ${
        cheio ? "border-[#7E4F35] shadow-[0_0_0_3px_#7E4F35]" : "border-[#E3D6BC] shadow-[0_18px_40px_-26px_rgba(59,42,30,0.5)]"
      }`}
    >
      <div aria-hidden className="h-2 bg-[#A4A579]" />
      <header className="flex items-end justify-between gap-3 px-5 pt-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${FOTO_DOM}/logo-cafe.png`} alt={estab.nome} className="h-11 w-auto" />
        <p className="text-right font-[family-name:var(--fonte-dom-titulo)] text-4xl leading-none font-bold tabular-nums text-[#A0694A]">
          {Math.min(carimbos, meta)}
          <span className="text-lg text-[#6B5443]">/{meta}</span>
        </p>
      </header>

      <section aria-label={`${Math.min(carimbos, meta)} de ${meta} selos`} className="px-5 pt-5">
        <ol className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
          {Array.from({ length: meta }, (_, i) => {
            const feito = i < carimbos;
            const ultimo = i === meta - 1;
            return (
              <li key={i} className="flex justify-center">
                <span
                  className={`flex aspect-square w-full max-w-14 items-center justify-center rounded-full ${
                    feito ? "bg-[#5C5D33] text-[#F2EAD7]" : ultimo ? "border-2 border-[#7E4F35] bg-[#E3D6BC] text-[#7E4F35]" : "border-2 border-dashed border-[#3B2A1E]/30 bg-[#E3D6BC] text-[#3B2A1E]/40"
                  } ${carimboNovo === i ? "animate-[carimbo_600ms_ease-out]" : ""}`}
                >
                  {ultimo && !feito ? <Gift className="size-1/2" aria-hidden /> : <Coffee className="size-1/2" aria-hidden />}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-5 rounded-full bg-[#5C5D33] px-4 py-3 text-center text-base font-semibold text-[#F2EAD7]">
          {cheio ? `Ganhou: ${recompensa}! Mostre no caixa` : `${meta - carimbos === 1 ? "Falta" : "Faltam"} ${meta - carimbos} para ${recompensa}`}
        </p>
      </section>

      <div className="m-5 flex items-center gap-4 rounded-2xl border border-[#E3D6BC] bg-[#FBF7EE] p-3">
        <div className="size-24 shrink-0 rounded-lg bg-white p-1 min-[360px]:size-28 [&_svg]:size-full" aria-hidden dangerouslySetInnerHTML={{ __html: qrSvg }} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{cliente.nome}</p>
          <p className="text-2xl font-bold tracking-wider text-[#7E4F35] min-[360px]:text-3xl min-[360px]:tracking-widest">{cliente.codigo}</p>
          <p className="text-xs text-[#6B5443]">Mostre no caixa a cada compra.</p>
        </div>
      </div>
    </article>
  );
}
