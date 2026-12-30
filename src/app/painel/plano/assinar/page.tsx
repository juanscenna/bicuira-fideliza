import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { exigirDono } from "@/lib/auth";
import { assinaturaDaCasa, cobrancaAtiva, inicioDaCobranca, travadoAte } from "@/lib/cobranca";
import { formatarDia } from "@/lib/dominio/datas";
import { ehMaior, ehPlanoPago, PRECO_MENSAL } from "@/lib/dominio/planos";
import { NOME_PLANO } from "@/temas/editavel/visual";
import { FormaDePagar } from "./Formas";

export const metadata = { title: "Assinar" };

export default async function Assinar({ searchParams }: PageProps<"/painel/plano/assinar">) {
  const { estabelecimento: casa, email } = await exigirDono();
  const { plano } = await searchParams;
  const a = await assinaturaDaCasa(casa.id);
  if (!cobrancaAtiva() || !casa.plano || !ehPlanoPago(plano) || (a?.status === "ativa" && ehMaior(a.plano, plano)) || (await travadoAte(casa.id, a))) redirect("/painel/plano");
  const inicio = await inicioDaCobranca(casa.id, plano);
  const depois = Date.parse(inicio) > new Date().getTime() + 3_600_000;
  const renovando = a?.status === "ativa" && a.plano === plano;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Link href="/painel/plano" className="flex min-h-11 items-center gap-1 self-start font-semibold text-restinga"><ChevronLeft aria-hidden className="size-5" /> Plano</Link>
        <h1 className="font-display text-4xl text-restinga">{renovando ? "Forma de pagar" : `Plano ${NOME_PLANO[plano]}`}</h1>
        <p className="mt-2 text-lg"><strong className="tabular-nums">{PRECO_MENSAL[plano]}</strong> por mês. Cancele quando quiser.</p>
        {a && !renovando && depois ? <p className="mt-2">O que você já pagou virou dias no {NOME_PLANO[plano]}, até {formatarDia(inicio)}.</p> : null}
      </div>
      <FormaDePagar plano={plano} email={email} cobraEm={depois ? formatarDia(inicio) : null} soCartao={renovando && a.forma === "pix"} />
      <p className="text-sm">Pagamento pelo Mercado Pago. O número do seu cartão não passa pela Bicuíra.</p>
    </div>
  );
}
