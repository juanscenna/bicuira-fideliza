import { Check, Gift } from "lucide-react";
import { situacaoPontos } from "@/lib/dominio/pontos";
import type { FaixaWallet } from "./config";
import type { EstabTema } from "./tipos";

/** Cores do cartão de pontos: as da `faixa` do tema (as mesmas do Google Wallet) + a cor do texto sobre o fundo. */
export type VisualPontos = { faixa: FaixaWallet; texto: string; logo?: string };

export type PropsCartaoPontos = {
  estab: EstabTema;
  cliente: { nome: string; codigo: string };
  saldo: number;
  premios: { id: string; nome: string; pontos: number }[];
  qrSvg: string;
  visual: VisualPontos;
};

/**
 * Cartão de pontos (todos os temas): saldo grande, barra até o próximo prêmio ainda não alcançado
 * e a escada de prêmios com os liberados em destaque. A barra anda uma vez (desligada com reduzir movimento).
 */
export function CartaoPontos({ estab, cliente, saldo, premios, qrSvg, visual }: PropsCartaoPontos) {
  const { faixa, texto } = visual;
  const s = situacaoPontos(saldo, premios);
  const status = s.proximo
    ? `${s.proximo.faltam === 1 ? "Falta" : "Faltam"} ${s.proximo.faltam.toLocaleString("pt-BR")} para ${s.proximo.nome}`
    : premios.length
      ? `Prêmio liberado! Mostre ${estab.porEstadia ? "na recepção" : "no caixa"}.`
      : "Prêmios em breve";
  const caixa = faixa.maiusculas ? "uppercase" : "";

  return (
    <article
      aria-label={`Cartão de pontos ${estab.nome}`}
      className="mx-auto w-full max-w-[380px] overflow-hidden rounded-3xl"
      style={{ background: faixa.fundo, color: texto }}
    >
      <div aria-hidden className="h-2" style={{ background: faixa.barra }} />
      <header className="flex items-end justify-between gap-3 px-6 pt-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] opacity-75">Cartão de pontos</p>
          {visual.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={visual.logo} alt={estab.nome} className="mt-1 h-11 w-auto max-w-full" />
          ) : (
            <p className={`text-xl font-black leading-tight [overflow-wrap:anywhere] ${caixa}`}>{estab.nome}</p>
          )}
        </div>
        <p className="shrink-0 text-right leading-none">
          <span className="block text-5xl font-black tabular-nums" style={{ color: faixa.numero }}>
            {saldo.toLocaleString("pt-BR")}
          </span>
          <span className="text-sm font-semibold" style={{ color: faixa.numeroMeta }}>
            {saldo === 1 ? "ponto" : "pontos"}
          </span>
        </p>
      </header>

      <section aria-label={status} className="px-6 pt-5">
        {s.proximo ? (
          <div aria-hidden className="h-4 overflow-hidden rounded-full" style={{ background: faixa.vazio.fundo === "transparent" ? "rgba(127,127,127,0.25)" : faixa.vazio.fundo }}>
            <div
              className="h-full rounded-full motion-safe:animate-[barra_900ms_ease-out]"
              style={{ width: `${Math.max(Math.round(s.progresso * 100), 3)}%`, background: faixa.pilula }}
            />
          </div>
        ) : null}
        <p
          className={`mt-3 inline-flex rounded-full px-4 py-1.5 text-base font-bold ${caixa}`}
          style={{ background: faixa.pilula, color: faixa.textoPilula }}
        >
          {status}
        </p>

        {premios.length ? (
          <ul className="mt-4 flex flex-col gap-2" aria-label="Prêmios">
            {premios.map((p) => {
              const liberado = saldo >= p.pontos;
              return (
                <li
                  key={p.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-2"
                  style={liberado ? { border: `2px solid ${faixa.aro}` } : { border: faixa.vazio.borda.replace(/^\d+px/, "2px"), opacity: 0.8 }}
                >
                  {liberado ? <Check aria-hidden className="size-5 shrink-0" strokeWidth={3} style={{ color: faixa.aro }} /> : <Gift aria-hidden className="size-5 shrink-0" />}
                  <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">{p.nome}</span>
                  <span className="shrink-0 tabular-nums">{p.pontos.toLocaleString("pt-BR")}</span>
                  <span className="sr-only">{liberado ? "pontos (liberado)" : "pontos"}</span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      <div className="m-6 mt-5 flex items-center gap-4 rounded-2xl bg-white p-3 text-[#111]">
        <div className="size-28 shrink-0 [&_svg]:size-full" aria-hidden dangerouslySetInnerHTML={{ __html: qrSvg }} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{cliente.nome}</p>
          <p className="font-mono text-3xl font-black tracking-widest">{cliente.codigo}</p>
          <p className="text-xs">{estab.porEstadia ? "Mostre na recepção a cada hospedagem." : "Mostre no caixa a cada visita."}</p>
        </div>
      </div>
    </article>
  );
}
