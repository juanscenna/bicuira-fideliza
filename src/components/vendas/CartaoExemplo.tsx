import type { CSSProperties } from "react";
import { Check, Star } from "lucide-react";
import type { Segmento } from "./conteudo";

// Cartão ilustrativo das páginas de vendas: preenche uma vez ao aparecer e fica parado.
// Só CSS (classes venda-*, em globals.css): sem JavaScript ou com movimento reduzido, já aparece pronto.
/** `valor`: selos ou pontos que o cartão mostra agora */
export function CartaoExemplo({ segmento, valor }: { segmento: Segmento; valor: number }) {
  const { cores, cartao } = segmento;
  // o que já estava no cartão ao abrir entra em sequência; o que a pessoa acrescenta aparece na hora
  const inicial = cartao.modelo === "selos" ? cartao.feitos : cartao.saldo;
  const proximo = cartao.modelo === "pontos" ? cartao.premios.find((p) => p.pontos > valor) : undefined;
  const resumo =
    cartao.modelo === "selos"
      ? `${valor} de ${cartao.total} selos; prêmio: ${cartao.premio}`
      : `${valor} pontos; prêmios: ${cartao.premios.map((p) => `${p.nome} com ${p.pontos}`).join(", ")}`;

  return (
    <div
      role="img"
      aria-label={`Exemplo de cartão: ${segmento.casa}, ${resumo}`}
      className="flex min-h-[25rem] w-full flex-col rounded-[2rem] p-6 sm:p-7"
      style={{ background: cores.fundo, color: cores.texto }}
    >
      <p className="text-sm">Cartão fidelidade</p>
      <p className="font-display text-3xl leading-tight">{segmento.casa}</p>

      {cartao.modelo === "selos" ? (
        <>
          <ul className="mt-7 grid grid-cols-5 gap-2.5">
            {Array.from({ length: cartao.total }, (_, i) => (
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
                      animationDelay: i < inicial ? `${300 + i * 130}ms` : "0ms",
                    }}
                  >
                    <Star className="size-1/2" fill="currentColor" />
                  </span>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-6">
            <p>
              {valor === cartao.total
                ? "Prêmio liberado"
                : cartao.total - valor === 1
                  ? "Falta 1 selo para ganhar"
                  : `Faltam ${cartao.total - valor} selos para ganhar`}
            </p>
            <p className="font-display text-3xl leading-tight" style={{ color: cores.destaque }}>
              {cartao.premio}
            </p>
          </div>
        </>
      ) : (
        <>
          <p className="mt-5 flex items-baseline gap-2">
            <span
              className="venda-saldo font-display text-7xl leading-none tabular-nums"
              style={{ color: cores.destaque, "--venda-n": valor } as CSSProperties}
            />
            <span className="font-semibold">pontos</span>
          </p>
                        <div className="mt-4 h-3 overflow-hidden rounded-full" style={{ background: `${cores.texto}33` }}>
                <div
                  className="venda-barra h-full origin-left rounded-full"
                  style={{ background: cores.destaque, transform: `scaleX(${proximo ? valor / proximo.pontos : 1})` }}
                />
              </div>
              <p className="mt-2 text-sm">
                {proximo ? `Faltam ${proximo.pontos - valor} para ${proximo.nome.toLowerCase()}` : "Todos os prêmios liberados"}
              </p>
          <ul className="mt-auto pt-5">
            {cartao.premios.map((p) => {
              const liberado = p.pontos <= valor;
              return (
                <li
                  key={p.pontos}
                  className="flex min-h-11 items-center gap-3 border-t"
                  style={{ borderColor: `${cores.texto}33` }}
                >
                  <span className="w-12 font-semibold tabular-nums">{p.pontos}</span>
                  <span className="flex-1">{p.nome}</span>
                  {liberado && (
                    <span
                      className="venda-selo grid size-7 place-items-center rounded-full"
                      style={{ background: cores.destaque, color: cores.sobreDestaque, animationDelay: p.pontos <= inicial ? "1300ms" : "0ms" }}
                    >
                      <Check className="size-4" strokeWidth={3} />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
