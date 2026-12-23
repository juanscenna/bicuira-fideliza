import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DEFINICAO, linkWhatsApp, PASSOS, PERGUNTAS, SEGMENTOS } from "@/components/vendas/conteudo";
import { ICONES } from "@/components/vendas/icones";
import {
  AvisoWhatsApp,
  BotaoWhatsApp,
  Cabecalho,
  ChamadaFinal,
  Comparacao,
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

const CLARO = "bg-restinga/10 text-restinga";
const LIMA = "bg-lima text-restinga";
const ESCURO = "bg-carvao text-areia";
/** cor de cada quadro, na ordem de SEGMENTOS */
const CORES = [LIMA, ESCURO, CLARO, CLARO, LIMA, ESCURO];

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
          perguntasEstruturadas(PERGUNTAS),
        ]}
      />
      <Cabecalho atual="/" />
      <main id="conteudo">
        <section className="bg-lima text-carvao">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-8 sm:px-8 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-16">
            <div>
              <TituloDigitado />
            <p className="mt-5 mb-7 max-w-lg text-lg leading-relaxed">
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
          <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <h2 className={`${TITULO} text-restinga`}>O que é o Bicuíra Fideliza</h2>
            <p className="text-lg leading-relaxed">{DEFINICAO}</p>
          </div>
          <Passos itens={PASSOS} />
          <Link
            href="/como-funciona"
            className="mt-6 inline-block min-h-11 py-2 font-semibold text-restinga underline underline-offset-4"
          >
            Ver como funciona para você e para o cliente{" "}
            <ArrowRight aria-hidden className="inline size-5" />
          </Link>
        </section>

        <section id="para-quem" className={`${LARGURA} scroll-mt-16 pb-16 sm:pb-24`}>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li className="flex flex-col justify-between gap-4 rounded-3xl bg-restinga p-6 text-areia sm:col-span-2 sm:gap-10 sm:p-8 lg:col-span-1 lg:row-span-2">
              <h2 className="font-titulo text-3xl leading-[1.1] text-balance">
                Um programa de fidelidade para cada tipo de casa
              </h2>
              <div>
                <p className="mb-5 leading-relaxed">
                  Pontos ou selos, você escolhe. Os prêmios destes quadros são exemplos: os seus saem do seu cardápio ou da sua tabela.
                </p>
                <a
                  href={linkWhatsApp("Olá! Quero ajuda para montar os prêmios do cartão fidelidade do meu negócio.")}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-12 items-center rounded-xl bg-lima px-4 py-2 text-center leading-tight font-semibold text-carvao transition-colors hover:bg-areia"
                >
                  Montar meus prêmios
                </a>
              </div>
            </li>
            {SEGMENTOS.map((s, i) => {
              const Icone = ICONES[s.id];
              return (
                <li key={s.id} className={`flex flex-col rounded-3xl p-5 sm:p-6 ${CORES[i]}`}>
                  <div className="flex items-center gap-4 sm:flex-col sm:items-start sm:gap-8">
                    <Icone aria-hidden className="size-9 shrink-0 sm:size-10" strokeWidth={1.75} />
                    <h3 className="leading-tight">
                      <span className="block text-sm">Cartão fidelidade para</span>
                      <span className="block font-titulo text-xl">{s.rotulo}</span>
                    </h3>
                  </div>
                  <p className="mt-3 mb-4 leading-relaxed">{s.resumo}</p>
                  <dl className="mt-auto space-y-1 border-t border-current/30 pt-3 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt>{s.pontos.premios[1].pontos} pontos</dt>
                      <dd className="text-right font-semibold">{s.pontos.premios[1].nome}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>{s.selos.total} selos</dt>
                      <dd className="text-right font-semibold">{s.selos.premio}</dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>
        </section>

        <Comparacao />

        <section className={`${LARGURA} pt-16 sm:pt-24`}>
          <h2 className={`${TITULO} max-w-2xl text-restinga`}>Você cuida da casa. O painel lembra dos clientes.</h2>
          <Recursos />
          <Link
            href="/funcionalidades"
            className="mt-8 inline-block min-h-11 py-2 font-semibold text-restinga underline underline-offset-4"
          >
            Ver todas as funcionalidades do cartão fidelidade{" "}
            <ArrowRight aria-hidden className="inline size-5" />
          </Link>
        </section>

        <MesGratis />
        <Perguntas titulo="Perguntas sobre o cartão fidelidade digital" perguntas={PERGUNTAS} />
        <ChamadaFinal />
      </main>
      <Rodape />
    </>
  );
}
