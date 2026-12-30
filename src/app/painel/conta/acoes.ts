"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import type { EstadoForm } from "@/app/admin/acoes";
import { exigirDono } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { pararTudo } from "@/lib/cobranca";
import { lerNomeCasa } from "@/lib/dominio/conta";
import { temPousadas } from "@/lib/dominio/planos";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/env";
import { dentroDoLimite } from "@/lib/limite";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { atualizarCartoesDaCasa } from "@/lib/wallet";
import { encerrarObjetoGoogle } from "@/lib/wallet/google";
import { temaDo } from "@/temas/config";

const FALHA = "Não foi possível agora. Tente de novo.";

export async function salvarCasa(_a: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { estabelecimento: casa, userId } = await exigirDono();
  const contato = lerNomeCasa(form.get("contato"));
  // casa com visual feito no código: o nome está na arte, quem muda é a Bicuíra
  const nome = temaDo(casa.slug) === "basico" ? lerNomeCasa(form.get("nome")) : casa.nome;
  const erros: EstadoForm["erros"] = {};
  if (nome.length < 2 || nome.length > 80) erros.nome = "Escreva o nome da casa (2 a 80 letras).";
  if (contato.length < 5 || contato.length > 120) erros.contato = "Informe um e-mail ou WhatsApp.";
  if (Object.keys(erros).length) return { erros };

  const mudanca = {
    nome,
    contato_privacidade: contato,
    ...(temPousadas(casa.plano) && casa.plano ? { parceiros_ativo: form.get("pousadas") === "on" } : {}),
  };
  const { error } = await supabaseAdmin().from("estabelecimentos").update(mudanca).eq("id", casa.id);
  if (error) {
    console.error("[conta] casa", error.message);
    return { mensagem: FALHA };
  }
  await registrarAuditoria({ acao: "conta.casa", userId, estabelecimentoId: casa.id, antes: { nome: casa.nome }, depois: mudanca });
  if (nome !== casa.nome) after(() => atualizarCartoesDaCasa(casa.id).catch((e) => console.error("[conta] cartões", e)));
  revalidatePath(`/${casa.slug}`, "layout");
  revalidatePath("/painel", "layout");
  return { ok: true, mensagem: "Salvo." };
}

/** Apaga a casa, os clientes, os cartões e o login. Só contas criadas no autocadastro ou com plano; pede a senha. */
export async function apagarConta(_a: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { estabelecimento: casa, userId, email } = await exigirDono();
  if (!casa.plano) return { mensagem: "Para encerrar, fale com a Bicuíra." };
  if (String(form.get("confirmacao") ?? "").trim().toUpperCase() !== "APAGAR") return { erros: { confirmacao: "Digite APAGAR para confirmar." } };
  if (!(await dentroDoLimite("apagar-conta", email, 5, 10))) return { mensagem: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo." };
  const conferir = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: senhaErrada } = await conferir.auth.signInWithPassword({ email, password: String(form.get("senha") ?? "") });
  if (senhaErrada) return { erros: { senha: "Senha incorreta." } };

  try {
    await pararTudo(casa.id);
  } catch (erro) {
    console.error("[conta] cobrança", erro instanceof Error ? erro.message : erro);
    return { mensagem: "Não deu para cancelar a mensalidade no Mercado Pago agora. Tente de novo em alguns minutos." };
  }
  const admin = supabaseAdmin();
  const [{ data: donos }, { data: passes }, { data: imagens }] = await Promise.all([
    admin.from("perfis").select("user_id").eq("estabelecimento_id", casa.id),
    admin.from("passes").select("google_object_id").eq("estabelecimento_id", casa.id).not("google_object_id", "is", null),
    admin.storage.from("logos").list(casa.id, { limit: 1000 }),
  ]);
  const { error } = await admin.from("estabelecimentos").delete().eq("id", casa.id);
  if (error) {
    console.error("[conta] apagar", error.message);
    return { mensagem: FALHA };
  }
  await registrarAuditoria({ acao: "conta.apagar", userId: null, alvoTipo: "estabelecimento", alvoId: casa.id });
  await (await supabaseServidor()).auth.signOut({ scope: "local" });
  for (const id of new Set([userId, ...(donos ?? []).map((d) => d.user_id as string)])) {
    const { error: e } = await admin.auth.admin.deleteUser(id);
    if (e) console.error("[conta] apagar login", id, e.message);
  }
  if (imagens?.length) await admin.storage.from("logos").remove(imagens.map((i) => `${casa.id}/${i.name}`));
  after(async () => {
    for (const p of passes ?? []) await encerrarObjetoGoogle(p.google_object_id as string).catch((e) => console.error("[conta] google", e));
  });
  redirect("/entrar?conta=apagada");
}
