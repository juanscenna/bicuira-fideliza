import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { inicioDoPerfil, obterSessao, usuarioLogado } from "@/lib/auth";
import { COOKIE_EMAIL } from "@/lib/conta";
import { cadastroAberto } from "@/lib/email";
import { linkWhatsApp } from "@/components/vendas/conteudo";
import { classesBotao } from "@/components/ui/Botao";
import { FormCodigo, FormEmail } from "@/components/conta/Formularios";
import { LINK_CONTA, TelaConta } from "@/components/conta/Tela";

export const metadata: Metadata = { title: "Criar conta", robots: { index: false } };

export default async function Comecar({ searchParams }: PageProps<"/comecar">) {
  const sessao = await obterSessao();
  if (sessao) redirect(inicioDoPerfil(sessao));
  if (!cadastroAberto()) {
    return (
      <TelaConta titulo="Criar conta" texto="Por enquanto, a gente cria a sua conta com você.">
        <a href={linkWhatsApp("Olá! Quero um cartão fidelidade para a minha casa.")} target="_blank" rel="noopener" className={classesBotao("principal", true)}>Falar no WhatsApp</a>
        <Link href="/entrar" className={LINK_CONTA}>Já tenho conta</Link>
      </TelaConta>
    );
  }
  if (await usuarioLogado()) redirect("/comecar/casa");

  const email = (await searchParams).passo === "codigo" ? (await cookies()).get(COOKIE_EMAIL)?.value : undefined;
  return email ? (
    <TelaConta titulo="Confira o seu e-mail" texto={<>Enviamos uma mensagem para <strong>{email}</strong>.</>}>
      <FormCodigo pedido="cadastro" email={email} />
      <Link href="/comecar" className={LINK_CONTA}>Usar outro e-mail</Link>
    </TelaConta>
  ) : (
    <TelaConta titulo="Crie a sua conta" texto="30 dias do plano Profissional de graça, sem cartão de crédito.">
      <FormEmail pedido="cadastro" />
      <Link href="/entrar" className={LINK_CONTA}>Já tenho conta</Link>
    </TelaConta>
  );
}
