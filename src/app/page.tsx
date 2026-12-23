import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { BotaoWhatsApp, Escolha, SeletorDeTipo } from "@/components/vendas/Escolha";
import { INSTAGRAM, PAINEL, PASSOS, PERGUNTAS, tipoDoEndereco } from "@/components/vendas/conteudo";
import { SITE_URL } from "@/lib/env";

const TITULO = "Bicuíra Fideliza: cartão de fidelidade no celular do seu cliente";
const DESCRICAO =
  "Selos ou pontos, sem aplicativo e com a cara da sua casa. Para restaurante, bar, café, pousada, barbearia e salão. Primeiro mês grátis.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: TITULO },
  description: DESCRICAO,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITULO,
    description: DESCRICAO,
    url: "/",
    siteName: "Bicuíra Fideliza",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/bicuira/og-fideliza.png", width: 1200, height: 630, alt: "Exemplo de cartão Bicuíra Fideliza" }],
  },
  twitter: { card: "summary_large_image" },
};

const LARGURA = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const TITULO_SECAO = "font-display text-4xl leading-[1.05] text-balance sm:text-5xl";

// Página de vendas: quem chega dos vídeos cai aqui. Textos em components/vendas/conteudo.ts.
export default async function Inicio({ searchParams }: PageProps<"/">) {
  const { tipo } = await searchParams;

  return (
    <Escolha inicial={tipoDoEndereco(tipo).id}>
      <header className="sticky top-0 z-10 bg-areia">
        <div className={`${LARGURA} flex min-h-16 items-center gap-3`}>
          <Image src="/bicuira/simbolo.png" alt="" width={410} height={206} className="h-6 w-auto" priority />
          <p className="font-display text-lg leading-none text-restinga sm:text-xl">Bicuíra Fideliza</p>
          <Link
            href="/entrar"
            className="ml-auto inline-flex min-h-11 items-center px-2 text-sm font-semibold text-restinga underline-offset-4 hover:underline"
          >
            Entrar
          </Link>
          <BotaoWhatsApp className="min-h-11 bg-restinga px-4 text-sm text-areia hover:bg-carvao">WhatsApp</BotaoWhatsApp>
        </div>
      </header>

      <main>
        <section className="bg-lima text-carvao">
          <div className={`${LARGURA} grid gap-10 py-10 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16`}>
            <div>
              <h1 className="font-display text-[clamp(2.6rem,11vw,5.25rem)] leading-[0.95] tracking-tight text-balance text-restinga">
                O cartão fidelidade que não fica esquecido em casa
              </h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed">
                Fica no celular do seu cliente, sem aplicativo. Ele junta selos ou pontos, e você descobre quem volta.
              </p>
              <BotaoWhatsApp className="mt-7 min-h-14 w-full bg-restinga px-7 text-lg text-areia hover:bg-carvao sm:w-auto">
                Quero ver como fica na minha casa
              </BotaoWhatsApp>
              <p className="mt-4 font-semibold">Primeiro mês grátis. Vagas limitadas por região.</p>
            </div>
            <SeletorDeTipo />
          </div>
        </section>

        <section className={`${LARGURA} py-16 sm:py-24`}>
          <h2 className={`${TITULO_SECAO} max-w-2xl text-restinga`}>Do QR Code ao prêmio</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
            {PASSOS.map((p, i) => (
              <li key={p.titulo} className="border-t-4 border-restinga pt-4">
                <span className="font-display text-5xl leading-none text-sol">{i + 1}</span>
                <h3 className="mt-3 text-xl font-semibold text-restinga">{p.titulo}</h3>
                <p className="mt-2 leading-relaxed">{p.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-restinga text-areia">
          <div className={`${LARGURA} grid gap-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.15fr] lg:gap-16`}>
            <div>
              <h2 className={TITULO_SECAO}>Você sabe o nome de quem mais volta?</h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed">
                O cartão de papel não conta. No Fideliza, cada visita aparece no seu painel.
              </p>
            </div>
            <dl>
              {PAINEL.map((p) => (
                <div key={p.titulo} className="border-t border-areia/30 py-5 last:border-b">
                  <dt className="font-display text-2xl text-lima">{p.titulo}</dt>
                  <dd className="mt-1 leading-relaxed">{p.texto}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className={`${LARGURA} grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.15fr_1fr] lg:gap-16`}>
          <div>
            <h2 className={`${TITULO_SECAO} text-restinga`}>A gente monta. Você testa um mês sem pagar.</h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed">
              Você manda a logo, as cores e os prêmios. A Bicuíra prepara o cartão, o QR Code para imprimir e o acesso ao
              painel, e mostra para a sua equipe como usar.
            </p>
            <BotaoWhatsApp className="mt-7 min-h-14 w-full bg-lima px-7 text-lg text-carvao hover:brightness-95 sm:w-auto">
              Começar meu mês grátis
            </BotaoWhatsApp>
          </div>
          <p className="self-end border-l-4 border-sol pl-5 leading-relaxed">
            Depois do primeiro mês, o serviço é pago. Você recebe todos os valores no WhatsApp{" "}
            <strong>antes de começar</strong>, para decidir sem surpresa.
          </p>
        </section>

        <section className={`${LARGURA} pb-16 sm:pb-24`}>
          <h2 className={`${TITULO_SECAO} text-restinga`}>Perguntas de quem tem casa aberta</h2>
          <div className="mt-8 border-t-2 border-restinga">
            {PERGUNTAS.map((p) => (
              <details key={p.pergunta} className="group border-b border-restinga/30">
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 py-3 text-lg font-semibold text-restinga [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">{p.pergunta}</span>
                  <Plus aria-hidden className="size-6 shrink-0 transition-transform group-open:rotate-45" />
                </summary>
                <p className="max-w-2xl pb-5 leading-relaxed">{p.resposta}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-carvao text-areia">
          <div className={`${LARGURA} py-16 sm:py-24`}>
            <h2 className={`${TITULO_SECAO} max-w-3xl`}>Me conta da sua casa e eu te mostro o cartão dela</h2>
            <BotaoWhatsApp className="mt-8 min-h-14 w-full bg-lima px-7 text-lg text-carvao hover:brightness-95 sm:w-auto">
              Chamar no WhatsApp
            </BotaoWhatsApp>
          </div>
        </section>
      </main>

      <footer className="bg-carvao pb-10 text-sm text-areia">
        <div className={LARGURA}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-areia/30 pt-6">
            <Image src="/bicuira/simbolo-areia.png" alt="" width={410} height={206} className="h-6 w-auto" />
            <p className="mr-auto">Bicuíra Digital. Garopaba, Praia do Rosa e região, SC.</p>
            <a href={INSTAGRAM.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center underline underline-offset-4">
              {INSTAGRAM.nome}
            </a>
            <Link href="/entrar" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Já sou cliente: entrar no painel
            </Link>
          </div>
        </div>
      </footer>
    </Escolha>
  );
}
