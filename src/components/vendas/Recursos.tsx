import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RECURSOS } from "./conteudo";

// Quadros de recursos da página inicial. Os desenhos são ilustração, com nomes e valores inventados.

const CLIENTES = [
  { nome: "Ana", visitas: "6 visitas", situacao: "Voltou hoje", sumiu: false },
  { nome: "Carlos", visitas: "3 visitas", situacao: "Voltou ontem", sumiu: false },
  { nome: "Júlia", visitas: "4 visitas", situacao: "Há 45 dias", sumiu: true },
];

// Um desenho só (a lista de clientes) e os quatro recursos em texto simples.
export function Recursos() {
  return (
    <div className="mt-8 grid gap-10 sm:mt-10 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-20">
      <div>
        <div aria-hidden className="rounded-3xl bg-restinga p-5 sm:p-8">
          <div className="rounded-2xl bg-areia px-5 text-carvao">
            {CLIENTES.map((c) => (
              <div key={c.nome} className="flex items-center gap-3 border-b border-restinga/20 py-3.5 last:border-0">
                <span className="flex-1 leading-tight">
                  <span className="block font-semibold">{c.nome}</span>
                  <span className="text-sm">{c.visitas}</span>
                </span>
                <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${c.sumiu ? "border-2 border-carvao/50" : "bg-lima"}`}>
                  {c.situacao}
                </span>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-sm">Ilustração com dados de exemplo.</p>
      </div>
      <div>
        <ul className="grid gap-6 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-8">
          {RECURSOS.map((r) => (
            <li key={r.titulo}>
              <h3 className="font-titulo text-xl leading-tight text-restinga">{r.titulo}</h3>
              <p className="mt-2 leading-relaxed">{r.texto}</p>
            </li>
          ))}
        </ul>
        <Link href="/funcionalidades" className="mt-6 inline-block min-h-11 py-2 font-semibold text-restinga underline underline-offset-4">
          Ver todas as funcionalidades <ArrowRight aria-hidden className="inline size-5" />
        </Link>
      </div>
    </div>
  );
}
