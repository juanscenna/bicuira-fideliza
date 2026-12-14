import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { exigirDono } from "@/lib/auth";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { SITE_URL } from "@/lib/env";
import { qrSvg } from "@/lib/qr";
import { formatarPercentual, formatarReais, percentualDe } from "@/lib/dominio/dinheiro";
import { formatarDia, formatarDiaHora, formatarMes, inicioDoMes } from "@/lib/dominio/datas";
import { FormAcao } from "@/components/ui/FormAcao";
import { Campo } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";
import { BotaoConfirmar, CopiarLink } from "@/components/painel/Pousadas";
import { editarPousada, lancarGasto, marcarPago, removerGasto } from "../acoes";

export const metadata = { title: "Pousada parceira" };

type Mes = { mes: string; lancamentos: number; gasto_centavos: number; percentual: number; cashback_centavos: number; pago_em: string | null };

export default async function Pousada({ params, searchParams }: PageProps<"/painel/pousadas/[id]">) {
  const { estabelecimento } = await exigirDono();
  if (!estabelecimento.parceiros_ativo) notFound();
  const { id } = await params;
  const { criada } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const supabase = await supabaseServidor();
  const { data: p } = await supabase.from("parceiros").select("id, nome, percentual, contato, token, ativo").eq("id", id).maybeSingle();
  if (!p) notFound();

  const inicio = inicioDoMes();
  const [gastos, meses] = await Promise.all([
    supabase
      .from("gastos_parceiros")
      .select("id, valor_centavos, descricao, criado_em")
      .eq("parceiro_id", id)
      .gte("criado_em", inicio)
      .is("removido_em", null)
      .order("criado_em", { ascending: false }),
    supabase.rpc("parceiro_por_mes", { p_parceiro: id, p_meses: 12 }),
  ]);
  const lista = gastos.data ?? [];
  const percentual = Number(p.percentual);
  const total = lista.reduce((s, g) => s + g.valor_centavos, 0);
  // meses anteriores com movimento (ou já pagos)
  const anteriores = ((meses.data ?? []) as Mes[]).slice(1).filter((m) => m.gasto_centavos > 0 || m.pago_em);
  const mesPago = Boolean(((meses.data ?? []) as Mes[])[0]?.pago_em);

  const url = `${SITE_URL}/${estabelecimento.slug}/pousada/${p.token}`;
  const svg = await qrSvg(url);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(
    `Olá! Este é o cartão da ${p.nome} no ${estabelecimento.nome}: lá você acompanha o gasto dos seus hóspedes e o cashback do mês.\n${url}`,
  )}`;

  return (
    <div className="flex flex-col gap-8">
      <Link href="/painel/pousadas" className="inline-flex min-h-11 items-center gap-2 self-start font-semibold text-restinga">
        <ArrowLeft aria-hidden className="size-5" />
        Pousadas
      </Link>

      <section className="flex flex-col gap-1">
        <h1 className="font-display text-4xl text-restinga">{p.nome}</h1>
        <p className="text-lg">
          Cashback de <strong>{formatarPercentual(percentual)}</strong> sobre o gasto dos hóspedes
          {p.ativo ? null : <strong> · desativada</strong>}
        </p>
        {criada ? (
          <p role="status" className="mt-2 flex items-start gap-2 rounded-xl bg-lima px-4 py-3 font-medium">
            <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0" />
            Cartão criado. Mande o link abaixo para o dono da pousada.
          </p>
        ) : null}
      </section>

      {p.ativo ? (
        <section aria-labelledby="titulo-lancar" className="flex flex-col gap-3">
          <h2 id="titulo-lancar" className="font-display text-2xl text-restinga">
            Lançar gasto de hóspede
          </h2>
          {mesPago ? (
            <p className="rounded-2xl bg-white p-5">Este mês já foi marcado como pago. Desmarque abaixo para lançar mais.</p>
          ) : (
            <FormAcao acao={lancarGasto.bind(null, id)} className="rounded-2xl bg-white p-5">
              {(estado, enviando) => (
                <>
                  <Campo
                    id="valor"
                    name="valor"
                    rotulo="Valor gasto (R$)"
                    inputMode="decimal"
                    placeholder="0,00"
                    required
                    autoComplete="off"
                    erro={estado.erros?.valor}
                  />
                  <Campo id="descricao" name="descricao" rotulo="Observação (opcional)" maxLength={200} ajuda="Ex.: nome do hóspede ou quarto." />
                  <Botao type="submit" grande disabled={enviando} className="self-start">
                    {enviando ? "Lançando…" : "Lançar no cartão da pousada"}
                  </Botao>
                </>
              )}
            </FormAcao>
          )}
        </section>
      ) : null}

      <section aria-labelledby="titulo-mes" className="flex flex-col gap-3">
        <h2 id="titulo-mes" className="font-display text-2xl text-restinga first-letter:uppercase">
          {formatarMes(inicio.slice(0, 10))}
        </h2>
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white p-4">
            <dt className="text-sm text-carvao/80">Gasto dos hóspedes</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{formatarReais(total)}</dd>
          </div>
          <div className="rounded-2xl bg-white p-4">
            <dt className="text-sm text-carvao/80">Cashback ({formatarPercentual(percentual)})</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{formatarReais(percentualDe(total, percentual))}</dd>
          </div>
        </dl>
        {lista.length === 0 ? (
          <p className="text-carvao/80">Nenhum lançamento neste mês.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-carvao/10 rounded-2xl bg-white">
            {lista.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <span className="flex flex-col">
                  <span className="text-lg font-semibold tabular-nums">{formatarReais(g.valor_centavos)}</span>
                  <span className="text-sm text-carvao/80">
                    {formatarDiaHora(g.criado_em)}
                    {g.descricao ? ` · ${g.descricao}` : ""}
                  </span>
                </span>
                {mesPago ? null : (
                  <BotaoConfirmar
                    acao={removerGasto.bind(null, id, g.id)}
                    rotulo="Remover"
                    variante="texto"
                    pergunta={`Remover o lançamento de ${formatarReais(g.valor_centavos)}?`}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {anteriores.length > 0 ? (
        <section aria-labelledby="titulo-anteriores" className="flex flex-col gap-3">
          <h2 id="titulo-anteriores" className="font-display text-2xl text-restinga">
            Meses anteriores
          </h2>
          <ul className="flex flex-col gap-2">
            {anteriores.map((m) => (
              <li key={m.mes} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3">
                <span className="flex flex-col">
                  <span className="font-semibold first-letter:uppercase">{formatarMes(m.mes)}</span>
                  <span className="text-sm text-carvao/80">
                    Gasto {formatarReais(m.gasto_centavos)} · Cashback ({formatarPercentual(Number(m.percentual))}){" "}
                    <strong>{formatarReais(m.cashback_centavos)}</strong>
                  </span>
                  {m.pago_em ? <span className="text-sm font-semibold text-restinga">Pago em {formatarDia(m.pago_em)}</span> : null}
                </span>
                {m.pago_em ? (
                  <BotaoConfirmar
                    acao={marcarPago.bind(null, id, m.mes, false)}
                    rotulo="Desmarcar pago"
                    variante="texto"
                    pergunta={`Desmarcar ${formatarMes(m.mes)} como pago?`}
                  />
                ) : (
                  <BotaoConfirmar
                    acao={marcarPago.bind(null, id, m.mes, true)}
                    rotulo="Marcar como pago"
                    variante="principal"
                    pergunta={`Confirmar que o cashback de ${formatarMes(m.mes)} (${formatarReais(m.cashback_centavos)}) já foi pago?`}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="titulo-cartao" className="flex flex-col gap-3">
        <h2 id="titulo-cartao" className="font-display text-2xl text-restinga">
          Cartão da pousada
        </h2>
        <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 sm:flex-row sm:items-center">
          <div className="size-36 shrink-0" aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
          <div className="flex flex-col gap-3">
            <p>Mande este link para o dono da pousada. Por ele, ele acompanha o gasto dos hóspedes e o cashback de cada mês.</p>
            <p className="break-all text-sm text-carvao/80">{url}</p>
            <div className="flex flex-wrap gap-2">
              <CopiarLink url={url} />
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center rounded-xl bg-lima px-5 font-semibold text-carvao">
                Mandar pelo WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="titulo-editar" className="flex flex-col gap-3">
        <h2 id="titulo-editar" className="font-display text-2xl text-restinga">
          Editar pousada
        </h2>
        <FormAcao acao={editarPousada.bind(null, id)} className="rounded-2xl bg-white p-5">
          {(estado, enviando) => (
            <>
              <Campo id="nome" name="nome" rotulo="Nome da pousada" defaultValue={p.nome} required maxLength={80} erro={estado.erros?.nome} />
              <Campo
                id="percentual"
                name="percentual"
                rotulo="Cashback (%)"
                inputMode="decimal"
                defaultValue={formatarPercentual(percentual).replace("%", "")}
                required
                ajuda="Vale para os meses ainda não pagos."
                erro={estado.erros?.percentual}
              />
              <Campo id="contato" name="contato" rotulo="Responsável e WhatsApp (opcional)" defaultValue={p.contato ?? ""} maxLength={120} />
              <label className="flex min-h-12 items-center gap-3 font-semibold">
                <input type="checkbox" name="ativo" defaultChecked={p.ativo} className="size-5 accent-restinga" />
                Pousada ativa (desativada: não recebe lançamentos; o histórico continua)
              </label>
              <Botao type="submit" variante="secundario" disabled={enviando} className="self-start">
                {enviando ? "Salvando…" : "Salvar"}
              </Botao>
            </>
          )}
        </FormAcao>
      </section>
    </div>
  );
}
