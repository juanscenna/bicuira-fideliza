"use server";

import { redirect } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { carregarPerfil, inicioDoPerfil, obterSessao } from "@/lib/auth";
import { cadastroAberto } from "@/lib/email";
import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { origemDaRequisicao, registrarAuditoria } from "@/lib/auditoria";

export type EstadoLogin = { erro?: string; email?: string };

export async function entrar(_anterior: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const senha = String(form.get("senha") ?? "");
  if (!email || !senha) return { erro: "Preencha e-mail e senha.", email };

  // Freio contra tentativa de adivinhar senha. A chave junta e-mail e IP: quem erra de propósito de outro lugar
  // não trava o login do estabelecimento.
  const { ipHash } = await origemDaRequisicao();
  const quem = ipHash ?? "sem-ip";
  const emailHash = createHash("sha256").update(email).digest("hex").slice(0, 32);
  for (const [chave, maximo] of [[`login:${quem}:${emailHash}`, 10], [`login-ip:${quem}`, 40]] as const) {
    const { data: permitido, error: erroLimite } = await supabaseAdmin().rpc("consumir_limite", { p_chave: chave, p_maximo: maximo, p_janela_segundos: 600 });
    if (erroLimite) console.error("[login] limite", erroLimite.message);
    if (permitido === false) return { erro: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.", email };
  }

  const supabase = await supabaseServidor();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error || !data.user) {
    if (!error || error.code === "invalid_credentials") return { erro: "E-mail ou senha incorretos.", email };
    if (error.code === "email_not_confirmed") return { erro: "Este e-mail ainda não foi confirmado no Supabase.", email };
    if (error.code === "over_request_rate_limit" || error.status === 429) {
      return { erro: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.", email };
    }
    // Outros erros costumam ser de configuração (endereço ou chave do Supabase na Vercel).
    // O detalhe fica só no log da Vercel; a tela mostra apenas o código.
    console.error("[login]", error.code, error.status, error.message);
    return { erro: `Não foi possível entrar agora (código: ${error.code ?? error.status ?? "erro"}). Tente de novo ou fale com a Bicuíra.`, email };
  }

  const sessao = await carregarPerfil(supabase, data.user.id, email);
  if (!sessao) {
    // criou a conta e parou antes de criar a casa: continua de onde estava
    if (cadastroAberto()) redirect("/comecar/casa");
    await supabase.auth.signOut();
    return { erro: "Este login ainda não está ligado a nenhum estabelecimento. Fale com a Bicuíra.", email };
  }

  await registrarAuditoria({
    acao: "login",
    userId: sessao.userId,
    estabelecimentoId: sessao.papel === "dono" ? sessao.estabelecimento.id : null,
  });

  const volta = String(form.get("volta") ?? "");
  const destino = inicioDoPerfil(sessao);
  redirect(volta.startsWith(destino) ? volta : destino);
}

export async function sair() {
  const sessao = await obterSessao();
  const supabase = await supabaseServidor();
  await supabase.auth.signOut();
  if (sessao) {
    await registrarAuditoria({
      acao: "logout",
      userId: sessao.userId,
      estabelecimentoId: sessao.papel === "dono" ? sessao.estabelecimento.id : null,
    });
  }
  redirect("/entrar");
}
