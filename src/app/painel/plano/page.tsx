import Link from "next/link";
import { Check, ChevronLeft } from "lucide-react";
import { exigirDono } from "@/lib/auth";
import { formatarDia } from "@/lib/dominio/datas";
import { ehMaior, inicioDoMesSeguinte, ITENS_PLANO, LIMITE_CLIENTES, PLANOS, PRECO_MENSAL } from "@/lib/dominio/planos";
import { clientesAtivos } from "@/lib/plano";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { classesBotao } from "@/components/ui/Botao";
import { linkWhatsApp } from "@/components/vendas/conteudo";
import { NOME_PLANO, planoAtual, type PlanoSaas } from "@/temas/editavel/visual";
import { BotaoDescer, BotaoFicar } from "./Botoes";

export const metadata = { title: "Plano" };

export default async function PaginaPlano() {
  const { estabelecimento } = await exigirDono();
  const [{ data: e, error }, ativos] = await Promise.all([
    (await supabaseServidor()).from("estabelecimentos").select("plano, teste_ate, plano_novo, plano_muda_em").eq("id", estabelecimento.id).single(),
    clientesAtivos(estabelecimento.id),
  ]);
  if (error) throw new Error(error.message);
  const contratado = e.plano as PlanoSaas | null;
  const atual = planoAtual(e);
  const emTeste = atual !== contratado || (contratado !== null && e.teste_ate !== null && Date.parse(e.teste_ate) > new Date().getTime());
  const limite = atual ? LIMITE_CLIENTES[atual] : 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/painel/conta" className="flex min-h-11 items-center gap-1 self-start font-semibold text-restinga"><ChevronLeft aria-hidden className="size-5" /> Conta</Link>
        <h1 className="font-display text-4xl text-restinga">Plano</h1>
      </div>

      {!contratado || !atual ? (
        <p className="rounded-2xl bg-white p-5 text-lg">A sua casa segue o acordo feito com a Bicuíra, sem limites de plano.</p>
      ) : (
        <>
          <section className="flex flex-col gap-3 rounded-2xl bg-restinga p-5 text-areia">
            <h2 className="font-display text-3xl leading-tight">{emTeste ? "Profissional em teste" : NOME_PLANO[atual]}</h2>
            {emTeste ? <p>Até {formatarDia(e.teste_ate!)}. Depois, a conta passa para o {NOME_PLANO[contratado]}.</p> : null}
            <div className="flex flex-col gap-2">
              <p><strong className="tabular-nums">{ativos.toLocaleString("pt-BR")}</strong> de {limite.toLocaleString("pt-BR")} clientes ativos</p>
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-areia/20"><div className="h-full rounded-full bg-lima" style={{ width: `${Math.min((ativos / limite) * 100, 100)}%` }} /></div>
              <p className="text-sm">Ativo é quem veio nos últimos 90 dias.</p>
            </div>
          </section>

          {e.plano_novo ? (
            <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-restinga bg-white p-5">
              <p>A conta passa para o <strong>{NOME_PLANO[e.plano_novo as PlanoSaas]}</strong> em {formatarDia(e.plano_muda_em!)}.</p>
              <BotaoFicar plano={NOME_PLANO[contratado]} />
            </section>
          ) : null}

          <ul className="grid gap-4 lg:grid-cols-3">
            {PLANOS.map((p) => (
              <li key={p} className={`flex flex-col gap-4 rounded-2xl bg-white p-5 ${p === contratado ? "ring-2 ring-restinga" : ""}`}>
                <div>
                  <h2 className="font-display text-2xl text-restinga">{NOME_PLANO[p]}</h2>
                  <p><strong className="text-2xl tabular-nums">{PRECO_MENSAL[p]}</strong> por mês</p>
                </div>
                <ul className="flex flex-1 flex-col gap-2">
                  {ITENS_PLANO[p].map((i) => <li key={i} className="flex gap-2"><Check aria-hidden className="mt-1 size-4 shrink-0 text-restinga" strokeWidth={3} /> {i}</li>)}
                </ul>
                {p === contratado ? (
                  <p className="font-semibold text-restinga">{emTeste ? "Depois do teste" : "Seu plano"}</p>
                ) : ehMaior(p, contratado) ? (
                  <a href={linkWhatsApp(`Olá! Quero o plano ${NOME_PLANO[p]} para a ${estabelecimento.nome}.`)} target="_blank" rel="noreferrer" className={classesBotao(p === "profissional" ? "principal" : "secundario")}>Quero este plano</a>
                ) : e.plano_novo === p ? null : (
                  <BotaoDescer plano={p} nome={NOME_PLANO[p]} em={formatarDia(inicioDoMesSeguinte())} />
                )}
              </li>
            ))}
          </ul>
          <p>Mudar de plano não apaga nada. O que ficar fora do plano fica guardado e volta se você assinar de novo.</p>
        </>
      )}
    </div>
  );
}
