"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Gift } from "lucide-react";
import { DOM, FOTO_DOM, PREMIOS_DOM } from "./estilo";

// saldos da demonstração: o cliente volta algumas vezes e libera o primeiro prêmio
const SALDOS = [12, 31, 58, 74];
const ESPERA_MS = 1700;

function useMovimentoReduzido() {
  return useSyncExternalStore(
    (avisar) => {
      const m = window.matchMedia("(prefers-reduced-motion: reduce)");
      m.addEventListener("change", avisar);
      return () => m.removeEventListener("change", avisar);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/**
 * Cartão de pontos de demonstração (ilustração, sem dados de cliente): o saldo sobe algumas vezes,
 * a barra anda e o cappuccino é liberado. Roda uma vez e para; com reduzir movimento, fica parado.
 */
export function CartaoDemoDom() {
  const reduzido = useMovimentoReduzido();
  const [passo, setPasso] = useState(0);
  const caixa = useRef<HTMLDivElement>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const el = caixa.current;
    if (!el || typeof IntersectionObserver === "undefined") return setVisivel(true);
    const obs = new IntersectionObserver(([e]) => e.isIntersecting && setVisivel(true), { rootMargin: "0px 0px -20% 0px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (reduzido || !visivel || passo >= SALDOS.length - 1) return;
    const t = setTimeout(() => setPasso((p) => p + 1), ESPERA_MS);
    return () => clearTimeout(t);
  }, [reduzido, visivel, passo]);

  const saldo = reduzido ? SALDOS[SALDOS.length - 1] : SALDOS[passo];
  const proximo = PREMIOS_DOM.find((p) => p.pontos > saldo)!;
  const anterior = [...PREMIOS_DOM].reverse().find((p) => p.pontos <= saldo);
  const base = anterior?.pontos ?? 0;
  const progresso = (saldo - base) / (proximo.pontos - base);

  return (
    <div ref={caixa} aria-hidden className="relative isolate mx-auto w-full max-w-[360px] py-6">
      <div className="absolute inset-x-0 inset-y-6 -z-10 translate-x-3 translate-y-2 rotate-3 rounded-3xl bg-[#B491A9]" />
      <article className="-rotate-1 overflow-hidden rounded-3xl border border-[#E3D6BC] bg-[#F2EAD7] text-[#3B2A1E] shadow-[0_24px_50px_-28px_rgba(59,42,30,0.7)]">
        <div className="h-2 bg-[#A4A579]" />
        <header className="flex items-end justify-between gap-3 px-6 pt-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${FOTO_DOM}/logo-cafe.png`} alt="" className="h-11 w-auto" />
          <p className="text-right leading-none">
            <span key={saldo} className="block font-[family-name:var(--fonte-dom-titulo)] text-5xl font-bold tabular-nums text-[#A0694A] motion-safe:animate-[carimbo_500ms_ease-out]">
              {saldo}
            </span>
            <span className="text-sm font-semibold text-[#6B5443]">pontos</span>
          </p>
        </header>
        <div className="px-6 pt-5">
          <div className="h-3 overflow-hidden rounded-full bg-[#E3D6BC]">
            <div className="h-full rounded-full bg-[#5C5D33] transition-[width] duration-700 ease-out" style={{ width: `${Math.max(progresso * 100, 4)}%` }} />
          </div>
          <p className="mt-3 inline-flex rounded-full bg-[#5C5D33] px-4 py-1.5 text-sm font-bold text-[#F2EAD7]">
            {anterior ? `${anterior.nome} liberado!` : `Faltam ${proximo.pontos - saldo} para ${proximo.nome}`}
          </p>
          <ul className="mt-4 flex flex-col gap-2 pb-6">
            {PREMIOS_DOM.slice(0, 3).map((p) => {
              const ok = saldo >= p.pontos;
              return (
                <li
                  key={p.nome}
                  className="flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-sm transition-colors duration-500"
                  style={ok ? { borderColor: DOM.terracotaEscuro, background: "#FBF7EE" } : { borderColor: DOM.areia, borderStyle: "dashed" }}
                >
                  {ok ? <Check className="size-4 shrink-0 text-[#7E4F35]" strokeWidth={3} /> : <Gift className="size-4 shrink-0 text-[#6B5443]" />}
                  <span className="flex-1 font-semibold">{p.nome}</span>
                  <span className="tabular-nums text-[#6B5443]">{p.pontos}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </article>
    </div>
  );
}
