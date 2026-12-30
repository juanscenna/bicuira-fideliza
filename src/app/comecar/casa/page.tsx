import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { inicioDoPerfil, obterSessao, usuarioLogado } from "@/lib/auth";
import { cadastroAberto } from "@/lib/email";
import { SITE_URL } from "@/lib/env";
import { sair } from "@/app/entrar/acoes";
import { FormCasa } from "@/components/conta/Formularios";
import { LINK_CONTA, TelaConta } from "@/components/conta/Tela";

export const metadata: Metadata = { title: "Sua casa", robots: { index: false } };

export default async function PaginaCasa() {
  const sessao = await obterSessao();
  if (sessao) redirect(inicioDoPerfil(sessao));
  const usuario = await usuarioLogado();
  if (!usuario || !cadastroAberto()) redirect("/comecar");
  return (
    <TelaConta titulo="Agora, a sua casa" texto="Depois é só montar o cartão.">
      <FormCasa email={usuario.email} dominio={SITE_URL.replace(/^https?:\/\//, "")} />
      <form action={sair}>
        <button type="submit" className={`${LINK_CONTA} cursor-pointer`}>Sair desta conta</button>
      </form>
    </TelaConta>
  );
}
