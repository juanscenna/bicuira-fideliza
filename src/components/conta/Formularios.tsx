"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { confirmarCodigo, criarCasa, pedirCodigo, reenviarCodigo, type EstadoConta, type Pedido } from "@/app/comecar/acoes";
import { Botao } from "@/components/ui/Botao";
import { Campo } from "@/components/ui/Campo";
import { SENHA_MINIMA } from "@/lib/dominio/conta";
import { gerarSlug } from "@/lib/dominio/estabelecimento";
import { CampoSenha } from "./CampoSenha";

const LINK = "font-semibold text-restinga underline underline-offset-4";

function Aviso({ estado }: { estado: EstadoConta }) {
  return estado.mensagem ? (
    <p role={estado.ok ? "status" : "alert"} className={`rounded-xl px-4 py-3 font-medium ${estado.ok ? "bg-lima" : "border-2 border-sol bg-white"}`}>
      {estado.mensagem}
    </p>
  ) : null;
}

export function FormEmail({ pedido }: { pedido: Pedido }) {
  const [email, setEmail] = useState("");
  const [estado, acao, enviando] = useActionState(pedirCodigo.bind(null, pedido), {} as EstadoConta);
  return (
    <form action={acao} noValidate className="flex flex-col gap-5">
      <Campo id="email" name="email" type="email" rotulo="Seu e-mail" autoComplete="username" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} erro={estado.erros?.email} />
      <Aviso estado={estado} />
      <Botao type="submit" grande disabled={enviando}>{enviando ? "Enviando…" : "Receber o código"}</Botao>
    </form>
  );
}

export function FormCodigo({ pedido, email }: { pedido: Pedido; email: string }) {
  const [codigo, setCodigo] = useState("");
  const [estado, acao, enviando] = useActionState(confirmarCodigo.bind(null, pedido), {} as EstadoConta);
  const [reenvio, reenviar, reenviando] = useActionState(() => reenviarCodigo(pedido), {} as EstadoConta);
  return (
    <div className="flex flex-col gap-6">
      <form action={acao} noValidate className="flex flex-col gap-5">
        {/* para o gerenciador de senhas guardar a senha com o e-mail certo */}
        <input type="email" name="usuario" value={email} readOnly autoComplete="username" className="sr-only" tabIndex={-1} aria-hidden />
        <Campo id="codigo" name="codigo" rotulo="Código" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required value={codigo} onChange={(e) => setCodigo(e.target.value)} erro={estado.erros?.codigo} className="tracking-[0.3em] tabular-nums" />
        <CampoSenha nova erro={estado.erros?.senha} ajuda={`Pelo menos ${SENHA_MINIMA} caracteres.`} />
        <Aviso estado={estado} />
        <Botao type="submit" grande disabled={enviando}>{enviando ? "Conferindo…" : pedido === "cadastro" ? "Criar conta" : "Salvar e entrar"}</Botao>
      </form>
      <form action={reenviar} className="flex flex-col gap-3">
        <p>Não chegou? Veja no spam ou peça outro.</p>
        <Aviso estado={reenvio} />
        <Botao type="submit" variante="secundario" disabled={reenviando}>{reenviando ? "Enviando…" : "Enviar outro código"}</Botao>
      </form>
    </div>
  );
}

export function FormCasa({ email, dominio }: { email: string; dominio: string }) {
  const [estado, acao, enviando] = useActionState(criarCasa, {} as EstadoConta);
  const [nome, setNome] = useState("");
  const [slug, setSlug] = useState<string | null>(null); // null = acompanha o nome
  const [contato, setContato] = useState(email);
  const [aceito, setAceito] = useState(false);
  const endereco = slug ?? gerarSlug(nome);
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        // sem o "action" do React, que limpa o formulário a cada envio e desmarcava o aceite
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      <Campo id="nome" name="nome" rotulo="Nome da casa" autoComplete="organization" maxLength={80} required value={nome} onChange={(e) => setNome(e.target.value)} erro={estado.erros?.nome} ajuda="Como os clientes conhecem." />
      <div className="flex flex-col gap-2">
        <Campo id="slug" name="slug" rotulo="Endereço da sua página" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={60} required value={endereco} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))} erro={endereco === estado.slugRecusado ? estado.erros?.slug : undefined} ajuda="Vai no QR Code impresso. Depois de criado, não muda." />
        {estado.sugestao && estado.slugRecusado === endereco ? (
          <Botao type="button" variante="secundario" className="self-start [overflow-wrap:anywhere]" onClick={() => setSlug(estado.sugestao!)}>Usar {estado.sugestao}</Botao>
        ) : null}
        <p className="font-semibold text-restinga [overflow-wrap:anywhere]">{dominio}/{endereco || "sua-casa"}</p>
      </div>
      <Campo id="contato" name="contato" rotulo="Contato para os clientes" maxLength={120} required value={contato} onChange={(e) => setContato(e.target.value)} erro={estado.erros?.contato} ajuda="E-mail ou WhatsApp. Aparece na política de privacidade do seu cartão." />
      <div>
        <label className="flex min-h-11 cursor-pointer items-start gap-3">
          <input type="checkbox" name="termos" checked={aceito} onChange={(e) => setAceito(e.target.checked)} aria-invalid={estado.erros?.termos ? true : undefined} aria-describedby={estado.erros?.termos ? "termos-erro" : undefined} className="mt-0.5 size-6 shrink-0 accent-restinga" />
          <span>Li e aceito os <Link href="/termos" target="_blank" className={LINK}>termos de uso</Link>.</span>
        </label>
        {estado.erros?.termos ? <p id="termos-erro" role="alert" className="text-sm font-medium"><span aria-hidden className="mr-1 text-sol">●</span>{estado.erros.termos}</p> : null}
      </div>
      <Aviso estado={estado} />
      <Botao type="submit" grande disabled={enviando}>{enviando ? "Criando…" : "Criar e montar o cartão"}</Botao>
    </form>
  );
}
