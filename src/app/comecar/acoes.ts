"use server";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { carregarPerfil, inicioDoPerfil, usuarioLogado } from "@/lib/auth";
import { origemDaRequisicao, registrarAuditoria } from "@/lib/auditoria";
import { COOKIE_EMAIL } from "@/lib/conta";
import { cadastroAberto, emailAtivo, enviarEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/env";
import { lerCodigo, lerEmail, lerNomeCasa, SENHA_MINIMA, VERSAO_TERMOS } from "@/lib/dominio/conta";
import { validarSlug } from "@/lib/dominio/estabelecimento";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { temaDo } from "@/temas/config";

/** cadastro = conta nova · senha = "esqueci a senha". Os dois usam um código por e-mail. */
export type Pedido = "cadastro" | "senha";
export type EstadoConta = { mensagem?: string; ok?: boolean; erros?: Partial<Record<"email" | "codigo" | "senha" | "nome" | "slug" | "contato" | "termos", string>>; sugestao?: string; slugRecusado?: string };

const MUITAS = "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
const FALHA = "Não foi possível agora. Tente de novo em alguns minutos.";
const FECHADO = "Esta página não está disponível agora.";
const TELA: Record<Pedido, string> = { cadastro: "/comecar", senha: "/entrar/esqueci" };
const aberto = (p: Pedido) => (p === "cadastro" ? cadastroAberto() : p === "senha" && emailAtivo());

/** Freio por aparelho e por e-mail. Sem resposta do banco, não libera. */
async function dentroDoLimite(oque: string, email: string, porEmail: number, porIp: number) {
  const { ipHash } = await origemDaRequisicao();
  const quem = createHash("sha256").update(email).digest("hex").slice(0, 32);
  for (const [chave, maximo] of [[`${oque}-ip:${ipHash ?? "sem-ip"}`, porIp], [`${oque}:${quem}`, porEmail]] as const) {
    const { data } = await supabaseAdmin().rpc("consumir_limite", { p_chave: chave, p_maximo: maximo, p_janela_segundos: 600 });
    if (data !== true) return false;
  }
  return true;
}

/** Gera e manda o código. A resposta na tela é a mesma com ou sem conta: não revela quem é cliente. */
async function mandarCodigo(pedido: Pedido, email: string): Promise<boolean> {
  const auth = supabaseAdmin().auth.admin;
  const { data, error } =
    pedido === "cadastro"
      ? // a senha verdadeira só entra depois do código, para ninguém preparar uma conta com o e-mail de outra pessoa
        await auth.generateLink({ type: "signup", email, password: randomBytes(24).toString("base64url") })
      : await auth.generateLink({ type: "recovery", email });
  if (error?.code === "email_exists") {
    return enviarEmail({
      para: email,
      assunto: "Você já tem conta no Bicuíra Fideliza",
      linhas: ["Alguém pediu para criar uma conta com este e-mail, mas ela já existe.", `Para entrar: ${SITE_URL}/entrar`, `Se esqueceu a senha: ${SITE_URL}/entrar/esqueci`, "Se não foi você, ignore este e-mail."],
    });
  }
  if (error?.code === "user_not_found") return true;
  const codigo = data?.properties?.email_otp;
  if (error || !codigo) {
    console.error("[conta] código", error?.code, error?.message);
    return false;
  }
  return enviarEmail({
    para: email,
    assunto: `${codigo} é o seu código do Bicuíra Fideliza`,
    codigo,
    linhas: [
      pedido === "cadastro" ? "Digite este código na página para criar a sua conta." : "Digite este código na página para escolher uma senha nova.",
      "Ele vale por 1 hora. Não passe este código para ninguém.",
      "Se não foi você que pediu, ignore este e-mail.",
    ],
  });
}

async function pedir(pedido: Pedido, email: string): Promise<EstadoConta> {
  if (!(await dentroDoLimite("codigo", email, 4, 12))) return { mensagem: MUITAS };
  if (pedido === "senha") {
    // responde antes de enviar: o tempo de resposta também não diz se a conta existe
    after(() => mandarCodigo(pedido, email));
    return { ok: true };
  }
  return (await mandarCodigo(pedido, email)) ? { ok: true } : { mensagem: "Não conseguimos enviar o e-mail. Confira o endereço e tente de novo." };
}

export async function pedirCodigo(pedido: Pedido, _a: EstadoConta, form: FormData): Promise<EstadoConta> {
  if (!aberto(pedido)) return { mensagem: FECHADO };
  const email = lerEmail(form.get("email"));
  if (!email) return { erros: { email: "Confira o e-mail. Ex.: nome@exemplo.com" } };
  const r = await pedir(pedido, email);
  if (!r.ok) return r;
  // guardado no navegador: trocar para o aplicativo de e-mail e voltar não perde o passo
  (await cookies()).set(COOKIE_EMAIL, email, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 3600, path: "/" });
  redirect(`${TELA[pedido]}?passo=codigo`);
}

export async function reenviarCodigo(pedido: Pedido): Promise<EstadoConta> {
  if (!aberto(pedido)) return { mensagem: FECHADO };
  const email = lerEmail((await cookies()).get(COOKIE_EMAIL)?.value);
  if (!email) redirect(TELA[pedido]);
  const r = await pedir(pedido, email);
  return r.ok ? { ok: true, mensagem: "Enviamos um código novo. O anterior não vale mais." } : r;
}

