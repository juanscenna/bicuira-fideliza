import type { CSSProperties } from "react";
import { Check, Star } from "lucide-react";
import type { Modelo, Segmento } from "./conteudo";

// Cartão ilustrativo das páginas de vendas: preenche uma vez ao aparecer e fica parado.
// Só CSS (classes venda-*, em globals.css): sem JavaScript ou com movimento reduzido, já aparece pronto.
/** `valor`: selos ou pontos que o cartão mostra agora */
export function CartaoExemplo({ segmento, modelo, valor }: { segmento: Segmento; modelo: Modelo; valor: number }) {
  const { cores, casa, pontos, selos } = segmento;
  const resumo =
    modelo === "selos"
      ? `${valor} de ${selos.total} selos; prêmio: ${selos.premio}`
      : `${valor} pontos; prêmios: ${pontos.premios.map((p) => `${p.nome} com ${p.pontos}`).join(", ")}`;

  return (
    <div
      role="img"
      aria-label={`Exemplo de cartão: ${casa}, ${resumo}`}
      className="flex min-h-[24rem] w-full flex-col rounded-[2rem] p-6 sm:p-7 lg:min-h-[18.5rem] lg:rounded-3xl lg:px-6 lg:py-4"
      style={{ background: cores.fundo, color: cores.texto }}
    >
      <p className="text-sm">Cartão fidelidade (exemplo)</p>
      <p className="font-titulo text-2xl leading-tight lg:text-xl">{casa}</p>
      {modelo === "selos" ? <Selos segmento={segmento} valor={valor} /> : <Pontos segmento={segmento} valor={valor} />}
    </div>
  );
}

function Selos({ segmento: { cores, selos }, valor }: { segmento: Segmento; valor: number }) {
  const faltam = selos.total - valor;
  return (
    <>
      <ul className={`my-auto grid gap-2.5 ${selos.total === 8 ? "grid-cols-4 px-6 lg:px-16" : "grid-cols-5 lg:px-6"}`}>
        {Array.from({ length: selos.total }, (_, i) => (
          <li
            key={i}
            className="relative aspect-square rounded-full border-2 border-dashed"
            style={{ borderColor: `${cores.texto}66` }}
          >
            {i < valor && (
              <span
                className="venda-selo absolute -inset-0.5 grid place-items-center rounded-full"
                style={{
                  background: cores.destaque,
                  color: cores.sobreDestaque,
                  // o que já estava no cartão entra em sequência; o que a pessoa acrescenta aparece na hora
                  animationDelay: i < selos.feitos ? `${150 + i * 70}ms` : "0ms",
                }}
              >
                <Star className="size-1/2" fill="currentColor" />
              </span>
            )}
          </li>
        ))}
      </ul>
      <div>
        <p>
          {faltam === 0 ? "Prêmio liberado" : faltam === 1 ? "Falta 1 selo para ganhar" : `Faltam ${faltam} selos para ganhar`}
        </p>
        <p className="font-titulo text-2xl leading-tight" style={{ color: cores.destaque }}>
          {selos.premio}
        </p>
      </div>
    </>
  );
}

function Pontos({ segmento: { cores, pontos }, valor }: { segmento: Segmento; valor: number }) {
  const proximo = pontos.premios.find((p) => p.pontos > valor);
  return (
    <>
      <p className="mt-5 flex items-baseline lg:mt-3 gap-2">
        <span
          className="venda-saldo font-titulo text-6xl leading-none lg:text-5xl tabular-nums"
          style={{ color: cores.destaque, "--venda-n": valor } as CSSProperties}
        />
        <span className="font-semibold">pontos</span>
      </p>
      <div className="mt-4 h-3 overflow-hidden lg:mt-3 lg:h-2.5 rounded-full" style={{ background: `${cores.texto}33` }}>
        <div
          className="venda-barra h-full origin-left rounded-full"
          style={{ background: cores.destaque, transform: `scaleX(${proximo ? valor / proximo.pontos : 1})` }}
        />
      </div>
      <p className="mt-2 text-sm">
        {proximo ? `Faltam ${proximo.pontos - valor} para ${proximo.nome.toLowerCase()}` : "Todos os prêmios liberados"}
      </p>
      <ul className="mt-auto pt-5 lg:pt-3">
        {pontos.premios.map((p) => (
          <li key={p.pontos} className="flex min-h-11 items-center gap-3 border-t lg:min-h-8 lg:text-[0.9375rem]" style={{ borderColor: `${cores.texto}33` }}>
            <span className="w-12 font-semibold tabular-nums">{p.pontos}</span>
            <span className="flex-1">{p.nome}</span>
            {p.pontos <= valor && (
              <span
                className="venda-selo grid size-7 place-items-center lg:size-6 rounded-full"
                style={{
                  background: cores.destaque,
                  color: cores.sobreDestaque,
                  animationDelay: p.pontos <= pontos.saldo ? "700ms" : "0ms",
                }}
              >
                <Check className="size-4" strokeWidth={3} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
