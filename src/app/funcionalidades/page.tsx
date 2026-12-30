import { Check } from "lucide-react";
import { FUNCIONALIDADES, PERGUNTAS_FUNCIONALIDADES } from "@/components/vendas/conteudo";
import {
  AvisoComecar,
  BotaoComecar,
  Cabecalho,
  DadosEstruturados,
  LARGURA,
  MesGratis,
  ORGANIZACAO,
  Perguntas,
  perguntasEstruturadas,
  Rodape,
  trilha,
} from "@/components/vendas/Pecas";
import { PLANO_DO_RECURSO } from "@/components/vendas/aberto";
import { cadastroAberto } from "@/lib/email";
import { metadadosDeVenda } from "@/components/vendas/seo";

export const metadata = metadadosDeVenda(
  "Funcionalidades do programa de fidelidade | Bicuíra Fideliza",
  "Cadastro por QR Code, cartão de selos, programa de pontos, avisos no celular e métricas de retorno. Veja o que o Bicuíra Fideliza faz em cada etapa.",
  "/funcionalidades",
);

export default function Funcionalidades() {
  const aberto = cadastroAberto();
  return (
    <>
      <DadosEstruturados
        itens={[
          ORGANIZACAO,
          trilha("Funcionalidades", "/funcionalidades"),
          perguntasEstruturadas(PERGUNTAS_FUNCIONALIDADES),
        ]}
      />
      <Cabecalho atual="/funcionalidades" />
      <main id="conteudo">
        <section className="bg-lima text-carvao">
          <div className={`${LARGURA} grid gap-10 py-10 sm:py-16 lg:py-12 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-16`}>
            <div>
              <h1 className="font-titulo text-[clamp(2.1rem,8.8vw,3.7rem)] leading-[1.03] text-balance lg:text-[3.1rem] text-restinga">
                Tudo o que o seu programa de fidelidade faz
              </h1>
              <p className="mt-5 mb-7 max-w-lg text-lg leading-relaxed lg:mt-4 lg:mb-6 lg:text-base lg:leading-relaxed">
                Do QR Code na mesa ao número de clientes que voltaram no mês. Pontos ou selos, sem aplicativo.
              </p>
              <BotaoComecar mensagem="Olá! Quero ver o Bicuíra Fideliza funcionando no meu negócio.">
                Quero ver funcionando
              </BotaoComecar>
              <AvisoComecar />
            </div>
            <nav aria-label="Funcionalidades nesta página">
              <ol className="border-t-2 border-restinga">
                {FUNCIONALIDADES.map((f, i) => (
                  <li key={f.id} className="border-b border-restinga/40">
                    <a
                      href={`#${f.id}`}
                      className="flex min-h-12 items-center gap-4 font-semibold text-restinga underline-offset-4 hover:underline"
                    >
                      <span className="w-6 font-titulo text-2xl leading-none">{i + 1}</span>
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
              className="grid scroll-mt-16 gap-5 border-b border-restinga/30 py-10 sm:py-14 lg:py-9 lg:grid-cols-[4rem_1.1fr_1fr] lg:gap-10"
            >
              <span aria-hidden className="font-titulo text-6xl leading-none text-sol lg:text-5xl">
                {i + 1}
              </span>
              <div>
                <h2 className="font-titulo text-2xl leading-tight text-restinga sm:text-3xl lg:text-2xl">{f.titulo}</h2>
                <p className="mt-3 max-w-prose text-lg leading-relaxed lg:mt-2 lg:text-base lg:leading-relaxed">{f.texto}</p>
                {aberto && PLANO_DO_RECURSO[f.id] ? <p className="mt-3 text-sm font-semibold text-restinga">{PLANO_DO_RECURSO[f.id]}</p> : null}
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

        <Perguntas titulo="Perguntas sobre o funcionamento" perguntas={PERGUNTAS_FUNCIONALIDADES} />
        <MesGratis />
      </main>
      <Rodape />
    </>
  );
}
