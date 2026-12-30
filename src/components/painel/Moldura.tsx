import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { LogOut, Settings } from "lucide-react";
import { sair } from "@/app/entrar/acoes";
import type { TemaPainel } from "@/temas/paineis";
import { Navegacao, type ItemMenu } from "./Navegacao";

/** Estrutura comum dos painéis: topo com nome, menu e área de conteúdo. */
export function Moldura({
  titulo,
  subtitulo,
  itens,
  itensCelular = itens,
  raiz,
  conta,
  tema,
  children,
}: {
  titulo: string;
  subtitulo: string;
  itens: ItemMenu[];
  /** barra de baixo no celular: no máximo 5; com 1 item só, a barra não aparece */
  itensCelular?: ItemMenu[];
  raiz: string;
  /** página da conta, no topo */
  conta?: string;
  /** identidade do restaurante (src/temas/paineis.ts); sem tema, fica com a da Bicuíra */
  tema?: TemaPainel;
  children: ReactNode;
}) {
  const barra = itensCelular.length > 1;
  return (
    <div style={{ "--barra": barra ? "calc(4rem + env(safe-area-inset-bottom))" : "env(safe-area-inset-bottom)" } as CSSProperties} className={`flex min-h-dvh flex-col ${tema?.classe ?? ""}`}>
      <header
        className={`relative isolate flex items-center justify-between gap-4 overflow-hidden bg-restinga px-4 py-3 text-areia md:px-6 ${
          tema ? "!bg-[var(--painel-topo)] py-3 md:py-7" : ""
        }`}
      >
        {tema ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tema.foto} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
            <div className="absolute inset-0 -z-10 bg-[image:var(--painel-topo-veu)]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tema.logoUrl} alt="" className={tema.logoClasse ?? "size-12 shrink-0 rounded-full shadow-[0_0_0_4px_#E8115A,0_14px_40px_rgba(232,17,90,0.55)] md:size-20"} />
          </>
        ) : null}
        <div className="min-w-0 flex-1">
          {/* no celular o topo fica numa linha só: a etiqueta sai e o nome não quebra */}
          <p className={`hidden md:block ${tema ? "" : "text-sm text-areia/80"}`}>
            <span className={tema ? (tema.etiquetaClasse ?? "mb-1 inline-block -rotate-2 rounded-md bg-[#E8115A] px-2 py-1 text-xs font-black uppercase text-[#F3EEE5]") : ""}>{subtitulo}</span>
          </p>
          <p className={`truncate font-display text-xl leading-tight md:text-2xl ${tema ? "text-[var(--painel-texto-topo)]" : ""}`}>{titulo}</p>
        </div>
        {conta ? (
          <Link href={conta} className={`flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold ${tema ? "text-[var(--painel-texto-topo)] hover:bg-white/10" : "text-areia hover:bg-areia/10"}`}>
            <Settings aria-hidden className="size-5" />
            <span className="sr-only md:not-sr-only">Conta</span>
          </Link>
        ) : null}
        <form action={sair} className={conta ? "-ml-4" : ""}>
          <button
            type="submit"
            className={`flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold ${tema ? "text-[var(--painel-texto-topo)] hover:bg-white/10" : "text-areia hover:bg-areia/10"}`}
          >
            <LogOut aria-hidden className="size-5" />
            <span className="sr-only md:not-sr-only">Sair</span>
          </button>
        </form>
      </header>
      {tema?.faixa ? (
        <div className="relative z-10 overflow-hidden border-y-[length:var(--painel-faixa-borda)] border-[var(--painel-faixa-linha)] bg-[var(--painel-faixa)] py-1.5 text-[var(--painel-faixa-texto)]" aria-hidden>
          <div className="flex w-max gap-6 motion-safe:animate-[faixa_24s_linear_infinite]">
            {[...tema.faixa, ...tema.faixa, ...tema.faixa, ...tema.faixa].map((t, i) => (
              <span key={i} className="flex items-center gap-6 text-sm whitespace-nowrap [font-weight:var(--painel-faixa-peso)] [text-transform:var(--painel-faixa-caixa)]">
                {t}
                <span className="size-2 rounded-full bg-[var(--painel-destaque)]" />
              </span>
            ))}
          </div>
        </div>
      ) : null}
      <div className="flex flex-1 flex-col md:flex-row">
        <div className={`hidden md:flex ${tema ? "md:border-r md:border-[var(--painel-lateral-linha)] md:bg-[var(--painel-lateral)]" : "md:bg-restinga"}`}>
          <Navegacao itens={itens} raiz={raiz} />
        </div>
        <main className="w-full flex-1 px-4 pt-5 pb-[calc(2rem+var(--barra))] md:px-8 md:pt-6 md:pb-10">
          <div className="mx-auto max-w-4xl">{children}</div>
        </main>
        {barra ? (
          <div className="md:hidden">
            <Navegacao itens={itensCelular} raiz={raiz} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
