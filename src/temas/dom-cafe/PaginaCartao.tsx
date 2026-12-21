import type { CSSProperties } from "react";
import Link from "next/link";
import { Coffee, Gift, QrCode, Stamp } from "lucide-react";
import type { PropsPaginaCartao } from "../tipos";
import { DOM, FONTES_DOM, FOTO_DOM, SOMBRA_DOM } from "./estilo";
import { Etiqueta, FaixaPadrao, Padrao } from "./Pecas";

const TITULO = "font-[family-name:var(--fonte-dom-titulo)] font-bold tracking-tight";

/** Página do cartão da Dom: mesma abertura do cadastro (fachada + logo), cartão real no centro. */
export function PaginaCartaoDom({ estab, primeiroNome, status, wallet, cartao, avisos, guardar, regras, privacidadeHref, outroCartaoHref }: PropsPaginaCartao) {
  const cores = {
    "--estab-primaria": DOM.olivaEscuro,
    "--estab-texto-primaria": DOM.creme,
    "--estab-secundaria": DOM.terracotaEscuro,
    "--estab-texto-secundaria": DOM.creme,
  } as CSSProperties;

  const codigo = <strong className="text-[#7E4F35]">{regras.codigo}</strong>;
  const passos = regras.pontos
    ? [
        { Icone: QrCode, t: "Mostre o código", d: <>Seu código {codigo} no caixa a cada compra.</> },
        {
          Icone: Coffee,
          t: "Ganhe pontos",
          d: (
            <>
              Cada R$ 1 vale {regras.pontos.porReal === 1 ? "1 ponto" : `${regras.pontos.porReal} pontos`}
              {regras.gastoMinimo ? <>, em compras a partir de {regras.gastoMinimo}</> : null}.
            </>
          ),
        },
        { Icone: Gift, t: "Escolha o prêmio", d: <>O valor do prêmio sai do saldo e o resto continua no cartão.</> },
      ]
    : [
        { Icone: QrCode, t: "Mostre no caixa", d: <>Seu código {codigo} a cada compra.</> },
        { Icone: Stamp, t: "Ganhe um selo", d: <>{regras.gastoMinimo ? <>Compras a partir de {regras.gastoMinimo} valem 1 selo.</> : <>Cada compra vale 1 selo.</>}</> },
        {
          Icone: Gift,
          t: "Recompensa",
          d: regras.meta && regras.recompensa ? <>Com {regras.meta} selos: <strong>{regras.recompensa}</strong>.</> : <>Cartão completo, recompensa liberada.</>,
        },
      ];

  return (
    <div style={cores} className={`${FONTES_DOM} min-h-dvh overflow-x-clip bg-[#F2EAD7] font-[family-name:var(--fonte-dom)] text-[#3B2A1E]`}>
      <section className="relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${FOTO_DOM}/fachada-800.webp`}
          srcSet={`${FOTO_DOM}/fachada-800.webp 800w, ${FOTO_DOM}/fachada-1600.webp 1086w`}
          sizes="100vw"
          alt=""
          className="absolute inset-0 size-full object-cover object-[50%_78%]"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(59,42,30,0.3)_0%,rgba(59,42,30,0.6)_55%,rgba(59,42,30,0.88)_100%)]" />
        <Etiqueta giro="-4deg" className="top-4 right-4 bg-[#F2EAD7] px-3.5 py-2 text-sm text-[#3B2A1E]">
          Meu cartão
        </Etiqueta>
        <div className="relative z-10 mx-auto flex max-w-xl flex-col items-start gap-4 px-5 pt-16 pb-14">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${FOTO_DOM}/logo.png`} alt={estab.nome} className="h-14 w-auto" />
          <h1 className={`${TITULO} min-w-0 text-[2.2rem] leading-tight break-words text-[#F2EAD7]`}>
            Olá, {primeiroNome}!
            <br />
            <span className="font-[family-name:var(--fonte-dom)] text-xl font-medium text-[#F2EAD7]/90">
              {regras.pontos ? "Seus pontos estão aqui." : "Seus selos estão aqui."}
            </span>
          </h1>
        </div>
      </section>

      <main className="mx-auto -mt-6 flex max-w-xl flex-col gap-10 px-5 pb-14">
        {status ? (
          <p role="status" className={`relative z-10 self-center rounded-full border border-[#E3D6BC] bg-[#FBF7EE] px-5 py-2.5 text-center text-sm font-semibold ${SOMBRA_DOM}`}>
            {status === "novo" ? "Cartão criado! Mostre o código no caixa." : "Este telefone já tinha um cartão: aqui está ele."}
          </p>
        ) : null}

        {/* Wallet perto do cartão: acima logo depois de criar, abaixo nas outras visitas (regra de todo tema) */}
        {status ? wallet : null}

        <section aria-label="Seu cartão" className="relative isolate">
          <div aria-hidden className="absolute inset-0 -z-10 translate-x-2 translate-y-3 rotate-2 rounded-3xl bg-[#B491A9]" />
          <div className="mx-auto max-w-[380px] rounded-3xl shadow-[0_0_0_1px_#E3D6BC,0_24px_50px_-28px_rgba(59,42,30,0.7)]">{cartao}</div>
        </section>

        {avisos}

        {status ? null : wallet}

        <section aria-labelledby="titulo-como" className="flex flex-col gap-4">
          <h2 id="titulo-como" className={`${TITULO} text-3xl`}>
            Como funciona
          </h2>
          <ol className="grid gap-3">
            {passos.map(({ Icone, t, d }, i) => (
              <li key={t} className={`flex items-center gap-4 rounded-2xl border border-[#E3D6BC] bg-[#FBF7EE] p-4 ${SOMBRA_DOM}`}>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#5C5D33] text-lg font-semibold text-[#F2EAD7]">{i + 1}</span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold">
                    <Icone aria-hidden className="size-4 text-[#7E4F35]" /> {t}
                  </p>
                  <p className="text-sm text-[#6B5443]">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-sm text-[#6B5443]">{regras.pontos ? "Os prêmios são entregues no caixa." : "A recompensa é entregue no caixa e o cartão começa de novo."}</p>
        </section>

        <section aria-labelledby="titulo-guardar" className="relative flex flex-col gap-3 overflow-hidden rounded-3xl bg-[#A4A579] p-6 text-[#3B2A1E]">
          <Padrao className="absolute inset-0 mix-blend-multiply" opacidade={0.12} />
          <h2 id="titulo-guardar" className={`${TITULO} relative text-3xl`}>
            Guarde no celular
          </h2>
          <p className="relative">Este link é o seu cartão. Salve para abrir com um toque.</p>
          <div className="relative">{guardar}</div>
          <p className="relative text-sm">Trocou de celular? Abra de novo com o mesmo celular e o seu primeiro nome, e o cartão volta.</p>
        </section>
      </main>

      <FaixaPadrao />

      <footer className="flex flex-col items-center gap-3 px-5 py-10 text-center">
        <a href="https://www.instagram.com/dompraiadorosa/" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#7E4F35] underline-offset-4 hover:underline">
          @dompraiadorosa
        </a>
        <Link href={privacidadeHref} className="text-sm font-semibold underline underline-offset-4">
          Política de privacidade
        </Link>
        <Link href={outroCartaoHref} className="text-sm text-[#6B5443] underline underline-offset-4">
          Não é o seu cartão? Criar outro
        </Link>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#6B5443]">por Bicuíra Digital</p>
      </footer>
    </div>
  );
}
