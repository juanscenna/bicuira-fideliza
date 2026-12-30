import Link from "next/link";

export type Indicador = { rotulo: string; explicacao: string; valor: string };

/** Números em linhas: o valor nunca vaza do bloco, por maior que seja, e dá para comparar de cima a baixo. */
export function Indicadores({ itens }: { itens: Indicador[] }) {
  return (
    <dl className="flex flex-col divide-y divide-carvao/10 rounded-2xl bg-white px-5">
      {itens.map((i) => (
        <div key={i.rotulo} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5 py-4">
          <dt className="font-semibold text-restinga">{i.rotulo}</dt>
          <dd className="text-right text-xl font-semibold whitespace-nowrap tabular-nums sm:text-2xl">{i.valor}</dd>
          <dd className="col-span-2 max-w-[60ch] text-sm text-carvao/80">{i.explicacao}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Escolha única em botões lado a lado (período, público). No celular ocupa a linha toda, sem cortar. */
export function Segmentado<K extends string>({
  rotulo,
  itens,
  atual,
  href,
}: {
  rotulo: string;
  itens: Record<K, string>;
  atual: K;
  href: (k: K) => string;
}) {
  return (
    <nav aria-label={rotulo} className="flex w-full rounded-2xl bg-white p-1 sm:w-auto sm:self-start">
      {(Object.keys(itens) as K[]).map((k) => (
        <Link
          key={k}
          href={href(k)}
          aria-current={atual === k ? "true" : undefined}
          className={`toque flex min-h-11 flex-1 items-center justify-center rounded-xl px-2 text-sm font-semibold whitespace-nowrap sm:flex-none sm:px-4 ${
            atual === k ? "bg-restinga text-areia" : "text-restinga"
          }`}
        >
          {itens[k]}
        </Link>
      ))}
    </nav>
  );
}
