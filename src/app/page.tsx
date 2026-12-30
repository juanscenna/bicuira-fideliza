import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CANCELAR, perguntasAbertas } from "@/components/vendas/aberto";
import { DEFINICAO, PASSOS, PERGUNTAS_INICIO } from "@/components/vendas/conteudo";
import {
  AvisoComecar,
  BotaoComecar,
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
import { Planos } from "@/components/vendas/Planos";
import { Recursos } from "@/components/vendas/Recursos";
import { metadadosDeVenda } from "@/components/vendas/seo";
import { Simulador } from "@/components/vendas/Simulador";
import { TituloDigitado } from "@/components/vendas/TituloDigitado";
import { cadastroAberto } from "@/lib/email";
import { PLANOS, PRECO_CENTAVOS } from "@/lib/dominio/planos";
import { NOME_PLANO } from "@/temas/editavel/visual";
import { SITE_URL } from "@/lib/env";

const DESCRICAO =
  "Cartão fidelidade digital para restaurante, bar, cafeteria, pousada, barbearia e salão. Pontos ou selos no celular, sem aplicativo. Primeiro mês grátis.";

export const metadata = metadadosDeVenda("Cartão fidelidade digital sem aplicativo | Bicuíra Fideliza", DESCRICAO, "/");

// Página de vendas: quem chega dos vídeos e do Google cai aqui. Textos em components/vendas/conteudo.ts.
export default function Inicio() {
  const aberto = cadastroAberto();
  const perguntas = aberto ? [...perguntasAbertas(PERGUNTAS_INICIO), CANCELAR] : PERGUNTAS_INICIO;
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
            ...(aberto ? { offers: PLANOS.map((p) => ({ "@type": "Offer", name: NOME_PLANO[p], price: p === "gratis" ? "0" : (PRECO_CENTAVOS[p] / 100).toFixed(2), priceCurrency: "BRL", url: `${SITE_URL}/#planos` })) } : {}),
          },
          perguntasEstruturadas(perguntas),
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
            <BotaoComecar>Quero ver no meu negócio</BotaoComecar>
            <AvisoComecar />
            <Garantias />
            </div>
            <Simulador aberto={aberto} />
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
            <h2 className={`${TITULO} max-w-2xl text-restinga`}>Veja quantos clientes voltam e chame de volta quem sumiu</h2>
            <Recursos aberto={aberto} />
          </div>
        </section>

        {aberto ? <Planos /> : null}
        <Perguntas titulo="Perguntas sobre o cartão fidelidade digital" perguntas={perguntas} />
        {aberto ? null : <MesGratis />}
      </main>
      <Rodape />
    </>
  );
}
