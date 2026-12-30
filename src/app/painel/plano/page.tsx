import Link from "next/link";
import { Check, ChevronLeft } from "lucide-react";
import { exigirDono } from "@/lib/auth";
import { formatarDia } from "@/lib/dominio/datas";
import { ehMaior, inicioDoMesSeguinte, ITENS_PLANO, LIMITE_CLIENTES, PLANOS, PRECO_MENSAL } from "@/lib/dominio/planos";
import { assinaturaDaCasa, cobrancaAtiva, conferirCartao, pixAberto, travadoAte, type Assinatura, type Cobranca } from "@/lib/cobranca";
import { fimDaTolerancia } from "@/lib/dominio/cobranca";
import { formatarReais } from "@/lib/dominio/dinheiro";
import { clientesAtivos } from "@/lib/plano";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { classesBotao } from "@/components/ui/Botao";
import { linkWhatsApp } from "@/components/vendas/conteudo";
import { NOME_PLANO, planoAtual, type PlanoSaas } from "@/temas/editavel/visual";
import { BotaoDescer, BotaoFicar } from "./Botoes";

export const metadata = { title: "Plano" };

/** Voltou do Mercado Pago (ou abriu a página logo depois): pergunta se o cartão já foi autorizado. */
async function conferirPendentes(casaId: string) {
  const { data } = await supabaseAdmin().from("assinaturas").select("*").eq("estabelecimento_id", casaId).eq("status", "pendente").not("mp_id", "is", null)
    .gt("criado_em", new Date(new Date().getTime() - 86_400_000).toISOString()).order("criado_em", { ascending: false }).limit(2);
  for (const a of (data ?? []) as Assinatura[]) await conferirCartao(a).catch((e) => console.error("[cobrança] volta", e instanceof Error ? e.message : e));
}

