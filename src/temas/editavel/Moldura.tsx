import type { CSSProperties } from "react";
import Link from "next/link";
import type { PropsMoldura } from "../tipos";
import { FONTES_EDITAVEL } from "./fontes";
import { estiloDo } from "./visual";

/** Página de cadastro, do cartão e de privacidade no visual montado no editor. Texto e campos ficam sobre branco. */
export function MolduraEditavel({ estab, children }: PropsMoldura) {
  const v = estab.visual!;
  const e = estiloDo({ ...v, modelo: v.modelo === "escuro" ? "limpo" : v.modelo });
  const topo = v.modelo === "escuro" ? estiloDo(v) : null;
  const cores = {
    "--estab-primaria": e.acento,
    "--estab-texto-primaria": e.sobreAcento,
    "--estab-secundaria": e.destaque,
    "--estab-texto-secundaria": e.sobreDestaque,
  } as CSSProperties;
  return (
    <div style={{ ...cores, background: e.fundo, color: e.texto }} className={`${FONTES_EDITAVEL} flex min-h-dvh flex-col`}>
      <header className="px-5 py-5" style={topo ? { background: topo.fundo, color: topo.texto } : { background: e.acento, color: e.sobreAcento }}>
        <div className="mx-auto flex max-w-md items-center gap-3">
          {estab.logoUrl ? (
            <span className="flex h-14 max-w-24 shrink-0 items-center rounded-xl min-[360px]:max-w-36 bg-white px-2 py-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={estab.logoUrl} alt="" className="max-h-full max-w-full object-contain" />
            </span>
          ) : null}
          <p className="min-w-0 text-2xl font-extrabold leading-tight [overflow-wrap:anywhere]">{estab.nome}</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-5 py-6">{children}</main>
      {estab.semMarca ? null : (
        <footer className="px-5 pb-6 text-center text-sm">
          Feito com <Link href="/" className="font-semibold underline underline-offset-2">Bicuíra Fideliza</Link>
        </footer>
      )}
    </div>
  );
}
