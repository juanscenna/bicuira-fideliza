import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { estabelecimentoPorSlug } from "@/lib/publico";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatarPercentual, formatarReais } from "@/lib/dominio/dinheiro";
import { formatarDia, formatarDiaHora, formatarMes, inicioDoMes } from "@/lib/dominio/datas";
import { MolduraPublica } from "@/components/publico/MolduraPublica";
import { qrSvg } from "@/lib/qr";

// Cartão da pousada parceira: extrato do gasto dos hóspedes e do cashback de cada mês.
// O link é secreto (token), como o do cartão do cliente. Sempre lido na hora.
export const dynamic = "force-dynamic";

type P = PageProps<"/[slug]/pousada/[token]">;
type Mes = { mes: string; lancamentos: number; gasto_centavos: number; percentual: number; cashback_centavos: number; pago_em: string | null };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const estab = await estabelecimentoPorSlug((await params).slug);
  return {
    title: estab ? `Cartão da pousada · ${estab.nome}` : "Cartão da pousada",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function CartaoPousada({ params }: P) {
  const { slug, token } = await params;
  if (!/^[0-9a-f]{48}$/.test(token)) notFound();
  const estab = await estabelecimentoPorSlug(slug);
  if (!estab) notFound();

  const admin = supabaseAdmin();
  const { data: p } = await admin
    .from("parceiros")
    .select("id, nome, percentual, codigo")
    .eq("estabelecimento_id", estab.id)
    .eq("token", token)
    .maybeSingle();
  if (!p) notFound();

  const inicio = inicioDoMes();
  const [meses, gastos] = await Promise.all([
    admin.rpc("parceiro_por_mes", { p_parceiro: p.id, p_meses: 12 }),
    admin
      .from("gastos_parceiros")
      .select("id, valor_centavos, criado_em")
      .eq("parceiro_id", p.id)
      .gte("criado_em", inicio)
      .is("removido_em", null)
      .order("criado_em", { ascending: false })
      .limit(500),
  ]);
  const todos = (meses.data ?? []) as Mes[];
  const atual = todos[0];
  const anteriores = todos.slice(1).filter((m) => m.gasto_centavos > 0 || m.pago_em);
  const lista = gastos.data ?? [];
  const svg = await qrSvg(p.codigo);

  return (
    <MolduraPublica estab={estab}>
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-1">
          <p className="text-sm font-semibold uppercase tracking-wide text-neutral-700">Cartão da pousada</p>
          <h1 className="text-3xl font-black leading-tight">{p.nome}</h1>
          <p className="text-base">
            Cashback de <strong>{formatarPercentual(Number(p.percentual))}</strong> sobre o que os seus hóspedes gastam no {estab.nome}.
          </p>
        </section>

        {/* Igual ao cartão do cliente: o código e o QR são lidos no caixa */}
        <section aria-label="Código do cartão" className="flex items-center gap-4 rounded-2xl border-2 border-neutral-900 bg-white p-5">
          <div className="size-28 shrink-0" aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
          <div className="flex flex-col gap-1">
            <p className="text-sm text-neutral-700">Código para o caixa</p>
            <p className="font-mono text-4xl font-black tracking-[0.15em]">{p.codigo}</p>
            <p className="text-sm">Seus hóspedes mostram este código ou o QR no {estab.nome}.</p>
          </div>
        </section>

        <section aria-labelledby="titulo-mes" className="flex flex-col gap-3 rounded-2xl border-2 border-neutral-900 bg-white p-5">
          <h2 id="titulo-mes" className="text-xl font-bold first-letter:uppercase">
            {formatarMes(inicio.slice(0, 10))}
          </h2>
          <dl className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-sm text-neutral-700">Gasto dos hóspedes</dt>
              <dd className="text-2xl font-black tabular-nums">{formatarReais(atual?.gasto_centavos ?? 0)}</dd>
            </div>
            <div>
              <dt className="text-sm text-neutral-700">Seu cashback</dt>
              <dd className="text-2xl font-black tabular-nums">{formatarReais(atual?.cashback_centavos ?? 0)}</dd>
            </div>
          </dl>
          {atual?.pago_em ? <p className="font-semibold">Pago em {formatarDia(atual.pago_em)}</p> : null}
          {lista.length === 0 ? (
            <p className="text-neutral-700">Nenhum gasto de hóspede neste mês ainda.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-neutral-200">
              {lista.map((g) => (
                <li key={g.id} className="flex items-center justify-between py-2">
                  <span className="text-neutral-700">{formatarDiaHora(g.criado_em)}</span>
                  <span className="font-semibold tabular-nums">{formatarReais(g.valor_centavos)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {anteriores.length > 0 ? (
          <section aria-labelledby="titulo-anteriores" className="flex flex-col gap-3">
            <h2 id="titulo-anteriores" className="text-xl font-bold">
              Meses anteriores
            </h2>
            <ul className="flex flex-col gap-2">
              {anteriores.map((m) => (
                <li key={m.mes} className="flex flex-col rounded-2xl border-2 border-neutral-900 bg-white px-4 py-3">
                  <span className="font-semibold first-letter:uppercase">{formatarMes(m.mes)}</span>
                  <span className="text-sm">
                    Gasto {formatarReais(m.gasto_centavos)} · Cashback <strong>{formatarReais(m.cashback_centavos)}</strong>
                  </span>
                  <span className="text-sm font-semibold">{m.pago_em ? `Pago em ${formatarDia(m.pago_em)}` : "A pagar"}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="titulo-como" className="flex flex-col gap-2 rounded-2xl border-2 border-neutral-900 bg-white p-5">
          <h2 id="titulo-como" className="text-xl font-bold">
            Como funciona
          </h2>
          <ul className="list-disc pl-6 text-base leading-relaxed">
            <li>O hóspede mostra o código {p.codigo} (ou o QR) no caixa, e o valor gasto entra neste cartão.</li>
            <li>No fim de cada mês, o {estab.nome} paga o cashback do mês.</li>
            <li>Este link é só seu: não compartilhe.</li>
          </ul>
        </section>
      </div>
    </MolduraPublica>
  );
}
