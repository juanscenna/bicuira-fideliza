import { Check, Gift } from "lucide-react";
import { situacaoPontos } from "@/lib/dominio/pontos";
import type { PropsCartao, EstabTema } from "../tipos";
import { urlLogo } from "@/lib/logo";
import { DESENHO_SELO } from "./icones";
import { FONTES_EDITAVEL } from "./fontes";
import { estiloDo, type Estilo, type ModeloVisual, type Visual } from "./visual";

const FONTE: Record<ModeloVisual, string> = {
  limpo: "font-sans font-extrabold tracking-tight",
  escuro: "font-[family-name:var(--fonte-escuro)] uppercase",
  praia: "font-display",
  cafe: "font-[family-name:var(--fonte-cafe)] font-bold",
};

type Base = { /** prévia do editor: sem o QR Code */ compacto?: boolean; estab: EstabTema; visual: Visual; cliente: { nome: string; codigo: string }; qrSvg: string };

/** Cartão de selos montado no editor. */
export function CartaoEditavel(p: PropsCartao & { compacto?: boolean }) {
  const v = p.estab.visual!;
  const e = estiloDo(v);
  const feitos = Math.min(p.carimbos, p.meta);
  const faltam = p.meta - feitos;
  const colunas = p.meta <= 5 ? p.meta : p.meta === 6 ? 3 : p.meta <= 8 ? 4 : p.meta <= 10 ? 5 : 6;
  return (
    <Quadro {...p} visual={v} titulo="Cartão fidelidade" numero={<>{feitos}<span className="text-[0.5em]" style={{ color: e.suave }}>/{p.meta}</span></>}>
      <section aria-label={`${feitos} de ${p.meta} selos`}>
        <ol className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
          {Array.from({ length: p.meta }, (_, i) => (
            <li key={i} className="flex justify-center">
              <Selo v={v} e={e} feito={i < feitos} ultimo={i === p.meta - 1} novo={p.carimboNovo === i} giro={i} />
            </li>
          ))}
        </ol>
        <p className="mt-5 text-base leading-snug">
          {faltam === 0 ? "Prêmio liberado! Mostre " + (p.estab.porEstadia ? "na recepção." : "no caixa.") : `${faltam === 1 ? "Falta" : "Faltam"} ${faltam} ${faltam === 1 ? "selo" : "selos"} para ganhar`}
        </p>
        <p className={`text-2xl leading-tight [overflow-wrap:anywhere] ${FONTE[v.modelo]}`} style={{ color: e.acento }}>{p.recompensa}</p>
      </section>
    </Quadro>
  );
}