export default async function PaginaPlano({ searchParams }: PageProps<"/painel/plano">) {
  const { estabelecimento } = await exigirDono();
  const { volta } = await searchParams;
  const cobra = cobrancaAtiva();
  if (cobra && volta === "cartao") await conferirPendentes(estabelecimento.id);
  const [assinatura, aberto, { data: pagos }] = await Promise.all([
    assinaturaDaCasa(estabelecimento.id),
    pixAberto(estabelecimento.id),
    supabaseAdmin().from("cobrancas").select("id, plano, forma, valor_centavos, status, pago_em").eq("estabelecimento_id", estabelecimento.id).in("status", ["paga", "devolvida"]).order("pago_em", { ascending: false }).limit(12),
  ]);
  const trava = await travadoAte(estabelecimento.id, assinatura);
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

      {volta === "pix" || (volta === "cartao" && assinatura?.forma === "cartao" && assinatura.status === "ativa") ? (
        <div role="status" className="flex flex-col items-start gap-1 rounded-2xl bg-lima p-5">
          <p className="text-lg font-semibold">{volta === "pix" ? "Pagamento recebido." : "Cartão confirmado."} O plano {NOME_PLANO[assinatura?.plano ?? contratado ?? "essencial"]} é seu.</p>
          {assinatura?.plano === "profissional" ? (
            <a href={linkWhatsApp(`Olá! Assinei o Profissional para a ${estabelecimento.nome} e quero o cartão criado por vocês.`)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Pedir a criação do cartão</a>
          ) : null}
        </div>
      ) : volta === "cartao" ? (
        <p role="status" className="rounded-2xl border-2 border-restinga bg-white p-5">O Mercado Pago ainda não confirmou o cartão. Se você terminou por lá, a confirmação chega em alguns minutos.</p>
      ) : null}

      {!contratado || !atual ? (
        <p className="rounded-2xl bg-white p-5 text-lg">A sua casa segue o acordo feito com a Bicuíra, sem limites de plano.</p>
      ) : (
        <>
          <section className="flex flex-col gap-3 rounded-2xl bg-restinga p-5 text-areia">
            <h2 className="font-display text-3xl leading-tight">{emTeste ? "Profissional em teste" : NOME_PLANO[atual]}</h2>
            {emTeste ? <p>Até {formatarDia(e.teste_ate!)}. {contratado === "profissional" ? "Depois, o plano continua." : `Depois, a conta passa para o ${NOME_PLANO[contratado]}.`}</p> : null}
            <div className="flex flex-col gap-2">
              <p><strong className="tabular-nums">{ativos.toLocaleString("pt-BR")}</strong> de {limite.toLocaleString("pt-BR")} clientes ativos</p>
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-areia/20"><div className="h-full rounded-full bg-lima" style={{ width: `${Math.min((ativos / limite) * 100, 100)}%` }} /></div>
              <p className="text-sm">Ativo é quem veio nos últimos 90 dias.</p>
            </div>
          </section>

          {e.plano_novo ? (
            <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-restinga bg-white p-5">
              <p>A conta passa para o <strong>{NOME_PLANO[e.plano_novo as PlanoSaas]}</strong> em {formatarDia(e.plano_muda_em!)}.</p>
              {trava ? <p>O próximo mês já está pago.</p> : assinatura?.status === "cancelada" && assinatura.forma === "cartao" ? (
                cobra ? <Link href={`/painel/plano/assinar?plano=${assinatura.plano}`} className={classesBotao("principal")}>Assinar de novo</Link> : null
              ) : <BotaoFicar plano={NOME_PLANO[contratado]} />}
            </section>
          ) : null}

          {assinatura || aberto || pagos?.length ? <Pagamento a={assinatura} aberto={aberto} pagos={(pagos ?? []) as Cobranca[]} proximo={(e.plano_novo ?? assinatura?.plano) as PlanoSaas} cobra={cobra} trava={Boolean(trava)} /> : null}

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
                  <>
                    <p className="font-semibold text-restinga">{emTeste ? "Depois do teste" : "Seu plano"}</p>
                    {cobra && p !== "gratis" && !assinatura ? <Link href={`/painel/plano/assinar?plano=${p}`} className={classesBotao("principal")}>Pagar este plano</Link> : null}
                  </>
                ) : ehMaior(p, contratado) && cobra ? (
                  trava ? null : <Link href={`/painel/plano/assinar?plano=${p}`} className={classesBotao(p === "profissional" ? "principal" : "secundario")}>Quero este plano</Link>
                ) : ehMaior(p, contratado) ? (
                  <a href={linkWhatsApp(`Olá! Quero o plano ${NOME_PLANO[p]} para a ${estabelecimento.nome}.`)} target="_blank" rel="noreferrer" className={classesBotao(p === "profissional" ? "principal" : "secundario")}>Quero este plano</a>
                ) : e.plano_novo === p || trava || assinatura?.status === "cancelada" ? null : (
                  <BotaoDescer plano={p} nome={NOME_PLANO[p]} em={formatarDia(assinatura?.pago_ate ?? inicioDoMesSeguinte())} pagando={Boolean(assinatura)} />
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

/** Como a casa paga, quando é a próxima e o que já foi pago. */
function Pagamento({ a, aberto, pagos, proximo, cobra, trava }: { a: Assinatura | null; aberto: Cobranca | null; pagos: Cobranca[]; proximo: PlanoSaas; cobra: boolean; trava: boolean }) {
  const atrasado = a?.status === "ativa" && Date.parse(a.pago_ate!) < new Date().getTime();
  return (
    <section aria-labelledby="titulo-pagamento" className={`flex flex-col items-start gap-3 rounded-2xl bg-white p-5 ${atrasado ? "border-2 border-sol" : ""}`}>
      <h2 id="titulo-pagamento" className="font-display text-2xl text-restinga">{atrasado ? "Pagamento atrasado" : "Pagamento"}</h2>
      {a?.status === "ativa" ? (
        <>
          {atrasado ? (
            <p>{a.forma === "cartao" ? "O Mercado Pago não conseguiu cobrar o cartão." : "Ainda não recebemos o Pix."} Sem o pagamento, a conta passa para o Grátis em {formatarDia(fimDaTolerancia(a.pago_ate!))}.</p>
          ) : (
            <p>{a.forma === "cartao" ? "Próxima cobrança no cartão" : "Próximo Pix"}: <strong>{PRECO_MENSAL[proximo]}</strong> em <strong>{formatarDia(a.pago_ate!)}</strong>.{a.forma === "pix" && !aberto ? " O código aparece aqui 5 dias antes." : ""}</p>
          )}
        </>
      ) : a ? <p>Mensalidade cancelada. O plano {NOME_PLANO[a.plano]} vale até <strong>{formatarDia(a.pago_ate!)}</strong>.</p> : null}
      {cobra && aberto?.pix_codigo ? <Link href="/painel/plano/pix" className={classesBotao("principal")}>Pagar {formatarReais(aberto.valor_centavos)} com Pix</Link> : null}
      {cobra && a?.status === "ativa" && !trava && proximo === a.plano ? (
        <Link href={`/painel/plano/assinar?plano=${a.plano}`} className="inline-flex min-h-11 items-center font-semibold text-restinga underline underline-offset-4">{a.forma === "cartao" ? "Mudar a forma de pagar" : "Passar para o cartão"}</Link>
      ) : null}
      {pagos.length ? (
        <details className="w-full">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-restinga underline underline-offset-4">Pagamentos feitos</summary>
          <ul className="divide-y divide-restinga/20">
            {pagos.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span>{formatarDia(c.pago_em!)} · {NOME_PLANO[c.plano]} · {c.forma === "pix" ? "Pix" : "cartão"}</span>
                <span className="font-semibold tabular-nums">{formatarReais(c.valor_centavos)}{c.status === "devolvida" ? " (devolvido)" : ""}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
