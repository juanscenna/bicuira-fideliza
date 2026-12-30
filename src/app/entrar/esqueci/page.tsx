import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { COOKIE_EMAIL } from "@/lib/conta";
import { emailAtivo } from "@/lib/email";
import { FormCodigo, FormEmail } from "@/components/conta/Formularios";
import { LINK_CONTA, TelaConta } from "@/components/conta/Tela";

// liga e desliga pelas variáveis, sem ficar presa ao que valia no build
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Esqueci a senha", robots: { index: false } };

export default async function Esqueci({ searchParams }: PageProps<"/entrar/esqueci">) {
  if (!emailAtivo()) redirect("/entrar");
  const email = (await searchParams).passo === "codigo" ? (await cookies()).get(COOKIE_EMAIL)?.value : undefined;
  return email ? (
    <TelaConta titulo="Confira o seu e-mail" texto={<>Se <strong>{email}</strong> tiver conta, o código chega em instantes.</>}>
      <FormCodigo pedido="senha" email={email} />
      <Link href="/entrar/esqueci" className={LINK_CONTA}>Usar outro e-mail</Link>
    </TelaConta>
  ) : (
    <TelaConta titulo="Esqueceu a senha?" texto="Enviamos um código para você criar outra.">
      <FormEmail pedido="senha" />
      <Link href="/entrar" className={LINK_CONTA}>Voltar para entrar</Link>
    </TelaConta>
  );
}
