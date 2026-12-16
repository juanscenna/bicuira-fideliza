import type { CSSProperties } from "react";
import type { PropsMoldura } from "../tipos";
import { DOM, FONTES_DOM, FOTO_DOM } from "./estilo";
import { Padrao } from "./Pecas";

/** Dom: cabeçalho oliva com a logo e o padrão da xícara; conteúdo numa folha creme. */
export function MolduraDom({ estab, children }: PropsMoldura) {
  const cores = {
    "--estab-primaria": DOM.olivaEscuro,
    "--estab-texto-primaria": DOM.creme,
    "--estab-secundaria": DOM.terracotaEscuro,
    "--estab-texto-secundaria": DOM.creme,
  } as CSSProperties;

  return (
    <div style={cores} className={`${FONTES_DOM} flex min-h-dvh flex-col bg-[#F2EAD7] font-[family-name:var(--fonte-dom)] text-[#3B2A1E]`}>
      <header className="relative flex flex-col items-center overflow-hidden bg-[#A4A579] px-5 pt-10 pb-16 text-center">
        <Padrao className="absolute inset-0 mix-blend-multiply" opacidade={0.18} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${FOTO_DOM}/logo.png`} alt={estab.nome} className="relative h-20 w-auto" />
      </header>
      <main className="-mt-8 flex-1 rounded-t-[2rem] bg-[#F2EAD7] px-5 pt-8 pb-10">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </main>
      <footer className="bg-[#F2EAD7] px-5 pb-6 text-center text-xs font-semibold uppercase tracking-[0.25em] text-[#6B5443]">
        por Bicuíra Digital
      </footer>
    </div>
  );
}
