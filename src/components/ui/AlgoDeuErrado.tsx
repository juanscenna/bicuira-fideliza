"use client";

import { useEffect } from "react";
import { Botao } from "./Botao";

/** Tela de erro inesperado: diz o que fazer, sem código técnico. O detalhe fica no registro do navegador. */
export function AlgoDeuErrado({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-start gap-4 px-5 py-16">
      <h1 className="font-display text-4xl text-restinga">Não deu para abrir</h1>
      <p className="text-lg">Confira a internet e tente de novo. Se continuar, espere um minuto e abra outra vez.</p>
      <Botao grande onClick={() => retry()}>
        Tentar de novo
      </Botao>
    </div>
  );
}
