"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SEGMENTOS } from "./conteudo";
import { Simulador } from "./Simulador";

const LETRA = 85;
const APAGAR = 45;
const LER = 2600; // tempo com a palavra pronta na tela
const LISTA = SEGMENTOS.map((s) => s.palavra);

/** Topo da página: o título escreve e apaga cada tipo de negócio, e o cartão de exemplo acompanha. */
export function Abertura({ children }: { children: ReactNode }) {
  const [indice, setIndice] = useState(0);
  const [letras, setLetras] = useState(LISTA[0].length);
  const [parado, setParado] = useState(false);

  useEffect(() => {
    if (parado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = indice;
    let n = letras;
    let apagando = false;
    let espera: ReturnType<typeof setTimeout>;
    const passo = () => {
      if (!apagando && n === LISTA[i].length) {
        apagando = true;
      } else if (apagando && n === 0) {
        apagando = false;
        i = (i + 1) % LISTA.length;
        setIndice(i);
      }
      n += apagando ? -1 : 1;
      setLetras(n);
      espera = setTimeout(passo, !apagando && n === LISTA[i].length ? LER : apagando ? APAGAR : LETRA);
    };
    espera = setTimeout(passo, LER);
    return () => clearTimeout(espera);
    // só recomeça ao pausar e continuar; o andamento fica nas variáveis de dentro
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parado]);

  function parar(novo = indice) {
    setParado(true);
    setIndice(novo);
    setLetras(LISTA[novo].length);
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-16">
      <div>
        <h1 className="font-titulo text-[clamp(2.2rem,9.2vw,4rem)] leading-[1.03] text-restinga">
          Cartão fidelidade digital para{" "}
          <span className="sr-only">{`${LISTA.slice(0, -1).join(", ")} e ${LISTA[LISTA.length - 1]}`}</span>
          {/* altura fixa: a página não pula enquanto a palavra muda */}
          <span aria-hidden className="mt-[0.12em] flex h-[1.3em] items-center">
            {/* a palavra entra por CSS para o título não ficar com ela repetida no texto da página */}
            <span
              data-palavra={LISTA[indice].slice(0, letras)}
              className="inline-flex h-full items-center rounded-[0.22em] bg-restinga px-[0.22em] whitespace-pre text-lima before:content-[attr(data-palavra)]"
            >
              <span className={`ml-[0.06em] h-[0.85em] w-[0.07em] bg-lima ${parado ? "invisible" : "motion-reduce:invisible"}`} />
            </span>
          </span>
        </h1>
        {children}
      </div>
      <Simulador
        id={SEGMENTOS[indice].id}
        parado={parado}
        aoEscolher={(id) => parar(SEGMENTOS.findIndex((s) => s.id === id))}
        aoMexer={() => parar()}
        aoContinuar={() => setParado(false)}
      />
    </div>
  );
}