/** Cartão de pontos montado no editor. */
export function CartaoPontosEditavel(p: Base & { saldo: number; premios: { id: string; nome: string; pontos: number }[] }) {
  const e = estiloDo(p.visual);
  const s = situacaoPontos(p.saldo, p.premios);
  const status = s.proximo
    ? `${s.proximo.faltam === 1 ? "Falta" : "Faltam"} ${s.proximo.faltam.toLocaleString("pt-BR")} para ${s.proximo.nome}`
    : p.premios.length ? `Prêmio liberado! Mostre ${p.estab.porEstadia ? "na recepção" : "no caixa"}.` : "Prêmios em breve";
  return (
    <Quadro {...p} titulo="Cartão de pontos" numero={<>{p.saldo.toLocaleString("pt-BR")}<span className="ml-1 text-[0.4em]" style={{ color: e.suave }}>{p.saldo === 1 ? "ponto" : "pontos"}</span></>}>
      {s.proximo ? (
        <div aria-hidden className="h-3.5 overflow-hidden rounded-full" style={{ background: e.vazio }}>
          <div className="h-full rounded-full motion-safe:animate-[barra_900ms_ease-out]" style={{ width: `${Math.max(Math.round(s.progresso * 100), 3)}%`, background: e.destaque }} />
        </div>
      ) : null}
      <p className="mt-2.5 font-semibold [overflow-wrap:anywhere]">{status}</p>
      {p.premios.length ? (
        <ul className="mt-3 flex flex-col" aria-label="Prêmios">
          {(p.compacto ? p.premios.slice(0, 2) : p.premios).map((x) => {
            const liberado = p.saldo >= x.pontos;
            return (
              <li key={x.id} className="flex items-center gap-3 border-t py-2.5" style={{ borderColor: e.vazio, color: liberado ? e.acento : e.texto }}>
                {liberado ? <Check aria-hidden className="size-5 shrink-0" strokeWidth={3} /> : <Gift aria-hidden className="size-5 shrink-0" style={{ color: e.suave }} />}
                <span className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${liberado ? "font-bold" : ""}`}>{x.nome}</span>
                <span className="shrink-0 tabular-nums">{x.pontos.toLocaleString("pt-BR")}</span>
                <span className="sr-only">{liberado ? "pontos (liberado)" : "pontos"}</span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </Quadro>
  );
}

/** Moldura comum: topo de cada modelo, conteúdo e QR Code. */
function Quadro({ compacto, estab, visual: v, cliente, qrSvg, titulo, numero, children }: Base & { titulo: string; numero: React.ReactNode; children: React.ReactNode }) {
  const e = estiloDo(v);
  const praia = v.modelo === "praia";
  const cafe = v.modelo === "cafe";
  // no mar da Praia ou sobre foto, os textos do topo usam uma cor só
  const corTopo = v.foto ? "#FFFFFF" : praia ? e.sobreAcento : null;
  const topo = corTopo ? { background: v.foto ? "#1C1C1C" : e.acento, color: corTopo } : undefined;
  return (
    <article
      aria-label={`${titulo} ${estab.nome}`}
      className={`${FONTES_EDITAVEL} relative mx-auto w-full max-w-[380px] overflow-hidden rounded-3xl ${v.modelo === "limpo" ? "border border-black/10" : ""}`}
      style={{ background: e.fundo, color: e.texto }}
    >
      {v.modelo === "limpo" ? <div aria-hidden className="h-2" style={{ background: e.destaque }} /> : null}
      {cafe ? <div aria-hidden className="pointer-events-none absolute inset-2 rounded-2xl border-2 border-dashed" style={{ borderColor: `${e.acento}59` }} /> : null}
      <header className={`relative px-6 pt-6 ${v.foto ? "pb-6" : praia ? "pb-14" : "pb-1"}`} style={topo}>
        {v.foto ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urlLogo(v.foto)!} alt="" className="absolute inset-0 size-full object-cover" />
            {/* véu que mantém 4,5:1 no texto branco até sobre foto branca */}
            <span aria-hidden className="absolute inset-0 bg-black/55" />
          </>
        ) : praia ? <Mar sol={v.destaque ?? "#F6B24A"} areia={e.fundo} onda={e.sobreAcento} /> : null}
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <Logo estab={estab} v={v} e={e} />
          </div>
          <p className={`shrink-0 leading-none tabular-nums ${v.modelo === "escuro" ? "text-7xl" : "text-5xl"} ${FONTE[v.modelo]}`} style={corTopo ? undefined : { color: e.acento }}>
            <NumeroTopo cor={corTopo}>{numero}</NumeroTopo>
          </p>
        </div>
        <p className={`relative mt-2 text-xl leading-tight [overflow-wrap:anywhere] ${FONTE[v.modelo]}`}>{estab.nome}</p>
        <p className="relative text-xs" style={corTopo ? undefined : { color: e.suave }}>{titulo}</p>
      </header>
      <div className={`relative px-6 ${praia ? "pt-2" : "pt-5"} ${compacto ? "pb-6" : ""}`}>{children}</div>
      {compacto ? null : <div className="relative m-6 mt-5 flex items-center gap-4 rounded-2xl bg-white p-3 text-[#111]">
        <div className="size-24 shrink-0 [&_svg]:size-full" aria-hidden dangerouslySetInnerHTML={{ __html: qrSvg }} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{cliente.nome}</p>
          <p className="font-mono text-3xl font-black tracking-widest">{cliente.codigo}</p>
          <p className="text-xs">{estab.porEstadia ? "Mostre na recepção a cada hospedagem." : "Mostre no caixa a cada visita."}</p>
        </div>
      </div>}
    </article>
  );
}

/** Sobre a cor da casa ou sobre a foto, a parte apagada do número ("/10") acompanha o texto do topo. */
function NumeroTopo({ cor, children }: { cor: string | null; children: React.ReactNode }) {
  return cor ? <span className="[&>span]:!text-current" style={{ color: cor }}>{children}</span> : <>{children}</>;
}

function Logo({ estab, v, e }: { estab: EstabTema; v: Visual; e: Estilo }) {
  if (estab.logoUrl)
    return (
      // placa branca: a logo aparece em qualquer fundo, mesmo com transparência
      <span className={`inline-flex h-16 max-w-44 items-center rounded-xl ${v.modelo === "limpo" && !v.foto ? "" : "bg-white px-2.5 py-1.5"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={estab.logoUrl} alt="" className="max-h-full max-w-full object-contain" />
      </span>
    );
  const praia = v.modelo === "praia";
  return (
    <span aria-hidden className={`grid size-14 place-items-center rounded-full text-2xl ${FONTE[v.modelo]}`} style={praia ? { background: e.fundo, color: e.acento } : { background: e.acento, color: e.sobreAcento }}>
      {estab.nome.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Selo({ v, e, feito, ultimo, novo, giro }: { v: Visual; e: Estilo; feito: boolean; ultimo: boolean; novo: boolean; giro: number }) {
  const { Icone } = DESENHO_SELO[v.icone];
  const forma = v.modelo === "escuro" ? "rounded-xl" : "rounded-full";
  const tinta = v.modelo === "cafe"; // carimbo de tinta: contorno duplo e levemente torto
  const estilo = feito
    ? tinta
      ? { border: `3px double ${e.destaque}`, color: e.destaque, transform: `rotate(${[-9, 6, -4, 10, -7][giro % 5]}deg)` }
      : { background: e.destaque, color: e.sobreDestaque }
    : v.modelo === "limpo" || v.modelo === "praia"
      ? { background: e.vazio, color: e.suave }
      : { border: `2px dashed ${e.suave}80`, color: e.suave };
  return (
    <span className={`flex aspect-square w-full max-w-14 items-center justify-center ${forma} ${novo ? "animate-[carimbo_600ms_ease-out]" : ""}`} style={estilo}>
      {feito && v.selo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={urlLogo(v.selo)!} alt="" className="size-4/5 object-contain" />
      ) : feito ? <Icone aria-hidden className="size-[56%]" strokeWidth={2.2} /> : ultimo ? <Gift aria-hidden className="size-1/2" /> : null}
    </span>
  );
}

/** Topo da Praia: sol baixo e a onda que encontra a areia. */
function Mar({ sol, areia, onda }: { sol: string; areia: string; onda: string }) {
  return (
    <svg aria-hidden className="absolute inset-x-0 bottom-0 h-24 w-full" viewBox="0 0 380 96" preserveAspectRatio="none">
      <circle cx="276" cy="66" r="34" fill={sol} />
      <path d="M0 62c40-16 72-16 112 0s76 16 116 0 76-16 152-2v36H0z" fill={onda} opacity="0.22" />
      <path d="M0 78c48-18 86-14 128-2s88 14 132 0 82-12 120-2v24H0z" fill={areia} />
    </svg>
  );
}
