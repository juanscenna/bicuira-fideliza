import Link from "next/link";
import { ArrowRight, BedDouble, Beer, Coffee, Scissors, Sparkles, Utensils } from "lucide-react";
import { DEFINICAO, enderecoDo, PASSOS, PERGUNTAS, SEGMENTOS } from "@/components/vendas/conteudo";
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
import { Simulador } from "@/components/vendas/Simulador";
import { SITE_URL } from "@/lib/env";

const DESCRICAO =
  "Cartão fidelidade digital com pontos ou selos no celular do cliente, sem aplicativo e com a cara da sua casa. Primeiro mês grátis. Veja como funciona.";

export const metadata = metadadosDeVenda("Cartão fidelidade digital sem aplicativo | Bicuíra Fideliza", DESCRICAO, "/");

const CLARO = "bg-restinga/10 text-restinga hover:bg-restinga/15";
const LIMA = "bg-lima text-restinga hover:bg-lima/80";
const ESCURO = "bg-carvao text-areia hover:bg-restinga";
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
          <div className={`${LARGURA} grid gap-10 py-10 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-16`}>
            <div>
              <h1 className="font-titulo text-[clamp(2.2rem,9.2vw,4rem)] leading-[1.03] text-balance text-restinga">
                Cartão fidelidade digital que não fica esquecido em casa
              </h1>
              <p className="mt-5 mb-7 max-w-lg text-lg leading-relaxed">
                Ele mora no celular do seu cliente. A cada visita, junta pontos ou selos, e você descobre quem volta.
              </p>
              <BotaoWhatsApp>Quero ver na minha casa</BotaoWhatsApp>
              <Garantias />
            </div>
            <Simulador segmento="restaurante" comEscolha />
          </div>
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
                Os prêmios e a conta mudam com o seu negócio. Escolha o seu e veja o cartão funcionando.
              </p>
            </li>
            {SEGMENTOS.map((s, i) => {
              const { icone: Icone, cor } = QUADROS[i];
              return (
                <li key={s.id}>
                  <Link href={enderecoDo(s)} className={`group flex h-full flex-col rounded-3xl p-6 transition-colors ${cor}`}>
                    <span className="flex items-start justify-between">
                      <Icone aria-hidden className="size-10" strokeWidth={1.75} />
                      <ArrowRight
                        aria-hidden
                        className="size-6 transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </span>
                    <span className="mt-5 font-titulo text-xl leading-tight sm:mt-8 underline-offset-4 group-hover:underline">
                      {s.rotulo}
                    </span>
                    <span className="mt-2 leading-relaxed">{s.resumo}</span>
                  </Link>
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
