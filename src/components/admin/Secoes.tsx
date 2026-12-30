"use client";

import { useState } from "react";
import { Botao } from "@/components/ui/Botao";
import { Campo } from "@/components/ui/Campo";
import { PLANOS } from "@/lib/dominio/planos";
import { NOME_PLANO } from "@/temas/editavel/visual";
import { FormAcao } from "@/components/ui/FormAcao";
import type { EstadoForm } from "@/app/admin/acoes";

type Acao = (anterior: EstadoForm, form: FormData) => Promise<EstadoForm>;

export function FormCriarDono({ acao }: { acao: Acao }) {
  return (
    <FormAcao acao={acao}>
      {(estado, enviando) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo id="dono-email" name="email" type="email" rotulo="E-mail do dono" autoComplete="off" erro={estado.erros?.email} />
            <Campo
              id="dono-senha"
              name="senha"
              type="text"
              rotulo="Senha inicial"
              autoComplete="new-password"
              ajuda="Mínimo de 8 caracteres. Passe ao dono pessoalmente."
              erro={estado.erros?.senha}
            />
          </div>
          <Botao type="submit" variante="secundario" disabled={enviando} className="self-start">
            {enviando ? "Criando…" : "Criar login do dono"}
          </Botao>
        </>
      )}
    </FormAcao>
  );
}

export function FormRedefinirSenha({ acao, email }: { acao: Acao; email: string }) {
  return (
    <FormAcao acao={acao}>
      {(estado, enviando) => (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Campo
              id={`senha-${email.replace(/[^a-z0-9]/gi, "-")}`}
              name="senha"
              type="text"
              rotulo={`Nova senha para ${email}`}
              autoComplete="new-password"
              erro={estado.erros?.senha}
            />
          </div>
          <Botao type="submit" variante="secundario" disabled={enviando}>
            {enviando ? "Salvando…" : "Redefinir senha"}
          </Botao>
        </div>
      )}
    </FormAcao>
  );
}

/** Remove o login do dono (com confirmação digitada). */
export function FormRemoverDono({ acao, email }: { acao: Acao; email: string }) {
  const id = `remover-${email.replace(/[^a-z0-9]/gi, "-")}`;
  return (
    <FormAcao acao={acao}>
      {(estado, enviando) => (
        <div className="flex flex-col gap-3 rounded-xl border-2 border-carvao/15 p-4">
          <p className="text-sm">
            Remover este login apaga só o acesso de <strong>{email}</strong>. Clientes, cartões e histórico continuam. Depois você pode criar outro
            login.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Campo id={id} name="confirmacao" rotulo="Digite REMOVER para confirmar" autoComplete="off" autoCapitalize="characters" erro={estado.erros?.confirmacao} />
            </div>
            <Botao type="submit" variante="secundario" disabled={enviando}>
              {enviando ? "Removendo…" : "Remover login"}
            </Botao>
          </div>
        </div>
      )}
    </FormAcao>
  );
}

export function FormAnonimizar({ acao }: { acao: Acao }) {
  return (
    <FormAcao acao={acao}>
      {(estado, enviando) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              id="anon-busca"
              name="busca"
              rotulo="Código do cartão ou telefone"
              autoComplete="off"
              erro={estado.erros?.busca}
            />
            <Campo
              id="anon-confirmacao"
              name="confirmacao"
              rotulo="Digite APAGAR para confirmar"
              autoComplete="off"
              autoCapitalize="characters"
              erro={estado.erros?.confirmacao}
            />
          </div>
          <Botao type="submit" variante="secundario" disabled={enviando} className="self-start">
            {enviando ? "Apagando…" : "Apagar dados do cliente"}
          </Botao>
        </>
      )}
    </FormAcao>
  );
}

/** Botão do admin: atualiza agora o Google Wallet e mostra a resposta do Google. */
export function FormAtualizarGoogle({ acao }: { acao: () => Promise<EstadoForm> }) {
  return (
    <FormAcao acao={acao}>
      {(_estado, enviando) => (
        <Botao type="submit" variante="secundario" disabled={enviando} className="self-start">
          {enviando ? "Atualizando…" : "Atualizar Google Wallet agora"}
        </Botao>
      )}
    </FormAcao>
  );
}

/** Troca o plano na hora. "Acordo antigo" = sem limites. */
export function FormPlano({ acao, plano, testeAte }: { acao: Acao; plano: string; testeAte: string }) {
  const [escolhido, setEscolhido] = useState(plano);
  const [teste, setTeste] = useState(testeAte);
  return (
    <FormAcao acao={acao}>
      {(estado, enviando) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="plano" className="font-semibold text-restinga">Plano</label>
              <select id="plano" name="plano" value={escolhido} onChange={(e) => setEscolhido(e.target.value)} className="min-h-12 w-full min-w-0 rounded-xl border-2 border-restinga/25 bg-white px-3 text-lg">
                <option value="">Acordo antigo (sem limites)</option>
                {PLANOS.map((p) => <option key={p} value={p}>{NOME_PLANO[p]}</option>)}
              </select>
            </div>
            {escolhido ? (
              <Campo id="teste_ate" name="teste_ate" type="date" rotulo="Profissional em teste até" value={teste} onChange={(e) => setTeste(e.target.value)} ajuda="Vazio: sem teste." erro={estado.erros?.teste_ate} />
            ) : null}
          </div>
          {plano === "" && escolhido ? <p className="text-sm">Esta casa passa a ter os limites do plano. O bloco de cobrança por selo ou consumo some.</p> : null}
          <Botao type="submit" variante="secundario" disabled={enviando} className="self-start">{enviando ? "Salvando…" : "Mudar plano"}</Botao>
        </>
      )}
    </FormAcao>
  );
}

export function FormCancelarMensalidade({ acao }: { acao: Acao }) {
  const [perguntando, setPerguntando] = useState(false);
  if (!perguntando) return <Botao type="button" variante="secundario" className="self-start" onClick={() => setPerguntando(true)}>Cancelar a mensalidade</Botao>;
  return (
    <FormAcao acao={acao}>
      {(_, enviando) => (
        <>
          <p>O Mercado Pago para de cobrar. O plano vale até o fim do que a casa já pagou.</p>
          <div className="flex flex-wrap gap-3">
            <Botao type="submit" disabled={enviando}>{enviando ? "Cancelando…" : "Confirmar o cancelamento"}</Botao>
            <Botao type="button" variante="secundario" onClick={() => setPerguntando(false)}>Voltar</Botao>
          </div>
        </>
      )}
    </FormAcao>
  );
}
