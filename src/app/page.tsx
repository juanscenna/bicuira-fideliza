import Link from "next/link";
import { ArrowRight, BedDouble, Beer, Coffee, Scissors, Sparkles, Utensils } from "lucide-react";
import { Abertura } from "@/components/vendas/Abertura";
import { DEFINICAO, PASSOS, PERGUNTAS, SEGMENTOS } from "@/components/vendas/conteudo";
import {
  BotaoWhatsApp,
  Cabecalho,
  ChamadaFinal,
  Comparacao,
  DadosEstruturados,
  Garantias,
  LARGURA,
  MesGratis,
  ORGANIZACAO,
  Perguntas,
  perguntasEstruturadas,
  Rodape,
  TITULO,
} from "@/components/vendas/Pecas";
import { Recursos } from "@/components/vendas/Recursos";
import { metadadosDeVenda } from "@/components/vendas/seo";
import { SITE_URL } from "@/lib/env";

const DESCRICAO =
  "Cartão fidelidade digital para restaurante, bar, cafeteria, pousada, barbearia e salão. Pontos ou selos no celular, sem aplicativo. Primeiro mês grátis.";

export const metadata = metadadosDeVenda("Cartão fidelidade digital sem aplicativo | Bicuíra Fideliza", DESCRICAO, "/");

const CLARO = "bg-restinga/10 text-restinga";
const LIMA = "bg-lima text-restinga";
const ESCURO = "bg-carvao text-areia";
/** ícone e cor de cada quadro, na ordem de SEGMENTOS */
const QUADROS = [
  { icone: Utensils, cor: LIMA },
  { icone: Beer, cor: ESCURO },
  { icone: Coffee, cor: CLARO },
  { icone: BedDouble, cor: CLARO },
  { icone: Scissors, cor: LIMA },
  { icone: Sparkles, cor: ESCURO },
];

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
      <Cabecalho />
      <main id="conteudo">
        <section className="bg-lima text-carvao">
          <Abertura>
            <p className="mt-5 mb-7 max-w-lg text-lg leading-relaxed">
              Ele mora no celular do seu cliente e não fica esquecido em casa. A cada visita, junta pontos ou selos, e
              você descobre quem volta.
            </p>
            <BotaoWhatsApp>Quero ver na minha casa</BotaoWhatsApp>
            <Garantias />
          </Abertura>
        </section>

        <section id="como-funciona" className={`${LARGURA} scroll-mt-16 py-16 sm:py-24`}>
          <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <h2 className={`${TITULO} text-restinga`}>O que é o Bicuíra Fideliza</h2>
            <p className="text-lg leading-relaxed">{DEFINICAO}</p>
          </div>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PASSOS.map((p, i) => (
              <li key={p.titulo} className="border-t-4 border-restinga pt-4">
                <span className="font-titulo text-5xl leading-none text-sol">{i + 1}</span>
                <h3 className="mt-2 font-titulo text-xl text-restinga">{p.titulo}</h3>
                <p className="mt-1 leading-relaxed">{p.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="para-quem" className={`${LARGURA} scroll-mt-16 pb-16 sm:pb-24`}>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li className="flex flex-col justify-between gap-10 rounded-3xl bg-restinga p-6 text-areia sm:col-span-2 sm:p-8 lg:col-span-1 lg:row-span-2">
              <h2 className="font-titulo text-3xl leading-[1.1] text-balance">
                Um programa de fidelidade para cada tipo de casa
              </h2>
              <p className="leading-relaxed">
                Pontos ou selos, você escolhe. Os prêmios destes quadros são exemplos: os seus saem do seu cardápio ou da sua tabela.
              </p>
            </li>
            {SEGMENTOS.map((s, i) => {
              const { icone: Icone, cor } = QUADROS[i];
              return (
                <li key={s.id} className={`flex flex-col rounded-3xl p-6 ${cor}`}>
                  <Icone aria-hidden className="size-10" strokeWidth={1.75} />
                  <h3 className="mt-5 leading-tight sm:mt-8">
                    <span className="block text-sm">Cartão fidelidade para</span>
                    <span className="block font-titulo text-xl">{s.rotulo}</span>
                  </h3>
                  <p className="mt-2 mb-5 leading-relaxed">{s.resumo}</p>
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
            className="mt-8 inline-flex min-h-11 items-center gap-2 font-semibold text-restinga underline underline-offset-4"
          >
            Ver todas as funcionalidades do cartão fidelidade
            <ArrowRight aria-hidden className="size-5" />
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
