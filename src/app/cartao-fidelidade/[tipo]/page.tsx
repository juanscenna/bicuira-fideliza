import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { enderecoDo, PASSOS, PERGUNTAS, SEGMENTOS } from "@/components/vendas/conteudo";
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

// Uma página por tipo de negócio, para a busca ("cartão fidelidade para barbearia") e para o link dos vídeos.
export const dynamicParams = false;
export const generateStaticParams = () => SEGMENTOS.map((s) => ({ tipo: s.id }));

export async function generateMetadata({ params }: PageProps<"/cartao-fidelidade/[tipo]">): Promise<Metadata> {
  const { tipo } = await params;
  const s = SEGMENTOS.find((x) => x.id === tipo);
  return s ? metadadosDeVenda(s.seo.titulo, s.seo.descricao, enderecoDo(s)) : {};
}

export default async function PaginaDoSegmento({ params }: PageProps<"/cartao-fidelidade/[tipo]">) {
  const { tipo } = await params;
  const s = SEGMENTOS.find((x) => x.id === tipo);
  if (!s) notFound();

  // dúvidas do segmento primeiro; das gerais, só as que decidem a conversa
  const perguntas = [...s.perguntas, ...PERGUNTAS.filter((p) => /aplicativo\?|Quanto custa|vagas/.test(p.pergunta))];

  return (
    <>
      <DadosEstruturados
        itens={[
          ORGANIZACAO,
          {
            "@type": "Service",
            name: s.h1,
            serviceType: "Cartão fidelidade digital",
            description: s.seo.descricao,
            url: SITE_URL + enderecoDo(s),
            provider: { "@id": ORGANIZACAO["@id"] },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Início", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: s.rotulo, item: SITE_URL + enderecoDo(s) },
            ],
          },
          perguntasEstruturadas(perguntas),
        ]}
      />
      <Cabecalho segmento={s} />
      <main id="conteudo">
        <section className="bg-lima text-carvao">
          <div className={`${LARGURA} pt-4`}>
            <nav aria-label="Você está em" className="text-sm font-semibold text-restinga">
              <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
                Início
              </Link>
              <span aria-hidden> / </span>
              <span aria-current="page">{s.rotulo}</span>
            </nav>
          </div>
          <div className={`${LARGURA} grid gap-10 pt-4 pb-10 sm:pb-16 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-16`}>
            <div>
              <h1 className="font-titulo text-[clamp(2.2rem,9.2vw,3.9rem)] leading-[1.03] text-balance text-restinga">
                {s.h1}
              </h1>
              <p className="mt-5 mb-7 max-w-lg text-lg leading-relaxed">{s.abertura}</p>
              <BotaoWhatsApp segmento={s}>Quero ver como fica</BotaoWhatsApp>
              <Garantias />
            </div>
            <Simulador segmento={s.id} />
          </div>
        </section>

        <section className={`${LARGURA} py-16 sm:py-24`}>
          <h2 className={`${TITULO} max-w-3xl text-restinga`}>{s.usosTitulo}</h2>
          <ul className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
            {s.usos.map((u) => (
              <li key={u.titulo} className="border-t-4 border-restinga pt-4">
                <h3 className="font-titulo text-2xl leading-tight text-restinga">{u.titulo}</h3>
                <p className="mt-2 leading-relaxed">{u.texto}</p>
              </li>
            ))}
          </ul>
          <h2 className={`${TITULO} mt-16 text-restinga sm:mt-24`}>Uma regra para começar</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed">
            Você escolhe um dos dois. Antes de imprimir o QR Code, fazemos a conta com os seus custos.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl bg-restinga p-6 text-areia sm:p-8">
              <h3 className="font-titulo text-2xl text-lima">Com pontos</h3>
              <p className="mt-3 text-lg leading-relaxed">{s.regras.pontos}</p>
            </div>
            <div className="rounded-3xl border-2 border-restinga p-6 sm:p-8">
              <h3 className="font-titulo text-2xl text-restinga">Com selos</h3>
              <p className="mt-3 text-lg leading-relaxed">{s.regras.selos}</p>
            </div>
          </div>
        </section>

        <Comparacao />

        <section className={`${LARGURA} pt-16 sm:pt-24`}>
          <h2 className={`${TITULO} text-restinga`}>Como funciona no dia a dia</h2>
          <ol className="mt-8 grid gap-x-12 md:grid-cols-2">
            {PASSOS.map((p, i) => (
              <li key={p.titulo} className="flex gap-5 border-t border-restinga/30 py-5">
                <span className="font-titulo text-4xl leading-none text-sol">{i + 1}</span>
                <div>
                  <h3 className="text-xl font-semibold text-restinga">{p.titulo}</h3>
                  <p className="mt-1 leading-relaxed">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <MesGratis segmento={s} />
        <Perguntas titulo={`Perguntas de quem tem ${s.rotulo.toLowerCase()}`} perguntas={perguntas} />
        <ChamadaFinal segmento={s} />
      </main>
      <Rodape />
    </>
  );
}
