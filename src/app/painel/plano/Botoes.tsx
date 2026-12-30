"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import type { PlanoSaas } from "@/temas/editavel/visual";
import { descerPlano, ficarNoPlano } from "./acoes";

const FALHA = "Não foi possível agora. Tente de novo.";

export function BotaoDescer({ plano, nome, em, pagando }: { plano: PlanoSaas; nome: string; em: string; pagando: boolean }) {
  const [perguntando, setPerguntando] = useState(false);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();
  if (!perguntando) return <Botao type="button" variante="secundario" onClick={() => setPerguntando(true)}>Passar para o {nome}</Botao>;
  return (
    <div className="flex flex-col gap-3">
      <p>{pagando && plano === "gratis" ? "A mensalidade para de ser cobrada. " : ""}A troca vale a partir de {em}. Até lá, tudo continua igual.</p>
      <Botao type="button" disabled={pendente} onClick={() => iniciar(async () => setErro(!(await descerPlano(plano))))}>{pendente ? "Marcando…" : "Confirmar a troca"}</Botao>
      <Botao type="button" variante="secundario" onClick={() => setPerguntando(false)}>Voltar</Botao>
      {erro ? <p role="alert" className="font-medium">{FALHA}</p> : null}
    </div>
  );
}

export function BotaoFicar({ plano }: { plano: string }) {
  const [pendente, iniciar] = useTransition();
  return <Botao type="button" disabled={pendente} onClick={() => iniciar(async () => void (await ficarNoPlano()))}>{pendente ? "Salvando…" : `Ficar no ${plano}`}</Botao>;
}
