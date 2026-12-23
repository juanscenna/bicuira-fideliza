"use client";

import { useState } from "react";
import { CartaoExemplo } from "./CartaoExemplo";
import { SEGMENTOS, type CartaoDeExemplo } from "./conteudo";

const teto = (c: CartaoDeExemplo) => (c.modelo === "selos" ? c.total : c.premios[c.premios.length - 1].pontos);
const inicio = (c: CartaoDeExemplo) => (c.modelo === "selos" ? c.feitos : c.saldo);

/** Cartão que a pessoa experimenta: registra visitas e vê o prêmio liberar. É ilustração, nada é gravado. */
export function Simulador({ segmento, comEscolha = false }: { segmento: string; comEscolha?: boolean }) {
  const [id, setId] = useState(segmento);
  const atual = SEGMENTOS.find((s) => s.id === id)!;
  const cartao = atual.cartao;
  const [valor, setValor] = useState(inicio(cartao));
  const [recado, setRecado] = useState("");

  const completo = valor >= teto(cartao);

  function registrar() {
    if (completo) {
      setValor(0);
      setRecado("Cartão zerado. Pode começar de novo.");
      return;
    }
    const passo = cartao.modelo === "selos" ? 1 : cartao.conta;
    const novo = Math.min(valor + passo, teto(cartao));
    setValor(novo);
    if (cartao.modelo === "selos") {
      setRecado(novo === cartao.total ? `Prêmio liberado: ${cartao.premio}.` : `Selo registrado: ${novo} de ${cartao.total}.`);
    } else {
      const liberou = cartao.premios.find((p) => p.pontos > valor && p.pontos <= novo);
      setRecado(liberou ? `Prêmio liberado: ${liberou.nome}.` : `Visita registrada: ${novo} pontos.`);
    }
  }

  function escolher(novoId: string) {
    setId(novoId);
    setValor(inicio(SEGMENTOS.find((s) => s.id === novoId)!.cartao));
    setRecado("");
  }

  return (
    <div className="mx-auto w-full max-w-md">
      {comEscolha && (
        <div className="mb-4">
          <label htmlFor="tipo-de-negocio" className="font-semibold">
            Qual é o seu negócio?
          </label>
          <select
            id="tipo-de-negocio"
            value={id}
            onChange={(e) => escolher(e.target.value)}
            className="mt-1.5 min-h-12 w-full cursor-pointer rounded-xl border-2 border-restinga bg-areia px-3 text-base font-semibold text-restinga"
          >
            {SEGMENTOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.rotulo}
              </option>
            ))}
          </select>
        </div>
      )}
      {/* key: trocar de negócio refaz a animação de entrada */}
      <CartaoExemplo key={id} segmento={atual} valor={valor} />
      <button
        type="button"
        onClick={registrar}
        className="mt-3 min-h-12 w-full cursor-pointer rounded-xl border-2 border-restinga px-5 font-semibold text-restinga transition-colors hover:bg-restinga hover:text-areia active:bg-carvao active:text-areia"
      >
        {completo
          ? "Entregar o prêmio e recomeçar"
          : cartao.modelo === "selos"
            ? "Experimente: dar um selo"
            : `Experimente: conta de R$ ${cartao.conta}`}
      </button>
      <p role="status" className="mt-2 min-h-6 text-sm font-semibold">
        {recado}
      </p>
      <p className="text-sm">Exemplo ilustrativo. O seu leva a sua logo, as suas cores e os seus prêmios.</p>
    </div>
  );
}
