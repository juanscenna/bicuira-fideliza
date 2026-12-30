import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { inicioDoPerfil, obterSessao, usuarioLogado } from "@/lib/auth";
import { cadastroAberto, emailAtivo } from "@/lib/email";
import { LINK_CONTA, TelaConta } from "@/components/conta/Tela";
import { FormLogin } from "./FormLogin";
import { sair } from "./acoes";
import { linkWhatsApp } from "@/components/vendas/conteudo";
import { Botao } from "@/components/ui/Botao";

export const metadata: Metadata = { title: "Entrar" };

const AVISOS: Record<string, string> = {
  "sem-perfil": "Este login ainda não está ligado a nenhum estabelecimento. Fale com a Bicuíra.",
};

const CERTOS: Record<string, string> = { apagada: "Conta apagada. Os dados da casa e dos clientes saíram do sistema." };

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const params = await searchParams;
  const sessao = await obterSessao();
  if (sessao?.papel === "dono" && params.trocar === "admin") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-10">
        <div>
          <p className="font-semibold text-restinga">Bicuíra Fideliza</p>
          <h1 className="font-display text-4xl text-restinga">Painel da Bicuíra</h1>
        </div>
        <p className="text-lg">
          Este navegador está com o login do dono de <strong>{sessao.estabelecimento.nome}</strong> ({sessao.email}). Para ver todos os
          estabelecimentos, saia e entre com a conta de admin.
        </p>
        <form action={sair}>
          <Botao type="submit" grande className="w-full">
            Sair e entrar como admin
          </Botao>
        </form>
        <p className="text-sm text-carvao/80">Dica: para testar o painel de um dono, use uma janela anônima e mantenha o admin nesta.</p>
      </main>
    );
  }
  if (sessao) redirect(inicioDoPerfil(sessao));
  if (cadastroAberto() && (await usuarioLogado())) redirect("/comecar/casa");

  const volta = typeof params.volta === "string" ? params.volta : undefined;
  const erro = typeof params.erro === "string" ? AVISOS[params.erro] : undefined;

  return (
    <TelaConta titulo="Entrar no painel" texto="O seu programa de fidelidade no Bicuíra Fideliza.">
      {typeof params.conta === "string" && CERTOS[params.conta] ? <p role="status" className="rounded-xl bg-lima px-4 py-3 font-medium">{CERTOS[params.conta]}</p> : null}
      <FormLogin volta={volta} avisoInicial={erro} />
      <div className="flex flex-col items-start gap-1">
        {emailAtivo() ? (
          <Link href="/entrar/esqueci" className={LINK_CONTA}>Esqueci a senha</Link>
        ) : (
          <a href={linkWhatsApp("Olá! Esqueci a senha do painel do Bicuíra Fideliza.")} target="_blank" rel="noopener" className={LINK_CONTA}>
            Esqueci a senha (abre o WhatsApp)
          </a>
        )}
        {cadastroAberto() ? <Link href="/comecar" className={LINK_CONTA}>Criar conta</Link> : null}
        <Link href="/ajuda" className={LINK_CONTA}>Ajuda</Link>
      </div>
    </TelaConta>
  );
}
