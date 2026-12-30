import { Check, X } from "lucide-react";
import { ITENS_PLANO, PLANOS, PRECO_MENSAL } from "@/lib/dominio/planos";
import { NOME_PLANO, type PlanoSaas } from "@/temas/editavel/visual";
import { BotaoComecar, LARGURA, TITULO } from "./Pecas";

const PARA_QUEM: Record<PlanoSaas, string> = {
  gratis: "Para experimentar no balcão",
  essencial: "Para montar com a cara da casa",
  profissional: "Para ter o cartão feito pela Bicuíra e chamar o cliente de volta",
};

/** Preços na página inicial, só com o cadastro aberto. */
export function Planos() {
  return (
    <section id="planos" className="scroll-mt-16 bg-lima text-carvao">
      <div className={`${LARGURA} py-16 sm:py-24 lg:py-14`}>
        <h2 className={`${TITULO} max-w-3xl text-restinga`}>Teste por 30 dias. Depois, escolha o plano.</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed lg:text-base lg:leading-relaxed">
          Toda conta começa com o Profissional, sem cartão de crédito. Se você não escolher nenhum, fica no Grátis.
        </p>
        <ul className="mt-8 grid gap-4 lg:mt-7 lg:grid-cols-3 lg:gap-5">
          {PLANOS.map((p) => {
            const forte = p === "profissional";
            return (
              <li key={p} className={`rounded-3xl p-6 lg:px-7 ${forte ? "bg-restinga text-areia" : "bg-areia"}`}>
                <h3 className={`font-titulo text-2xl ${forte ? "text-lima" : "text-restinga"}`}>{NOME_PLANO[p]}</h3>
                <p className="mt-1 lg:min-h-12">{PARA_QUEM[p]}</p>
                <p className="mt-3">
                  <strong className="font-titulo text-4xl tabular-nums">{PRECO_MENSAL[p].replace(" ", "\u00a0")}</strong> por mês
                </p>
                <ul className={`mt-4 space-y-2.5 border-t pt-4 ${forte ? "border-areia/30" : "border-restinga/30"}`}>
                  {ITENS_PLANO[p].map((t) => {
                    const Icone = t.startsWith("Sem ") ? X : Check;
                    return (
                      <li key={t} className="flex gap-3">
                        <Icone aria-hidden className={`mt-0.5 size-5 shrink-0 ${forte ? "text-lima" : "text-restinga"}`} strokeWidth={3} />
                        {t}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex flex-col gap-4 lg:mt-7 lg:flex-row lg:items-center lg:gap-6">
          <BotaoComecar>Criar conta grátis</BotaoComecar>
          <p className="max-w-xl text-sm leading-relaxed">
            Cliente ativo é quem veio nos últimos 90 dias. A criação do cartão pela Bicuíra começa depois do primeiro pagamento. Pague por Pix ou cartão e cancele quando quiser.
          </p>
        </div>
      </div>
    </section>
  );
}
