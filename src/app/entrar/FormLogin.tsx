"use client";

import { useActionState } from "react";
import { CampoSenha } from "@/components/conta/CampoSenha";
import { Botao } from "@/components/ui/Botao";
import { Campo } from "@/components/ui/Campo";
import { entrar, type EstadoLogin } from "./acoes";

export function FormLogin({ volta, avisoInicial }: { volta?: string; avisoInicial?: string }) {
  const [estado, acao, enviando] = useActionState<EstadoLogin, FormData>(entrar, {});
  const erro = estado.erro ?? avisoInicial;

  return (
    <form action={acao} className="flex flex-col gap-5">
      <input type="hidden" name="volta" value={volta ?? ""} />
      <Campo
        id="email"
        name="email"
        type="email"
        rotulo="E-mail"
        autoComplete="username"
        inputMode="email"
        required
        defaultValue={estado.email}
      />
      <CampoSenha />
      {erro ? (
        <p role="alert" className="rounded-xl border-2 border-sol bg-white px-4 py-3 font-medium">
          {erro}
        </p>
      ) : null}
      <Botao type="submit" grande disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </Botao>
    </form>
  );
}
