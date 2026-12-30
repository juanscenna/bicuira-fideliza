"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoForm } from "@/app/admin/acoes";
import { exigirDono } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { assinaturaDaCasa, cancelarAssinatura, cobrancaAtiva, conferirPix, iniciarCartao, iniciarPix, mudarPreco, pixAberto, travadoAte, voltarARenovar } from "@/lib/cobranca";
import { lerEmail } from "@/lib/dominio/conta";
import { formatarDia } from "@/lib/dominio/datas";
import { ehMaior, ehPlano, ehPlanoPago, inicioDoMesSeguinte } from "@/lib/dominio/planos";
import { dentroDoLimite } from "@/lib/limite";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { NOME_PLANO } from "@/temas/editavel/visual";

const FALHA = "O Mercado Pago não respondeu agora. Tente de novo em alguns minutos.";

/** Assinar, renovar antes da hora, subir de plano ou trocar a forma de pagar. */
export async function assinar(plano: string, forma: "cartao" | "pix", _a: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { estabelecimento: casa, userId, email } = await exigirDono();
  if (!cobrancaAtiva() || !casa.plano || !ehPlanoPago(plano) || (forma !== "cartao" && forma !== "pix")) return { mensagem: FALHA };
  const pagador = forma === "cartao" ? lerEmail(form.get("email")) : email;
  if (!pagador) return { erros: { email: "Confira o e-mail." } };
  if (!(await dentroDoLimite("assinar", email, 10, 20))) return { mensagem: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo." };
  const a = await assinaturaDaCasa(casa.id);
  if (a?.status === "ativa" && ehMaior(a.plano, plano)) return { mensagem: "Para um plano menor, use “Passar para o” na página dos planos." };
  const trava = await travadoAte(casa.id, a);
  if (trava) return { mensagem: `Você já pagou o ${NOME_PLANO[plano === "profissional" ? "essencial" : plano]} do próximo mês. Dá para mudar a partir de ${formatarDia(trava)}.` };

  let destino: string;
  try {
    if (forma === "cartao") destino = await iniciarCartao(casa, plano, pagador);
    else destino = (await iniciarPix(casa, plano, pagador)).status === "paga" ? "/painel/plano?volta=pix" : "/painel/plano/pix";
  } catch (erro) {
    console.error("[cobrança] assinar", erro instanceof Error ? erro.message : erro);
    return { mensagem: FALHA };
  }
  await registrarAuditoria({ acao: "plano.escolher", userId, estabelecimentoId: casa.id, depois: { plano, forma } });
  redirect(destino);
}

/** A tela do Pix pergunta de tempos em tempos. Conferimos lá no máximo a cada 4 segundos. */
export async function pixEntrou(id: string): Promise<"paga" | "aberta" | "acabou"> {
  const { estabelecimento } = await exigirDono();
  const { data: c } = await supabaseAdmin().from("cobrancas").select("*").eq("id", id).eq("estabelecimento_id", estabelecimento.id).maybeSingle();
  if (!c) return "acabou";
  let status = c.status as string;
  if (status === "aberta" && cobrancaAtiva() && (!c.conferido_em || Date.now() - Date.parse(c.conferido_em) > 4000)) status = (await conferirPix(c).catch(() => c)).status;
  return status === "paga" ? "paga" : status === "aberta" ? "aberta" : "acabou";
}

/** Descer de plano ou cancelar. Pagando, vale no fim do que já foi pago; sem pagar, no mês seguinte. */
export async function descerPlano(plano: unknown): Promise<boolean> {
  const { estabelecimento, userId } = await exigirDono();
  if (!ehPlano(plano)) return false;
  const admin = supabaseAdmin();
  const { data: e } = await admin.from("estabelecimentos").select("plano").eq("id", estabelecimento.id).single();
  if (!ehPlano(e?.plano) || !ehMaior(e.plano, plano)) return false;
  const a = await assinaturaDaCasa(estabelecimento.id);
  try {
    if (a?.status === "cancelada") return false;
    if (a && plano === "gratis") {
      await cancelarAssinatura(a);
    } else {
      if (a && ehPlanoPago(plano)) await mudarPreco(a, plano);
      const depois = { plano_novo: plano, plano_muda_em: a?.pago_ate ? new Date(Math.max(Date.parse(a.pago_ate), Date.now())).toISOString() : inicioDoMesSeguinte() };
      const { error } = await admin.from("estabelecimentos").update(depois).eq("id", estabelecimento.id).eq("plano", e.plano);
      if (error) throw new Error(error.message);
    }
  } catch (erro) {
    console.error("[cobrança] descer", erro instanceof Error ? erro.message : erro);
    return false;
  }
  await registrarAuditoria({ acao: "plano.descer", userId, estabelecimentoId: estabelecimento.id, antes: { plano: e.plano }, depois: { plano } });
  revalidatePath("/painel/plano");
  return true;
}

export async function ficarNoPlano(): Promise<boolean> {
  const { estabelecimento, userId } = await exigirDono();
  const a = await assinaturaDaCasa(estabelecimento.id);
  try {
    if (a && (await travadoAte(estabelecimento.id, a))) return false;
    if (a?.status === "cancelada" && !(await voltarARenovar(a))) return false;
    if (a?.status === "ativa") await mudarPreco(a, a.plano);
    const { error } = await supabaseAdmin().from("estabelecimentos").update({ plano_novo: null, plano_muda_em: null }).eq("id", estabelecimento.id);
    if (error) throw new Error(error.message);
  } catch (erro) {
    console.error("[cobrança] ficar", erro instanceof Error ? erro.message : erro);
    return false;
  }
  await registrarAuditoria({ acao: "plano.ficar", userId, estabelecimentoId: estabelecimento.id });
  revalidatePath("/painel/plano");
  return true;
}

export async function desistirDoPix() {
  const { estabelecimento } = await exigirDono();
  const c = await pixAberto(estabelecimento.id);
  redirect(c ? `/painel/plano/assinar?plano=${c.plano}` : "/painel/plano");
}
