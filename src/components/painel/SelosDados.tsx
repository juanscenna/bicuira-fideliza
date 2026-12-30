import { formatarPercentual, formatarReais, percentualDe } from "@/lib/dominio/dinheiro";

// "Selos dados" por mês: base da cobrança (valor fixo + valor por selo). Usado no painel do dono e no admin.
// Regra do que conta: supabase/migrations/20261108001500_selos_dados.sql e docs/DECISOES.md.

export type SelosMes = { mes: string; selos: number };

const nomeMes = (mes: string) =>
  new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mes}T12:00:00Z`));

/** Mês curto para as tabelas, sem quebrar linha no celular: "Nov 2026" */
const mesCurto = (mes: string) => {
  const d = new Date(`${mes}T12:00:00Z`);
  const nome = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(d).replace(".", "");
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} ${d.getUTCFullYear()}`;
};

/** Tira do fim da lista os meses de antes do programa começar (todos zerados). */
function desdeOInicio<T>(meses: T[], temDado: (m: T) => boolean) {
  return meses.slice(0, meses.findLastIndex(temDado) + 1);
}

export function SelosDados({ meses, explicacao }: { meses: SelosMes[]; explicacao: string }) {
  const [atual, ...resto] = meses;
  const anteriores = desdeOInicio(resto, (m) => m.selos !== 0);
  if (!atual) return null;
  return (
    <section aria-labelledby="titulo-selos-dados" className="flex flex-col gap-4 rounded-2xl bg-white p-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-selos-dados" className="font-display text-2xl text-restinga">
            Selos dados
          </h2>
          <p className="text-sm text-carvao/80">{explicacao}</p>
        </div>
        <p className="flex flex-col items-start gap-1">
          <span className="font-display text-5xl leading-none text-carvao tabular-nums">{atual.selos}</span>
          <span className="text-sm font-semibold text-restinga first-letter:uppercase">{nomeMes(atual.mes)} (até agora)</span>
        </p>
      </div>
      {anteriores.length ? (
        <table className="w-full text-left">
          <caption className="sr-only">Selos dados nos meses anteriores</caption>
          <thead>
            <tr className="border-b border-carvao/10 text-sm text-carvao/80">
              <th scope="col" className="py-2 font-semibold">Mês</th>
              <th scope="col" className="py-2 text-right font-semibold">Selos dados</th>
            </tr>
          </thead>
          <tbody>
            {anteriores.map((m) => (
              <tr key={m.mes} className="border-b border-carvao/5 last:border-0">
                <th scope="row" className="py-2 font-normal whitespace-nowrap">
                  <abbr title={nomeMes(m.mes)} className="no-underline">{mesCurto(m.mes)}</abbr>
                </th>
                <td className="py-2 text-right font-semibold tabular-nums">{m.selos}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

export type ConsumoMes = { mes: string; visitas: number; gasto_centavos: number | string };

/**
 * Pontos (e cashback): consumo registrado no cartão por mês, em destaque, e o percentual da Bicuíra
 * em letra pequena. Base da cobrança variável. Usado no painel do dono e no admin.
 */
export function ConsumoDados({ meses, percentual, explicacao }: { meses: ConsumoMes[]; percentual: number; explicacao: string }) {
  const [atual, ...resto] = meses;
  const anteriores = desdeOInicio(resto, (m) => m.visitas > 0 || Number(m.gasto_centavos) > 0);
  if (!atual) return null;
  const rotuloPct = formatarPercentual(percentual);
  const gasto = (m: ConsumoMes) => Number(m.gasto_centavos);
  return (
    <section aria-labelledby="titulo-consumo" className="flex flex-col gap-4 rounded-2xl bg-white p-5">
      <div className="flex flex-col gap-1">
        <h2 id="titulo-consumo" className="font-display text-2xl text-restinga">
          Consumo no cartão
        </h2>
        <p className="text-sm text-carvao/80">{explicacao}</p>
      </div>
      <p className="flex flex-col items-start gap-1">
        <span className="font-display text-4xl leading-none text-carvao tabular-nums sm:text-6xl">{formatarReais(gasto(atual))}</span>
        <span className="text-sm font-semibold text-restinga first-letter:uppercase">
          {nomeMes(atual.mes)} (até agora) · {atual.visitas} {atual.visitas === 1 ? "visita" : "visitas"}
        </span>
      </p>
      <p className="border-t border-carvao/10 pt-3 text-sm text-carvao/80">
        Bicuíra Fideliza ({rotuloPct} do consumo):{" "}
        <strong className="font-semibold text-carvao tabular-nums">{formatarReais(percentualDe(gasto(atual), percentual))}</strong>
      </p>
      {anteriores.length ? (
        <table className="w-full text-left">
          <caption className="sr-only">Consumo no cartão nos meses anteriores</caption>
          <thead>
            <tr className="border-b border-carvao/10 text-sm text-carvao/80">
              <th scope="col" className="py-2 font-semibold">Mês</th>
              <th scope="col" className="py-2 pl-3 text-right font-semibold">Consumo</th>
              <th scope="col" className="py-2 pl-3 text-right font-semibold">{rotuloPct}</th>
            </tr>
          </thead>
          <tbody>
            {anteriores.map((m) => (
              <tr key={m.mes} className="border-b border-carvao/5 last:border-0">
                <th scope="row" className="py-2 font-normal whitespace-nowrap">
                  <abbr title={nomeMes(m.mes)} className="no-underline">{mesCurto(m.mes)}</abbr>
                </th>
                <td className="py-2 pl-3 text-right font-semibold whitespace-nowrap tabular-nums">{formatarReais(gasto(m))}</td>
                <td className="py-2 pl-3 text-right text-sm whitespace-nowrap text-carvao/80 tabular-nums">
                  {formatarReais(percentualDe(gasto(m), percentual))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
