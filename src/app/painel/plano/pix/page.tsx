import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { exigirDono } from "@/lib/auth";
import { cobrancaAtiva, pixAberto } from "@/lib/cobranca";
import { formatarReais } from "@/lib/dominio/dinheiro";
import { formatarDiaHora } from "@/lib/dominio/datas";
import { qrSvg } from "@/lib/qr";
import { NOME_PLANO } from "@/temas/editavel/visual";
import { CopiarPix, EsperarPix } from "./Pix";

export const metadata = { title: "Pagar com Pix" };

export default async function PaginaPix() {
  const { estabelecimento } = await exigirDono();
  const c = cobrancaAtiva() ? await pixAberto(estabelecimento.id) : null;
  if (!c?.pix_codigo) redirect("/painel/plano");
  const qr = await qrSvg(c.pix_codigo);
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <Link href="/painel/plano" className="flex min-h-11 items-center gap-1 self-start font-semibold text-restinga"><ChevronLeft aria-hidden className="size-5" /> Plano</Link>
        <h1 className="font-display text-4xl text-restinga">Pix de {formatarReais(c.valor_centavos)}</h1>
        <p>Plano {NOME_PLANO[c.plano]}, um mês. Pague até {formatarDiaHora(c.vence_em!)}.</p>
      </div>
      <CopiarPix codigo={c.pix_codigo} />
      <p>No app do seu banco, abra o Pix, escolha “Pix Copia e Cola” e cole o código.</p>
      <div className="hidden self-start rounded-2xl bg-white p-5 sm:block">
        <div role="img" aria-label="QR Code do Pix" className="size-56" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="mt-3 text-center">Ou aponte a câmera do banco</p>
      </div>
      <EsperarPix id={c.id} />
    </div>
  );
}
