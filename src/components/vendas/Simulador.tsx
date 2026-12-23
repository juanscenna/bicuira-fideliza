"use client";

import { useState } from "react";
import { ChevronDown, CircleDollarSign, Star } from "lucide-react";
import { CartaoExemplo } from "./CartaoExemplo";
import { SEGMENTOS, type Modelo, type Segmento } from "./conteudo";

const MODELOS = [
  { id: "pontos", rotulo: "Pontos", icone: CircleDollarSign, regra: "Cada real da conta vira ponto." },
  { id: "selos", rotulo: "Selos", icone: Star, regra: "Cada visita vale um selo." },
] as const;

const teto = (s: Segmento, m: Modelo) => (m === "selos" ? s.selos.total : s.pontos.premios[s.pontos.premios.length - 1].pontos);
const inicio = (s: Segmento, m: Modelo) => (m === "selos" ? s.selos.feitos : s.pontos.saldo);

/** Cartão que a pessoa experimenta: escolhe pontos ou selos, registra visitas e vê o prêmio liberar. Nada é gravado. */
export function Simulador({ segmento, comEscolha = false }: { segmento: string; comEscolha?: boolean }) {
  const [id, setId] = useState(segmento);
  const [modelo, setModelo] = useState<Modelo>("pontos");
  const atual = SEGMENTOS.find((s) => s.id === id)!;
  const [valor, setValor] = useState(inicio(atual, "pontos"));
  const [recado, setRecado] = useState("");

  const maximo = teto(atual, modelo);
  const completo = valor >= maximo;

  function mostrar(novoId: string, novoModelo: Modelo) {
    if (novoId === id && novoModelo === modelo) return;
    setId(novoId);
    setModelo(novoModelo);
    setValor(inicio(SEGMENTOS.find((s) => s.id === novoId)!, novoModelo));
    setRecado("");
  }

  function registrar() {
    if (completo) {
      setValor(0);
      setRecado("Cartão zerado. Pode começar de novo.");
      return;
    }
    const novo = Math.min(valor + (modelo === "selos" ? 1 : atual.pontos.conta), maximo);
    setValor(novo);
    if (modelo === "selos") {
      setRecado(novo === maximo ? `Prêmio liberado: ${atual.selos.premio}.` : `Selo registrado: ${novo} de ${maximo}.`);
    } else {
      const liberou = atual.pontos.premios.findLast((p) => p.pontos > valor && p.pontos <= novo);
      setRecado(liberou ? `Prêmio liberado: ${liberou.nome}.` : `Conta registrada: ${novo} pontos.`);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      {comEscolha && (
        <div className="mb-3 flex items-center gap-3">
          <label htmlFor="tipo-de-negocio" className="font-semibold">
            Seu negócio
          </label>
          <span className="relative flex-1">
            <select
              id="tipo-de-negocio"
              value={id}
              onChange={(e) => mostrar(e.target.value, modelo)}
              className="min-h-12 w-full cursor-pointer appearance-none rounded-xl border-2 border-restinga bg-areia pr-11 pl-4 text-base font-semibold text-restinga"
            >
              {SEGMENTOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.rotulo}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-restinga" />
          </span>
        </div>
      )}
      <div role="group" aria-label="Como o cliente junta" className="grid grid-cols-2 gap-2 rounded-2xl bg-restinga p-1.5">
        {MODELOS.map(({ id: m, rotulo, icone: Icone }) => (
          <button
            key={m}
            type="button"
            aria-pressed={modelo === m}
            onClick={() => mostrar(id, m)}
            className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl text-lg font-semibold transition-colors duration-200 focus-visible:outline-3 focus-visible:-outline-offset-5 focus-visible:outline-current ${
              modelo === m ? "bg-areia text-restinga" : "text-areia hover:bg-areia/15"
            }`}
          >
            <Icone aria-hidden className="size-5" fill={m === "selos" && modelo === m ? "currentColor" : "none"} />
            {rotulo}
          </button>
        ))}
      </div>
      <p className="mt-2 mb-3 text-center font-semibold">{MODELOS.find((m) => m.id === modelo)!.regra}</p>
      {/* key: trocar de negócio ou de modelo refaz a animação de entrada */}
      <CartaoExemplo key={`${id}-${modelo}`} segmento={atual} modelo={modelo} valor={valor} />
      <button
        type="button"
        onClick={registrar}
        className="mt-3 min-h-12 w-full cursor-pointer rounded-xl border-2 border-restinga px-5 font-semibold text-restinga transition-colors hover:bg-restinga hover:text-areia active:bg-carvao active:text-areia"
      >
        {completo
          ? "Entregar o prêmio e recomeçar"
          : modelo === "selos"
            ? "Experimente: dar um selo"
            : `Experimente: conta de R$ ${atual.pontos.conta}`}
      </button>
      <p role="status" className="mt-2 min-h-6 text-center text-sm font-semibold">
        {recado}
      </p>
    </div>
  );
}
