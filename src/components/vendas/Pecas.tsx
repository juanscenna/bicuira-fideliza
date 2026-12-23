import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Plus, X } from "lucide-react";
import { SITE_URL } from "@/lib/env";
import { DIGITAL, enderecoDo, INSTAGRAM, linkWhatsApp, MES_GRATIS, PAPEL, SEGMENTOS, type Pergunta, type Segmento } from "./conteudo";

// Peças das páginas de vendas (/ e /cartao-fidelidade/<tipo>).

export const LARGURA = "mx-auto w-full max-w-6xl px-5 sm:px-8";
export const TITULO = "font-titulo text-[1.9rem] leading-[1.1] text-balance sm:text-[2.6rem]";
const LINK = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

export function BotaoWhatsApp({
  segmento,
  tom = "escuro",
  children,
}: {
  segmento?: Segmento;
  tom?: "escuro" | "lima";
  children: ReactNode;
}) {
  const cor = tom === "lima" ? "bg-lima text-carvao hover:bg-areia" : "bg-restinga text-areia hover:bg-carvao";
  return (
    <a
      href={linkWhatsApp(segmento)}
      target="_blank"
      rel="noopener"
      className={`inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-7 text-center text-lg font-semibold transition-colors sm:w-auto ${cor}`}
    >
      {children}
    </a>
  );
}

export function Cabecalho({ segmento }: { segmento?: Segmento }) {
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only z-20 rounded-xl bg-restinga px-5 py-3 font-semibold text-areia focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-10 bg-areia">
        <div className={`${LARGURA} flex min-h-16 items-center gap-2 sm:gap-5`}>
          <Link href="/" className="mr-auto inline-flex min-h-11 min-w-0 items-center">
            <Image
              src="/bicuira/logo-digital.png"
              alt="Bicuíra Digital: página inicial do Fideliza"
              width={1914}
              height={462}
              sizes="200px"
              className="h-auto w-[9.25rem] sm:w-48"
              priority
            />
          </Link>
          <nav aria-label="Principal" className="hidden gap-6 text-sm font-semibold text-restinga lg:flex">
            <Link href="/#como-funciona" className={LINK}>
              Como funciona
            </Link>
            <Link href="/funcionalidades" className={LINK}>
              Funcionalidades
            </Link>
            <Link href="/#para-quem" className={LINK}>
              Para quem
            </Link>
            <a href="#perguntas" className={LINK}>
              Perguntas
            </a>
          </nav>
          <Link href="/entrar" className={`${LINK} px-1.5 text-sm font-semibold text-restinga`}>
            Entrar
          </Link>
          <a
            href={linkWhatsApp(segmento)}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center rounded-xl bg-restinga px-4 text-sm font-semibold text-areia transition-colors hover:bg-carvao"
          >
            WhatsApp
          </a>
        </div>
      </header>
    </>
  );
}

export function Garantias() {
  return (
    <ul className="mt-6 space-y-2.5 font-semibold">
      {["Primeiro mês grátis", "Sem aplicativo para o cliente baixar", "Vagas limitadas por região"].map((t) => (
        <li key={t} className="flex items-center gap-2.5">
          <Check aria-hidden className="size-5 shrink-0" strokeWidth={3} />
          {t}
        </li>
      ))}
    </ul>
  );
}

