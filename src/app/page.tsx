import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DEFINICAO, PASSOS, PERGUNTAS_INICIO } from "@/components/vendas/conteudo";
import {
  AvisoWhatsApp,
  BotaoWhatsApp,
  Cabecalho,
  DadosEstruturados,
  Garantias,
  LARGURA,
  MesGratis,
  ORGANIZACAO,
  Passos,
  Perguntas,
  perguntasEstruturadas,
  Rodape,
  TITULO,
} from "@/components/vendas/Pecas";
import { Recursos } from "@/components/vendas/Recursos";
import { metadadosDeVenda } from "@/components/vendas/seo";
import { Simulador } from "@/components/vendas/Simulador";
import { TituloDigitado } from "@/components/vendas/TituloDigitado";
import { SITE_URL } from "@/lib/env";

const DESCRICAO =
  "Cartão fidelidade digital para restaurante, bar, cafeteria, pousada, barbearia e salão. Pontos ou selos no celular, sem aplicativo. Primeiro mês grátis.";

export const metadata = metadadosDeVenda("Cartão fidelidade digital sem aplicativo | Bicuíra Fideliza", DESCRICAO, "/");

// Página de vendas: quem chega dos vídeos e do Google cai aqui. Textos em components/vendas/conteudo.ts.
export default function Inicio() {
  return (
    <>
      <DadosEstruturados
        itens={[
          ORGANIZACAO,
          { "@type": "WebSite", name: "Bicuíra Fideliza", url: SITE_URL, inLanguage: "pt-BR" },
          {
            "@type": "Service",
            name: "Bicuíra Fideliza",
            serviceType: "Cartão fidelidade digital",
            description: DEFINICAO,
            url: SITE_URL,
            provider: { "@id": ORGANIZACAO["@id"] },
          },
          perguntasEstruturadas(PERGUNTAS_INICIO),
        ]}
      />
      <Cabecalho atual="/" />
      <main id="conteudo">
        <section className="bg-lima text-carvao">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-8 sm:px-8 sm:py-16 lg:py-6 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-16">
            <div>
              <TituloDigitado />
            <p className="mt-5 mb-7 max-w-lg text-lg leading-relaxed lg:mt-4 lg:mb-6 lg:text-base lg:leading-relaxed">
              Ele mora no celular do seu cliente e não fica esquecido em casa. A cada visita, junta pontos ou selos, e
              você descobre quem volta.
            </p>
            <BotaoWhatsApp>Quero ver no meu negócio</BotaoWhatsApp>
            <AvisoWhatsApp />
            <Garantias />
            </div>
            <Simulador />
          </div>
        </section>

        <section id="como-funciona" className={`${LARGURA} scroll-mt-16 py-16 sm:py-24`}>
          <h2 className={`${TITULO} text-restinga`}>Do QR Code ao prêmio</h2>
          <Passos itens={PASSOS} />
          <Link
            href="/como-funciona"
            className="mt-6 inline-block min-h-11 py-2 font-semibold text-restinga underline underline-offset-4"
          >
            Ver como funciona para você e para o cliente{" "}
            <ArrowRight aria-hidden className="inline size-5" />
          </Link>
        </section>

        <section className="bg-restinga/10">
          <div className={`${LARGURA} py-16 sm:py-24 lg:py-20`}>
            <h2 className={`${TITULO} max-w-md text-restinga lg:max-w-none`}>Você cuida da casa. O painel lembra dos clientes.</h2>
            <Recursos />
          </div>
        </section>

        <Perguntas titulo="Perguntas sobre o cartão fidelidade digital" perguntas={PERGUNTAS_INICIO} />
        <MesGratis />
      </main>
      <Rodape />
    </>
  );
}
