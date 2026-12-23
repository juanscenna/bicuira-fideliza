"use client";

import { useState } from "react";
import { ArrowRight, CircleDollarSign, Star } from "lucide-react";
import { CartaoExemplo } from "./CartaoExemplo";
import { linkWhatsApp, noMeuNegocio, SEGMENTOS, type Modelo, type Segmento } from "./conteudo";
import { ICONES } from "./icones";

const MODELOS = [
  { id: "pontos", rotulo: "Pontos", icone: CircleDollarSign, regra: "Cada real da conta vira ponto." },
  { id: "selos", rotulo: "Selos", icone: Star, regra: "Cada visita vale um selo." },
] as const;

const OPCAO =
  "inline-flex cursor-pointer items-center justify-center font-semibold transition-colors duration-200 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-restinga";
const LIGADA = "bg-restinga text-areia";
const DESLIGADA = "bg-areia text-restinga hover:bg-restinga/15";

const teto = (s: Segmento, m: Modelo) =>
  m === "selos" ? s.selos.total : s.pontos.premios[s.pontos.premios.length - 1].pontos;
const inicio = (s: Segmento, m: Modelo) => (m === "selos" ? s.selos.feitos : s.pontos.saldo);

/** Cartão que a pessoa experimenta: escolhe o negócio e pontos ou selos, registra visitas e vê o prêmio liberar. Nada é gravado. */
export function Simulador() {
  const [id, setId] = useState(SEGMENTOS[0].id);
  const [modelo, setModelo] = useState<Modelo>("pontos");
  const atual = SEGMENTOS.find((s) => s.id === id)!;
  const chave = `${id}-${modelo}`;
  // o que a pessoa registrou vale só para o cartão que está na tela; trocou, volta ao começo
  const [registro, setRegistro] = useState({ chave, valor: inicio(atual, modelo), recado: "" });
  const { valor, recado } = registro.chave === chave ? registro : { valor: inicio(atual, modelo), recado: "" };

  const maximo = teto(atual, modelo);
  const completo = valor >= maximo;

  function registrar() {
    if (completo) {
      setRegistro({ chave, valor: 0, recado: "Cartão zerado. Pode começar de novo." });
      return;
    }
    const novo = Math.min(valor + (modelo === "selos" ? 1 : atual.pontos.conta), maximo);
    let aviso: string;
    if (modelo === "selos") {
      aviso = novo === maximo ? `Prêmio liberado: ${atual.selos.premio}.` : `Selo registrado: ${novo} de ${maximo}.`;
    } else {
      const liberou = atual.pontos.premios.findLast((p) => p.pontos > valor && p.pontos <= novo);
      aviso = liberou ? `Prêmio liberado: ${liberou.nome}.` : `Conta registrada: ${novo} pontos.`;
    }
    setRegistro({ chave, valor: novo, recado: aviso });
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <p id="previa" className="mb-3 font-titulo text-xl leading-tight text-restinga">
        Veja como fica no seu negócio
      </p>
      <div role="group" aria-labelledby="previa" className="grid grid-cols-3 gap-2">
        {SEGMENTOS.map((s) => {
          const Icone = ICONES[s.id];
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={id === s.id}
              onClick={() => setId(s.id)}
              className={`${OPCAO} min-h-16 flex-col gap-1 rounded-xl text-[0.8125rem] min-[360px]:text-sm ${id === s.id ? LIGADA : DESLIGADA}`}
            >
              <Icone aria-hidden className="size-5" />
              {s.curto}
            </button>
          );
        })}
      </div>
      <div role="group" aria-label="Como o cliente junta" className="mt-3 grid grid-cols-2 rounded-2xl bg-areia p-1">
        {MODELOS.map(({ id: m, rotulo, icone: Icone }) => (
          <button
            key={m}
            type="button"
            aria-pressed={modelo === m}
            onClick={() => setModelo(m)}
            className={`${OPCAO} min-h-12 gap-2 rounded-xl text-lg ${modelo === m ? LIGADA : DESLIGADA}`}
          >
            <Icone aria-hidden className="size-5" fill={m === "selos" && modelo === m ? "currentColor" : "none"} />
            {rotulo}
          </button>
        ))}
      </div>
      <p className="mt-2 mb-3 text-center font-semibold">{MODELOS.find((m) => m.id === modelo)!.regra}</p>
      {/* key: trocar de negócio ou de modelo refaz a animação de entrada */}
      <CartaoExemplo key={chave} segmento={atual} modelo={modelo} valor={valor} />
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
      <p role="status" className="my-1.5 min-h-5 text-center text-sm font-semibold">
        {recado}
      </p>
      <a
        href={linkWhatsApp(`Olá! Quero um cartão fidelidade de ${modelo} ${noMeuNegocio(atual)}. Como funciona o mês grátis?`)}
        target="_blank"
        rel="noopener"
        className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-restinga px-4 text-center text-lg leading-tight font-semibold text-areia transition-colors hover:bg-carvao"
      >
        Quero {noMeuNegocio(atual)}
        <ArrowRight aria-hidden className="size-5 shrink-0" />
      </a>
    </div>
  );
}
