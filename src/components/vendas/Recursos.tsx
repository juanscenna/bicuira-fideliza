import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Star } from "lucide-react";
import { RECURSOS } from "./conteudo";

// Quadros de recursos da página inicial. Os desenhos são ilustração, com nomes e valores inventados.

const CLIENTES = [
  { nome: "Ana", visitas: "6 visitas", situacao: "Voltou hoje", sumiu: false },
  { nome: "Carlos", visitas: "3 visitas", situacao: "Voltou ontem", sumiu: false },
  { nome: "Júlia", visitas: "4 visitas", situacao: "Há 45 dias", sumiu: true },
];

const DESENHOS: Record<(typeof RECURSOS)[number]["icone"], { quadro: string; desenho: ReactNode }> = {
  clientes: {
    quadro: "bg-restinga text-areia lg:col-span-2 lg:flex-row lg:items-center lg:gap-8 lg:*:flex-1",
    desenho: (
      <div className="rounded-2xl bg-areia px-5 text-carvao">
        {CLIENTES.map((c) => (
          <div key={c.nome} className="flex items-center gap-3 border-b border-restinga/20 py-3 last:border-0 lg:py-1.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full lg:size-9 bg-restinga font-semibold text-areia">
              {c.nome[0]}
            </span>
            <span className="flex-1 leading-tight">
              <span className="block font-semibold">{c.nome}</span>
              <span className="text-sm">{c.visitas}</span>
            </span>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${c.sumiu ? "border-2 border-carvao/50" : "bg-lima"}`}
            >
              {c.situacao}
            </span>
          </div>
        ))}
      </div>
    ),
  },
  avisos: {
    quadro: "bg-lima text-carvao",
    desenho: (
      <div className="flex gap-3 rounded-2xl bg-areia p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-restinga text-areia">
          <Bell className="size-5" />
        </span>
        <span className="leading-snug">
          <span className="block text-sm">Seu bar, agora</span>
          <span className="font-semibold">Hoje tem música ao vivo às 20h. Vem?</span>
        </span>
      </div>
    ),
  },
  cartao: {
    quadro: "bg-restinga/10 text-carvao",
    desenho: (
      <div className="grid grid-cols-3 gap-2.5">
        {["bg-restinga text-lima", "bg-sol text-areia", "bg-carvao text-lima"].map((cor) => (
          <span key={cor} className={`flex aspect-[3/4] flex-col justify-between rounded-2xl p-3 lg:aspect-[8/7] lg:p-2.5 ${cor}`}>
            <Star className="size-6" fill="currentColor" />
            <span className="space-y-1.5">
              <span className="block h-2 rounded-full bg-current" />
              <span className="block h-2 w-2/3 rounded-full bg-current opacity-40" />
            </span>
          </span>
        ))}
      </div>
    ),
  },
  desfazer: {
    quadro: "bg-carvao text-areia lg:col-span-2 lg:flex-row lg:items-center lg:gap-8 lg:*:flex-1",
    desenho: (
      <div className="rounded-2xl bg-areia px-5 text-carvao">
        <div className="flex justify-between gap-4 border-b border-restinga/20 py-3.5 lg:py-2.5">
          <span>
            Conta de <s>R$ 600</s>
          </span>
          <span className="font-semibold">Removida</span>
        </div>
        <div className="flex justify-between gap-4 py-3.5 lg:py-2.5">
          <span>Conta de R$ 60</span>
          <span className="font-semibold">+60 pontos</span>
        </div>
      </div>
    ),
  },
};

export function Recursos() {
  return (
    <>
      <ul className="mt-10 grid gap-4 lg:mt-6 lg:grid-cols-3">
        {RECURSOS.map((r) => {
          const { quadro, desenho } = DESENHOS[r.icone];
          return (
            <li key={r.titulo} className={`flex flex-col justify-between gap-8 rounded-3xl p-6 sm:p-8 lg:gap-4 lg:p-5 ${quadro}`}>
              <div>
                <h3 className="font-titulo text-2xl leading-tight lg:text-xl">{r.titulo}</h3>
                <p className="mt-2 max-w-md leading-relaxed lg:mt-1 lg:text-[0.9375rem] lg:leading-normal">{r.texto}</p>
              </div>
              <div aria-hidden>{desenho}</div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-col gap-4 lg:mt-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-sm">Ilustrações com dados de exemplo.</p>
        <Link
          href="/funcionalidades"
          className="inline-block min-h-11 py-2 font-semibold text-restinga underline underline-offset-4"
        >
          Ver todas as funcionalidades do cartão fidelidade <ArrowRight aria-hidden className="inline size-5" />
        </Link>
      </div>
    </>
  );
}
