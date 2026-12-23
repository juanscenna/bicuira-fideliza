"use client";

import { useEffect, useState } from "react";
import { FRASE_FINAL, SEGMENTOS } from "./conteudo";

const LETRA = 65;
const APAGAR = 30;
const LER = 850; // tempo com a palavra pronta na tela
const PALAVRAS = [...SEGMENTOS.map((s) => s.palavra), FRASE_FINAL];
const FIM = PALAVRAS.length - 1;

/** Título da página: escreve e apaga cada tipo de negócio uma única vez e para na frase que vale para todos. */
export function TituloDigitado() {
  const [{ indice, letras }, setTexto] = useState({ indice: 0, letras: PALAVRAS[0].length });
  const pronto = indice === FIM && letras === FRASE_FINAL.length;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    let n = PALAVRAS[0].length;
    let apagando = true;
    let espera: ReturnType<typeof setTimeout>;
    const passo = () => {
      n += apagando ? -1 : 1;
      if (n === 0) {
        apagando = false;
        i++;
      }
      setTexto({ indice: i, letras: n });
      const inteira = !apagando && n === PALAVRAS[i].length;
      if (inteira && i === FIM) return;
      if (inteira) apagando = true;
      espera = setTimeout(passo, inteira ? LER : apagando ? APAGAR : LETRA);
    };
    espera = setTimeout(passo, LER * 1.5);
    return () => clearTimeout(espera);
  }, []);

  return (
    <h1 className="font-titulo text-[clamp(2rem,9.6vw,4rem)] leading-[1.03] text-restinga lg:text-[clamp(3rem,4.6vw,4rem)]">
      Cartão fidelidade digital para{" "}
      <span className="sr-only">{`${PALAVRAS.slice(0, FIM).join(", ")} e ${FRASE_FINAL}`}</span>
      {/* altura fixa: a página não pula enquanto a palavra muda */}
      <span aria-hidden className="mt-[0.14em] flex h-[1.3em] items-center">
        {/* a palavra entra por CSS para o título não ficar com ela repetida no texto da página */}
        <span
          data-palavra={PALAVRAS[indice].slice(0, letras)}
          data-final={FRASE_FINAL}
          className="inline-flex h-full items-center rounded-[0.22em] bg-restinga px-[0.22em] whitespace-pre text-lima before:content-[attr(data-palavra)] motion-reduce:before:content-[attr(data-final)]"
        >
          {!pronto && <span className="ml-[0.06em] h-[0.85em] w-[0.07em] bg-lima motion-reduce:hidden" />}
        </span>
      </span>
    </h1>
  );
}
