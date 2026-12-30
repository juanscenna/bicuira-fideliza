import Link from "next/link";
import { ArrowRight, Send } from "lucide-react";
import { RECURSOS } from "./conteudo";

// Os nomes dos números são os mesmos de /painel/metricas; os valores são inventados (38 de 90 clientes = 42%).
const NUMEROS = [
  { rotulo: "Clientes que retornaram", valor: "38" },
  { rotulo: "Ticket médio (retorno)", valor: "R$\u00a074" },
];

// Um desenho só (o painel de métricas com o convite para chamar quem sumiu) e os recursos em texto simples.
export function Recursos({ aberto }: { aberto: boolean }) {
  return (
    <div className="mt-8 grid gap-10 sm:mt-10 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-20">
      <div>
        <div aria-hidden className="rounded-3xl bg-restinga p-6 text-areia sm:p-8">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-semibold">Taxa de retorno</span>
            <span className="text-sm">30 dias</span>
          </div>
          <p className="mt-1 font-titulo text-6xl leading-none text-lima">42%</p>
          <div className="mt-4 h-2.5 rounded-full bg-areia/20">
            <div className="h-full w-[42%] rounded-full bg-lima" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-5 border-t border-areia/25 pt-4">
            {NUMEROS.map((n) => (
              <div key={n.rotulo} className="flex flex-col justify-between gap-1">
                <span className="text-sm leading-snug">{n.rotulo}</span>
                <span className="font-titulo text-2xl">{n.valor}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl bg-areia p-4 text-carvao">
            <span className="leading-tight">
              <span className="block font-semibold">12 clientes sumidos</span>
              <span className="text-sm">Há 30 dias sem vir</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-lima px-3 py-2.5 text-sm font-semibold">
              <Send className="size-4" />
              Chamar de volta
            </span>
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
        {aberto ? <p className="mt-6 text-sm">Métricas completas e mensagens fazem parte do Profissional.</p> : null}
        <Link href="/funcionalidades" className="mt-6 inline-block min-h-11 py-2 font-semibold text-restinga underline underline-offset-4">
          Ver todas as funcionalidades <ArrowRight aria-hidden className="inline size-5" />
        </Link>
      </div>
    </div>
  );
}
