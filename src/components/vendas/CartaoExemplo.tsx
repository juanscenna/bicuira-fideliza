import type { CSSProperties } from "react";
import { Check, Star } from "lucide-react";
import type { Tipo } from "./conteudo";

// Cartão ilustrativo da página de vendas: preenche uma vez ao aparecer e fica parado.
// Só CSS (classes venda-*, em globals.css): sem JavaScript ou com movimento reduzido, já aparece pronto.
export function CartaoExemplo({ tipo }: { tipo: Tipo }) {
  const { cores, cartao } = tipo;
  const proximo = cartao.modelo === "pontos" ? cartao.premios.find((p) => p.pontos > cartao.saldo) : undefined;
  const resumo =
    cartao.modelo === "selos"
      ? `${cartao.feitos} de ${cartao.total} selos; prêmio: ${cartao.premio}`
      : `${cartao.saldo} pontos; prêmios: ${cartao.premios.map((p) => `${p.nome} com ${p.pontos}`).join(", ")}`;

  return (
    <div
      role="img"
      aria-label={`Exemplo de cartão: ${tipo.casa}, ${resumo}`}
      className="flex min-h-[25rem] w-full flex-col rounded-[2rem] p-6 sm:p-7"
      style={{ background: cores.fundo, color: cores.texto }}
    >
      <p className="text-sm">Cartão fidelidade</p>
      <p className="font-display text-3xl leading-tight">{tipo.casa}</p>

      {cartao.modelo === "selos" ? (
        <>
          <ul className="mt-7 grid grid-cols-5 gap-2.5">
            {Array.from({ length: cartao.total }, (_, i) => (
              <li
                key={i}
                className="relative aspect-square rounded-full border-2 border-dashed"
                style={{ borderColor: `${cores.texto}66` }}
              >
                {i < cartao.feitos && (
                  <span
                    className="venda-selo absolute -inset-0.5 grid place-items-center rounded-full"
                    style={{
                      background: cores.destaque,
                      color: cores.sobreDestaque,
                      animationDelay: `${300 + i * 170}ms`,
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
              {cartao.total - cartao.feitos === 1 ? "Falta 1 selo" : `Faltam ${cartao.total - cartao.feitos} selos`} para
              ganhar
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
              style={{ color: cores.destaque, "--venda-n": cartao.saldo } as CSSProperties}
            />
            <span className="font-semibold">pontos</span>
          </p>
          {proximo && (
            <>
              <div className="mt-4 h-3 overflow-hidden rounded-full" style={{ background: `${cores.texto}33` }}>
                <div
                  className="venda-barra h-full rounded-full"
                  style={{ background: cores.destaque, width: `${(cartao.saldo / proximo.pontos) * 100}%` }}
                />
              </div>
              <p className="mt-2 text-sm">
                Faltam {proximo.pontos - cartao.saldo} para {proximo.nome.toLowerCase()}
              </p>
            </>
          )}
          <ul className="mt-auto pt-5">
            {cartao.premios.map((p) => {
              const liberado = p.pontos <= cartao.saldo;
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
                      style={{ background: cores.destaque, color: cores.sobreDestaque, animationDelay: "1300ms" }}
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
