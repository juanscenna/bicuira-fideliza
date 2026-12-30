import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

/** Página estreita de entrar, criar conta e trocar a senha. */
export function TelaConta({ titulo, texto, children }: { titulo: string; texto?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div className="flex flex-col items-start gap-6">
        <Link href="/" className="inline-flex min-h-11 items-center">
          <Image src="/bicuira/logo-digital.png" alt="Bicuíra Digital: página inicial do Fideliza" width={1914} height={462} priority className="h-10 w-auto" />
        </Link>
        <div>
          <h1 className="font-display text-4xl leading-tight text-restinga">{titulo}</h1>
          {texto ? <p className="[overflow-wrap:anywhere]">{texto}</p> : null}
        </div>
      </div>
      {children}
    </main>
  );
}

export const LINK_CONTA = "inline-flex min-h-11 items-center self-start font-semibold text-restinga underline underline-offset-4";
