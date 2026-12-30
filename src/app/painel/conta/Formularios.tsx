"use client";

import { useState } from "react";
import { Cadeado } from "@/components/editor/pecas";
import { CampoSenha } from "@/components/conta/CampoSenha";
import { Botao } from "@/components/ui/Botao";
import { Campo } from "@/components/ui/Campo";
import { FormAcao } from "@/components/ui/FormAcao";
import { apagarConta, salvarCasa } from "./acoes";

/** pousadas: ligado/desligado, "preso" = de outro plano, null = quem liga é a Bicuíra (acordo antigo) */
export function FormDados({ nome, nomePreso, contato, pousadas }: { nome: string; nomePreso: boolean; contato: string; pousadas: boolean | "preso" | null }) {
  return (
    <FormAcao acao={salvarCasa}>
      {(estado, enviando) => (
        <>
          {nomePreso ? null : <Campo id="nome" name="nome" rotulo="Nome da casa" maxLength={80} defaultValue={nome} erro={estado.erros?.nome} ajuda="Muda na página, no cartão e nos cartões já salvos. O endereço continua o mesmo." />}
          <Campo id="contato" name="contato" rotulo="Contato para os clientes" maxLength={120} defaultValue={contato} erro={estado.erros?.contato} ajuda="E-mail ou WhatsApp. Aparece na política de privacidade do cartão." />
          {pousadas === null ? null : (
            <div>
              <label className="flex min-h-11 items-start gap-3">
                <input type="checkbox" name="pousadas" defaultChecked={pousadas === true} disabled={pousadas === "preso"} className="mt-0.5 size-6 shrink-0 accent-restinga" />
                <span><strong className="text-restinga">Pousadas parceiras</strong><br />A pousada indica hóspedes e recebe uma parte do que eles gastam.</span>
              </label>
              {pousadas === "preso" ? <Cadeado plano="profissional" /> : null}
            </div>
          )}
          <Botao type="submit" disabled={enviando} className="self-start">{enviando ? "Salvando…" : "Salvar"}</Botao>
        </>
      )}
    </FormAcao>
  );
}

export function FormApagarConta() {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <p>Apaga a casa, os clientes e os cartões deles. Não dá para desfazer. Baixe a lista antes, se quiser guardar.</p>
      {aberto ? (
        <FormAcao acao={apagarConta} className="rounded-2xl border-2 border-sol bg-white p-5">
          {(estado, enviando) => (
            <>
              <Campo id="confirmacao" name="confirmacao" rotulo="Digite APAGAR para confirmar" autoComplete="off" autoCapitalize="characters" erro={estado.erros?.confirmacao} />
              <CampoSenha erro={estado.erros?.senha} />
              <div className="flex flex-wrap gap-3">
                <Botao type="submit" variante="secundario" disabled={enviando}>{enviando ? "Apagando…" : "Apagar de vez"}</Botao>
                <Botao type="button" variante="texto" onClick={() => setAberto(false)}>Cancelar</Botao>
              </div>
            </>
          )}
        </FormAcao>
      ) : (
        <Botao type="button" variante="secundario" className="self-start" onClick={() => setAberto(true)}>Apagar a conta</Botao>
      )}
    </>
  );
}
