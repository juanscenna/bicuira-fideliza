import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { exigirDono } from "@/lib/auth";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { formatarPercentual, formatarReais, percentualDe } from "@/lib/dominio/dinheiro";
import { formatarMes, inicioDoMes } from "@/lib/dominio/datas";
import { FormAcao } from "@/components/ui/FormAcao";
import { Campo } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";
import { criarPousada } from "./acoes";

export const metadata = { title: "Pousadas parceiras" };

type Parceiro = { id: string; nome: string; percentual: number; ativo: boolean };

export default async function Pousadas() {
  const { estabelecimento } = await exigirDono();
  if (!estabelecimento.parceiros_ativo) notFound();

  const supabase = await supabaseServidor();
  const inicio = inicioDoMes();
  const [parceiros, gastos] = await Promise.all([
    supabase.from("parceiros").select("id, nome, percentual, ativo").order("nome"),
    supabase.from("gastos_parceiros").select("parceiro_id, valor_centavos").gte("criado_em", inicio).is("removido_em", null),
  ]);
  const doMes = new Map<string, number>();
  for (const g of gastos.data ?? []) doMes.set(g.parceiro_id, (doMes.get(g.parceiro_id) ?? 0) + g.valor_centavos);
  const lista = ((parceiros.data ?? []) as Parceiro[]).sort((a, b) => Number(b.ativo) - Number(a.ativo));

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-2">
        <h1 className="font-display text-4xl text-restinga">Pousadas parceiras</h1>
        <p className="text-lg">
          O hóspede diz de qual pousada é: abra a pousada e lance o valor. O gasto vai para o cartão da pousada (o hóspede não
          ganha pontos) e ela recebe o cashback combinado no fim do mês.
        </p>
      </section>

      <section aria-labelledby="titulo-lista" className="flex flex-col gap-3">
        <h2 id="titulo-lista" className="font-display text-2xl text-restinga">
          <span className="capitalize">{formatarMes(inicio.slice(0, 10))}</span>
        </h2>
        {lista.length === 0 ? (
          <p className="rounded-2xl bg-white p-5">Nenhuma pousada ainda. Crie a primeira abaixo.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {lista.map((p) => {
              const gasto = doMes.get(p.id) ?? 0;
              return (
                <li key={p.id}>
                  <Link
                    href={`/painel/pousadas/${p.id}`}
                    className={`flex min-h-16 items-center gap-3 rounded-2xl bg-white px-4 py-3 ${p.ativo ? "" : "opacity-70"}`}
                  >
                    <span className="flex flex-1 flex-col">
                      <span className="text-lg font-semibold text-restinga">
                        {p.nome}
                        {p.ativo ? null : <span className="ml-2 text-sm font-normal text-carvao">(desativada)</span>}
                      </span>
                      <span className="text-sm text-carvao/80">
                        Gasto dos hóspedes: <strong className="tabular-nums">{formatarReais(gasto)}</strong> · Cashback (
                        {formatarPercentual(Number(p.percentual))}):{" "}
                        <strong className="tabular-nums">{formatarReais(percentualDe(gasto, Number(p.percentual)))}</strong>
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="size-6 shrink-0 text-restinga" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="titulo-nova" className="flex flex-col gap-3">
        <h2 id="titulo-nova" className="font-display text-2xl text-restinga">
          Nova pousada
        </h2>
        <FormAcao acao={criarPousada} className="rounded-2xl bg-white p-5">
          {(estado, enviando) => (
            <>
              <Campo id="nome" name="nome" rotulo="Nome da pousada" required maxLength={80} erro={estado.erros?.nome} />
              <Campo
                id="percentual"
                name="percentual"
                rotulo="Cashback (%)"
                inputMode="decimal"
                placeholder="10"
                required
                ajuda="Percentual sobre o gasto dos hóspedes. Ex.: 10 = R$ 100 de cashback a cada R$ 1.000."
                erro={estado.erros?.percentual}
              />
              <Campo
                id="contato"
                name="contato"
                rotulo="Responsável e WhatsApp (opcional)"
                maxLength={120}
                ajuda="Só para o café saber com quem falar."
              />
              <Botao type="submit" disabled={enviando} className="self-start">
                {enviando ? "Criando…" : "Criar cartão da pousada"}
              </Botao>
            </>
          )}
        </FormAcao>
      </section>
    </div>
  );
}
