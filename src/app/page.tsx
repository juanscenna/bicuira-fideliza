import Link from "next/link";
import { ArrowRight, MessageCircle, Palette, Undo2, Users } from "lucide-react";
import { DEFINICAO, enderecoDo, PASSOS, PERGUNTAS, RECURSOS, SEGMENTOS } from "@/components/vendas/conteudo";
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
import { metadadosDeVenda } from "@/components/vendas/seo";
import { Simulador } from "@/components/vendas/Simulador";
import { SITE_URL } from "@/lib/env";

const DESCRICAO =
  "Cartão fidelidade digital com selos ou pontos no celular do cliente, sem aplicativo e com a cara da sua casa. Primeiro mês grátis. Veja como funciona.";

export const metadata = metadadosDeVenda("Cartão fidelidade digital sem aplicativo | Bicuíra Fideliza", DESCRICAO, "/");

const ICONES = { cartao: Palette, clientes: Users, avisos: MessageCircle, desfazer: Undo2 };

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
              <h1 className="font-display text-[clamp(2.6rem,10.5vw,4.75rem)] leading-[0.97] tracking-tight text-balance text-restinga">
                Cartão fidelidade digital que não fica esquecido em casa
              </h1>
              <p className="mt-5 mb-7 max-w-lg text-lg leading-relaxed">
                Ele mora no celular do seu cliente. A cada visita, junta selos ou pontos, e você descobre quem volta.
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
                <span className="font-display text-5xl leading-none text-sol">{i + 1}</span>
                <h3 className="mt-2 font-display text-2xl text-restinga">{p.titulo}</h3>
                <p className="mt-1 leading-relaxed">{p.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="para-quem" className={`${LARGURA} scroll-mt-16 pb-16 sm:pb-24`}>
          <h2 className={`${TITULO} max-w-3xl text-restinga`}>Um programa de fidelidade para cada tipo de casa</h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed">
            Quem toma café todo dia e quem se hospeda uma vez por ano não juntam prêmio do mesmo jeito. A regra do cartão
            muda com o seu negócio.
          </p>
          <ul className="mt-10 grid border-t-2 border-restinga md:grid-cols-2 md:gap-x-12">
            {SEGMENTOS.map((s) => (
              <li key={s.id} className="border-b border-restinga/30">
                <Link href={enderecoDo(s)} className="group flex h-full items-start gap-4 py-6">
                  <span className="flex-1">
                    <span className="block font-display text-2xl text-restinga underline-offset-4 group-hover:underline">
                      {s.rotulo}
                    </span>
                    <span className="mt-1 block leading-relaxed">{s.resumo}</span>
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="mt-1.5 size-6 shrink-0 text-restinga transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <Comparacao />

        <section className={`${LARGURA} pt-16 sm:pt-24`}>
          <h2 className={`${TITULO} max-w-2xl text-restinga`}>Você cuida da casa. O painel lembra dos clientes.</h2>
          <ul className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {RECURSOS.map((r) => {
              const Icone = ICONES[r.icone];
              return (
                <li key={r.titulo}>
                  <Icone aria-hidden className="size-9 text-sol" strokeWidth={1.75} />
                  <h3 className="mt-3 text-xl font-semibold text-restinga">{r.titulo}</h3>
                  <p className="mt-1.5 leading-relaxed">{r.texto}</p>
                </li>
              );
            })}
          </ul>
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
