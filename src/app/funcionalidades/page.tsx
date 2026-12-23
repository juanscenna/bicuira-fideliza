import { Check } from "lucide-react";
import { FUNCIONALIDADES, PERGUNTAS_FUNCIONALIDADES } from "@/components/vendas/conteudo";
import {
  BotaoWhatsApp,
  Cabecalho,
  ChamadaFinal,
  DadosEstruturados,
  LARGURA,
  MesGratis,
  ORGANIZACAO,
  Perguntas,
  perguntasEstruturadas,
  Rodape,
} from "@/components/vendas/Pecas";
import { metadadosDeVenda } from "@/components/vendas/seo";
import { SITE_URL } from "@/lib/env";

export const metadata = metadadosDeVenda(
  "Funcionalidades do programa de fidelidade | Bicuíra Fideliza",
  "Cadastro por QR Code, cartão de selos, programa de pontos, avisos no celular e métricas de retorno. Veja o que o Bicuíra Fideliza faz em cada etapa.",
  "/funcionalidades",
);

export default function Funcionalidades() {
  return (
    <>
      <DadosEstruturados
        itens={[
          ORGANIZACAO,
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Início", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: "Funcionalidades", item: `${SITE_URL}/funcionalidades` },
            ],
          },
          perguntasEstruturadas(PERGUNTAS_FUNCIONALIDADES),
        ]}
      />
      <Cabecalho />
      <main id="conteudo">
        <section className="bg-lima text-carvao">
          <div className={`${LARGURA} grid gap-10 py-10 sm:py-16 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-16`}>
            <div>
              <h1 className="font-display text-[clamp(2.4rem,9.5vw,4.25rem)] leading-[0.98] tracking-tight text-balance text-restinga">
                Tudo o que o seu programa de fidelidade faz
              </h1>
              <p className="mt-5 mb-7 max-w-lg text-lg leading-relaxed">
                Do QR Code na mesa ao número de clientes que voltaram no mês. Selos ou pontos, sem aplicativo.
              </p>
              <BotaoWhatsApp>Quero ver funcionando</BotaoWhatsApp>
            </div>
            <nav aria-label="Funcionalidades nesta página">
              <ol className="border-t-2 border-restinga">
                {FUNCIONALIDADES.map((f, i) => (
                  <li key={f.id} className="border-b border-restinga/40">
                    <a
                      href={`#${f.id}`}
                      className="flex min-h-12 items-center gap-4 font-semibold text-restinga underline-offset-4 hover:underline"
                    >
                      <span className="w-6 font-display text-2xl leading-none">{i + 1}</span>
                      {f.titulo}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </section>

        <div className={`${LARGURA} pt-8 sm:pt-12`}>
          {FUNCIONALIDADES.map((f, i) => (
            <section
              key={f.id}
              id={f.id}
              className="grid scroll-mt-16 gap-5 border-b border-restinga/30 py-10 sm:py-14 lg:grid-cols-[4rem_1.1fr_1fr] lg:gap-10"
            >
              <span aria-hidden className="font-display text-6xl leading-none text-sol">
                {i + 1}
              </span>
              <div>
                <h2 className="font-display text-3xl leading-tight text-restinga sm:text-4xl">{f.titulo}</h2>
                <p className="mt-3 max-w-prose text-lg leading-relaxed">{f.texto}</p>
              </div>
              <ul className="space-y-3 font-semibold lg:pt-2">
                {f.itens.map((t) => (
                  <li key={t} className="flex gap-3">
                    <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-restinga" strokeWidth={3} />
                    {t}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <MesGratis />
        <Perguntas titulo="Perguntas sobre o funcionamento" perguntas={PERGUNTAS_FUNCIONALIDADES} />
        <ChamadaFinal />
      </main>
      <Rodape />
    </>
  );
}
