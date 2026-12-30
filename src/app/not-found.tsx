import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { classesBotao } from "@/components/ui/Botao";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NaoEncontrada() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-5 px-5 py-10">
      <Image src="/bicuira/simbolo.png" alt="" width={206} height={113} className="h-16 w-auto" />
      <h1 className="font-display text-4xl leading-tight text-restinga">Não achamos essa página</h1>
      <p className="text-lg">
        O endereço pode ter mudado ou faltar um pedaço. Se você veio por um QR Code, escaneie de novo ou peça ajuda no
        estabelecimento.
      </p>
      <Link href="/" className={classesBotao("secundario", true)}>
        Ir para o início
      </Link>
    </main>
  );
}