/** Confere o código, grava a senha e já entra. */
export async function confirmarCodigo(pedido: Pedido, _a: EstadoConta, form: FormData): Promise<EstadoConta> {
  if (!aberto(pedido)) return { mensagem: FECHADO };
  const jar = await cookies();
  const email = lerEmail(jar.get(COOKIE_EMAIL)?.value);
  if (!email) redirect(TELA[pedido]);
  const codigo = lerCodigo(form.get("codigo"));
  const senha = String(form.get("senha") ?? "");
  // a senha é conferida antes: o código só pode ser usado uma vez
  const erros: EstadoConta["erros"] = {};
  if (!codigo) erros.codigo = "Digite os números que chegaram no e-mail.";
  if (senha.length < SENHA_MINIMA) erros.senha = `Use pelo menos ${SENHA_MINIMA} caracteres.`;
  else if (new TextEncoder().encode(senha).length > 72) erros.senha = "Use uma senha mais curta.";
  if (!codigo || Object.keys(erros).length) return { erros };
  if (!(await dentroDoLimite("conferir-codigo", email, 8, 40))) return { mensagem: MUITAS };

  const supabase = await supabaseServidor();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: codigo, type: pedido === "cadastro" ? "signup" : "recovery" });
  if (error || !data.user) {
    if (error && error.code !== "otp_expired") console.error("[conta] conferir", error.code, error.message);
    return { erros: { codigo: "Código errado ou vencido. Confira o último e-mail ou peça outro." } };
  }
  const { error: erroSenha } = await supabase.auth.updateUser({ password: senha });
  if (erroSenha && erroSenha.code !== "same_password") {
    console.error("[conta] senha", erroSenha.code, erroSenha.message);
    await supabase.auth.signOut();
    return { mensagem: "Essa senha não foi aceita. Peça um código novo e use outra senha." };
  }
  // quem estava com a senha antiga em outro aparelho sai
  if (pedido === "senha") await supabase.auth.signOut({ scope: "others" });
  jar.delete(COOKIE_EMAIL);

  const sessao = await carregarPerfil(supabase, data.user.id, email);
  await registrarAuditoria({
    acao: pedido === "cadastro" ? "conta.criar" : "conta.senha_nova",
    userId: data.user.id,
    estabelecimentoId: sessao?.papel === "dono" ? sessao.estabelecimento.id : null,
  });
  if (sessao) redirect(inicioDoPerfil(sessao));
  redirect(cadastroAberto() ? "/comecar/casa" : "/entrar?erro=sem-perfil");
}

/** Primeiro endereço livre parecido com o pedido. */
async function enderecoParecido(slug: string) {
  const base = slug.slice(0, 57).replace(/-+$/, "");
  const opcoes = Array.from({ length: 8 }, (_, i) => `${base}-${i + 2}`);
  const { data } = await supabaseAdmin().from("estabelecimentos").select("slug").in("slug", opcoes);
  const usados = new Set((data ?? []).map((e) => e.slug));
  return opcoes.find((o) => !usados.has(o));
}

export async function criarCasa(_a: EstadoConta, form: FormData): Promise<EstadoConta> {
  if (!cadastroAberto()) return { mensagem: FECHADO };
  const usuario = await usuarioLogado();
  if (!usuario) redirect("/comecar");

  const nome = lerNomeCasa(form.get("nome"));
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  const contato = lerNomeCasa(form.get("contato"));
  const erros: EstadoConta["erros"] = {};
  if (nome.length < 2 || nome.length > 80) erros.nome = "Escreva o nome da casa (2 a 80 letras).";
  const erroSlug = validarSlug(slug);
  if (erroSlug) erros.slug = erroSlug;
  if (contato.length < 5 || contato.length > 120) erros.contato = "Informe um e-mail ou WhatsApp.";
  if (form.get("termos") !== "on") erros.termos = "Para criar a casa, é preciso concordar.";
  if (Object.keys(erros).length) return { erros, slugRecusado: slug };
  if (!(await dentroDoLimite("criar-casa", usuario.email, 10, 20))) return { mensagem: MUITAS };

  const ocupado = async (): Promise<EstadoConta> => {
    const sugestao = await enderecoParecido(slug);
    return { erros: { slug: `Esse endereço já está em uso.${sugestao ? ` Que tal ${sugestao}?` : ""}` }, sugestao, slugRecusado: slug };
  };
  // endereço de casa com visual feito no código não pode ser pego por outra pessoa
  if (temaDo(slug) !== "basico") return ocupado();

  const { data: id, error } = await supabaseAdmin().rpc("criar_casa", {
    p_user: usuario.id, p_nome: nome, p_slug: slug, p_contato: contato, p_termos_versao: VERSAO_TERMOS,
  });
  if (error) {
    if (error.code === "23505" && error.message.includes("slug")) return ocupado();
    // toque duplo: a casa já nasceu no primeiro envio
    if (error.code === "23505") redirect("/painel");
    console.error("[conta] casa", error.code, error.message);
    return { mensagem: FALHA };
  }
  await registrarAuditoria({
    acao: "estabelecimento.autocadastro",
    userId: usuario.id,
    estabelecimentoId: id as string,
    alvoTipo: "estabelecimento",
    alvoId: id as string,
    depois: { nome, slug, termos: VERSAO_TERMOS },
  });
  redirect("/painel/cartao");
}
