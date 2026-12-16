import type { CSSProperties } from "react";
import { Coffee, QrCode, UserPlus } from "lucide-react";
import type { PropsCadastro } from "../tipos";
import { CartaoDemoDom } from "./CartaoDemo";
import { DOM, FONTES_DOM, FOTO_DOM, SOMBRA_DOM } from "./estilo";
import { Etiqueta, FaixaPadrao, Padrao } from "./Pecas";

const TITULO = "font-[family-name:var(--fonte-dom-titulo)] font-bold tracking-tight";

/**
 * Página de cadastro da Dom – Casa da arte e café (Praia do Rosa): a escada da fachada com a placa,
 * o cartão de pontos de demonstração e o formulário, no creme, oliva e terracota da marca.
 */
export function CadastroDom({ estab, formulario, jaTenho }: PropsCadastro) {
  const cores = {
    "--estab-primaria": DOM.olivaEscuro,
    "--estab-texto-primaria": DOM.creme,
    "--estab-secundaria": DOM.terracotaEscuro,
    "--estab-texto-secundaria": DOM.creme,
  } as CSSProperties;

  return (
    <div style={cores} className={`${FONTES_DOM} min-h-dvh overflow-x-clip bg-[#F2EAD7] font-[family-name:var(--fonte-dom)] text-[#3B2A1E]`}>
      {/* ---------- Abertura: a fachada da Dom + logo ---------- */}
      <section className="relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${FOTO_DOM}/fachada-800.webp`}
          srcSet={`${FOTO_DOM}/fachada-800.webp 800w, ${FOTO_DOM}/fachada-1600.webp 1086w`}
          sizes="100vw"
          alt="Escada de madeira que leva à entrada da Dom, com a placa redonda da casa"
          className="absolute inset-0 size-full object-cover object-[50%_78%]"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(59,42,30,0.25)_0%,rgba(59,42,30,0.55)_55%,rgba(59,42,30,0.85)_100%)]" />

        <Etiqueta giro="-4deg" className="top-4 right-4 bg-[#F2EAD7] px-3.5 py-2 text-sm text-[#3B2A1E] lg:top-8 lg:right-[10%]">
          Cartão de pontos
        </Etiqueta>

        <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-start gap-5 px-5 pt-20 pb-14 lg:flex-row lg:items-end lg:gap-10 lg:pt-28 lg:pb-20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${FOTO_DOM}/logo.png`} alt={estab.nome} className="h-20 w-auto shrink-0 drop-shadow-[0_4px_18px_rgba(0,0,0,0.35)] lg:h-28" />
          <h1 className={`${TITULO} text-[2.4rem] leading-[1.02] text-[#F2EAD7] lg:text-6xl`}>
            Seu café
            <br />
            vira <span className="italic text-[#E3D6BC]">ponto.</span>
          </h1>
        </div>
      </section>

      {/* ---------- Cartão + cadastro + como funciona ---------- */}
      <main className="mx-auto grid max-w-6xl gap-8 px-5 pt-0 pb-14 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-x-16 lg:gap-y-4 lg:pt-10 lg:pb-20">
        <div className="-mt-6 lg:col-start-2 lg:row-start-1 lg:mt-0">
          <CartaoDemoDom />
        </div>

        <section
          id="cadastro"
          aria-label="Criar meu cartão"
          className={`relative scroll-mt-6 rounded-3xl border border-[#E3D6BC] bg-[#FBF7EE] p-6 ${SOMBRA_DOM} sm:p-8 lg:col-start-1 lg:row-span-2 lg:row-start-1`}
        >
          <span className="absolute -top-5 -right-3 flex size-12 items-center justify-center rounded-full bg-[#A0694A] text-[#F2EAD7] shadow-lg">
            <Coffee className="size-5" aria-hidden />
          </span>
          <h2 className={`${TITULO} mb-1 text-3xl`}>Crie seu cartão</h2>
          <p className="mb-3 text-[#6B5443]">
            Grátis, sem aplicativo. <span className="font-semibold text-[#7E4F35]">Leva 30 segundos.</span>
          </p>
          <div className="mb-6">{jaTenho}</div>
          {formulario}
        </section>

        <section aria-labelledby="titulo-como" className="flex flex-col gap-5 lg:col-start-2 lg:row-start-2">
          <h2 id="titulo-como" className={`${TITULO} text-3xl`}>
            Como funciona
          </h2>
          <p className="max-w-md text-[#6B5443]">
            Cada compra na Dom soma pontos no seu cartão. Junte e troque por cappuccino, combos e até a ecobag da casa. Tudo pelo celular.
          </p>
          <ol className="grid gap-3 sm:grid-cols-3">
            {[
              { Icone: UserPlus, t: "Cadastre-se", d: "Nome e celular, no formulário." },
              { Icone: QrCode, t: "Mostre no caixa", d: "Seu código a cada compra." },
              { Icone: Coffee, t: "Troque", d: "Pontos viram prêmios." },
            ].map(({ Icone, t, d }, i) => (
              <li key={t} className={`flex gap-3 rounded-2xl border border-[#E3D6BC] bg-[#FBF7EE] p-4 ${SOMBRA_DOM} sm:flex-col`}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#5C5D33] font-semibold text-[#F2EAD7]">{i + 1}</span>
                <div>
                  <p className="flex items-center gap-2 font-semibold">
                    <Icone aria-hidden className="size-4 text-[#7E4F35]" /> {t}
                  </p>
                  <p className="text-sm text-[#6B5443]">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <FaixaPadrao />

      {/* ---------- A casa: café e arte (fotos enviadas pela Dom) ---------- */}
      <section aria-label="A Dom" className="relative mx-auto flex max-w-4xl justify-center gap-4 px-5 py-14 sm:gap-8">
        {[
          { src: `${FOTO_DOM}/gelado-800.webp`, alt: "Café gelado em camadas com sanduíche ao fundo", giro: "-rotate-2" },
          { src: `${FOTO_DOM}/arte-800.webp`, alt: "Café com leite sobre a mesa enquanto alguém pinta um quadro do mar", giro: "rotate-2" },
        ].map((f) => (
          <figure key={f.src} className={`w-1/2 max-w-64 rounded-2xl border border-[#E3D6BC] bg-[#FBF7EE] p-2 ${SOMBRA_DOM} ${f.giro}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.src} alt={f.alt} loading="lazy" className="aspect-[4/5] w-full rounded-xl object-cover" />
          </figure>
        ))}
      </section>

      <footer className="relative flex flex-col items-center gap-3 overflow-hidden bg-[#A4A579] px-5 pt-10 pb-10 text-center">
        <Padrao className="absolute inset-0 mix-blend-multiply" opacidade={0.14} />
        <a
          href="https://www.instagram.com/dompraiadorosa/"
          target="_blank"
          rel="noopener noreferrer"
          className="relative rounded-full bg-[#F2EAD7] px-4 py-2 text-sm font-semibold text-[#3B2A1E] underline-offset-4 hover:underline"
        >
          @dompraiadorosa
        </a>
        <p className="relative text-sm text-[#3B2A1E]">Casa da arte e café · Praia do Rosa</p>
        <p className="relative text-xs font-semibold uppercase tracking-[0.25em] text-[#3B2A1E]">por Bicuíra Digital</p>
      </footer>
    </div>
  );
}
