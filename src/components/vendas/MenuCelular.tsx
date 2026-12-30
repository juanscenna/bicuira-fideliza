"use client";

import Link from "next/link";
import { Menu } from "lucide-react";

/** Menu do celular: popover do navegador, que já fecha com Esc ou com um toque fora. */
export function MenuCelular({ atual, abas }: { atual: string; abas: { nome: string; href: string }[] }) {
  return (
    <>
      <button
        type="button"
        popoverTarget="menu"
        aria-label="Abrir ou fechar o menu"
        className="-mr-2.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-restinga lg:hidden"
      >
        <Menu aria-hidden className="size-7" />
      </button>
      <nav
        id="menu"
        popover="auto"
        aria-label="Menu"
        onClick={(e) => e.currentTarget.hidePopover()}
        className="inset-x-0 top-16 bottom-auto m-0 w-full max-w-none border-b-4 border-restinga bg-areia px-5 pb-5 text-restinga backdrop:bg-carvao/50 sm:px-8 lg:hidden"
      >
        {[...abas, { nome: "Já sou cliente", href: "/entrar" }].map((a) => (
          <Link
            key={a.href}
            href={a.href}
            aria-current={a.href === atual ? "page" : undefined}
            className="flex min-h-14 items-center border-b border-restinga/25 text-lg font-semibold last:border-0 aria-[current]:font-titulo"
          >
            {a.nome}
          </Link>
        ))}
      </nav>
    </>
  );
}
