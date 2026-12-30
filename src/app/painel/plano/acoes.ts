"use server";

import { revalidatePath } from "next/cache";
import { exigirDono } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { ehMaior, ehPlano, inicioDoMesSeguinte } from "@/lib/dominio/planos";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Descer de plano: marcado para o mês seguinte; a tarefa agendada aplica. Subir depende de pagamento. */
export async function descerPlano(plano: unknown): Promise<boolean> {
  const { estabelecimento, userId } = await exigirDono();
  if (!ehPlano(plano)) return false;
  const admin = supabaseAdmin();
  const { data: e } = await admin.from("estabelecimentos").select("plano").eq("id", estabelecimento.id).single();
  if (!ehPlano(e?.plano) || !ehMaior(e.plano, plano)) return false;
  const depois = { plano_novo: plano, plano_muda_em: inicioDoMesSeguinte() };
  const { error } = await admin.from("estabelecimentos").update(depois).eq("id", estabelecimento.id).eq("plano", e.plano);
  if (error) return false;
  await registrarAuditoria({ acao: "plano.descer", userId, estabelecimentoId: estabelecimento.id, antes: { plano: e.plano }, depois });
  revalidatePath("/painel/plano");
  return true;
}

export async function ficarNoPlano(): Promise<boolean> {
  const { estabelecimento, userId } = await exigirDono();
  const { error } = await supabaseAdmin().from("estabelecimentos").update({ plano_novo: null, plano_muda_em: null }).eq("id", estabelecimento.id);
  if (error) return false;
  await registrarAuditoria({ acao: "plano.ficar", userId, estabelecimentoId: estabelecimento.id });
  revalidatePath("/painel/plano");
  return true;
}