export function Comparacao() {
  return (
    <section className="bg-restinga text-areia">
      <div className={`${LARGURA} py-16 sm:py-24`}>
        <h2 className={`${TITULO} max-w-3xl`}>O que muda quando o cartão sai do papel</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-[1fr_1.2fr] md:gap-8">
          <div className="rounded-3xl border-2 border-dashed border-areia/40 p-6 sm:p-8">
            <h3 className="text-xl font-semibold">Cartão de papel</h3>
            <ul className="mt-4">
              {PAPEL.map((t) => (
                <li key={t} className="flex gap-3 border-t border-areia/25 py-3.5">
                  <X aria-hidden className="mt-0.5 size-5 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-lima p-6 text-carvao sm:p-8">
            <h3 className="font-titulo text-xl text-restinga">Bicuíra Fideliza</h3>
            <ul className="mt-4 font-semibold">
              {DIGITAL.map((t) => (
                <li key={t} className="flex gap-3 border-t border-restinga/30 py-3.5">
                  <Check aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={3} />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function MesGratis({ segmento }: { segmento?: Segmento }) {
  return (
    <section className={`${LARGURA} grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.2fr_1fr] lg:gap-16`}>
      <div>
        <h2 className={`${TITULO} text-restinga`}>A gente monta. Você testa um mês sem pagar.</h2>
        <p className="mt-5 mb-7 max-w-xl text-lg leading-relaxed">
          Você manda a logo, as cores e os prêmios. A Bicuíra prepara o cartão, o QR Code para imprimir e o acesso ao
          painel, e mostra para a sua equipe como usar.
        </p>
        <BotaoWhatsApp segmento={segmento}>Começar meu mês grátis</BotaoWhatsApp>
      </div>
      <dl className="self-center rounded-3xl bg-restinga/10 px-6 sm:px-8">
        {MES_GRATIS.map((m) => (
          <div key={m.quando} className="border-b border-restinga/25 py-5 last:border-0">
            <dt className="font-titulo text-xl text-restinga">{m.quando}</dt>
            <dd className="mt-1 leading-relaxed">{m.texto}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Perguntas({ titulo, perguntas }: { titulo: string; perguntas: Pergunta[] }) {
  return (
    <section
      id="perguntas"
      className={`${LARGURA} grid scroll-mt-16 gap-8 pb-16 sm:pb-24 lg:grid-cols-[1fr_1.6fr] lg:gap-16`}
    >
      <h2 className={`${TITULO} text-restinga`}>{titulo}</h2>
      <div className="border-t-2 border-restinga">
        {perguntas.map((p, i) => (
          <details key={p.pergunta} open={i === 0} className="group border-b border-restinga/30">
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
              <h3 className="flex-1 text-lg font-semibold text-restinga">{p.pergunta}</h3>
              <Plus
                aria-hidden
                className="size-6 shrink-0 text-restinga transition-transform duration-200 group-open:rotate-45"
              />
            </summary>
            <p className="max-w-2xl pb-5 leading-relaxed">{p.resposta}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function ChamadaFinal({ segmento }: { segmento?: Segmento }) {
  return (
    <section className="bg-lima text-restinga">
      <div className={`${LARGURA} grid gap-8 py-16 sm:py-24 md:grid-cols-[1fr_auto] md:items-end`}>
        <h2 className={`${TITULO} max-w-2xl`}>Me conta da sua casa e eu te mostro o cartão dela</h2>
        <BotaoWhatsApp segmento={segmento}>
          Chamar no WhatsApp
          <ArrowRight aria-hidden className="size-5" />
        </BotaoWhatsApp>
      </div>
    </section>
  );
}

export function Rodape() {
  return (
    <footer className="bg-carvao pt-12 pb-10 text-areia">
      <div className={LARGURA}>
        <div className="grid gap-8 sm:grid-cols-[1.2fr_1.4fr_1fr]">
          <div>
            <Image src="/bicuira/simbolo-areia.png" alt="" width={411} height={215} className="h-9 w-auto" />
            <p className="mt-3 font-display text-xl">Bicuíra Fideliza</p>
            <p className="mt-1 text-sm leading-relaxed">
              Um produto da Bicuíra Digital.
              <br />
              Garopaba, Praia do Rosa e região, SC.
            </p>
          </div>
          <nav aria-label="Cartão fidelidade por tipo de negócio">
            <p className="font-semibold">Cartão fidelidade para</p>
            <ul className="mt-1 grid grid-cols-2 gap-x-4 text-sm">
              {SEGMENTOS.map((s) => (
                <li key={s.id}>
                  <Link href={enderecoDo(s)} className={LINK}>
                    {s.rotulo}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="font-semibold">Fideliza</p>
            <ul className="mt-1 text-sm">
              <li>
                <a href={linkWhatsApp()} target="_blank" rel="noopener" className={LINK}>
                  WhatsApp
                </a>
              </li>
              <li>
                <a href={INSTAGRAM.url} target="_blank" rel="noopener" className={LINK}>
                  Instagram {INSTAGRAM.nome}
                </a>
              </li>
              <li>
                <Link href="/funcionalidades" className={LINK}>
                  Funcionalidades
                </Link>
              </li>
              <li>
                <Link href="/entrar" className={LINK}>
                  Já sou cliente
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** Dados estruturados (schema.org) para o Google entender a página. Só fatos: sem preço, nota ou avaliação. */
export function DadosEstruturados({ itens }: { itens: object[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": itens }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export const ORGANIZACAO = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organizacao`,
  name: "Bicuíra Digital",
  url: SITE_URL,
  logo: `${SITE_URL}/bicuira/icon-512.png`,
  sameAs: [INSTAGRAM.url],
};

export const perguntasEstruturadas = (perguntas: Pergunta[]) => ({
  "@type": "FAQPage",
  mainEntity: perguntas.map((p) => ({
    "@type": "Question",
    name: p.pergunta,
    acceptedAnswer: { "@type": "Answer", text: p.resposta },
  })),
});
