import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type AlcanceAvisos = {
  clientes: number;
  /** clientes com notificação do site ou Apple Wallet registrado (avisos na tela, com certeza) */
  comAvisos: number;
  push: number;
  apple: number;
  /** abriram o "Salvar no Google Wallet" (o Google não informa se salvaram) */
  googleAbertos: number;
};

/** Quantos clientes do estabelecimento recebem avisos na tela do celular (agora). */
export async function alcanceAvisos(estabelecimentoId: string): Promise<AlcanceAvisos> {
  const admin = supabaseAdmin();
  const [clientes, push, passes] = await Promise.all([
    admin.from("clientes").select("id", { count: "exact", head: true }).eq("estabelecimento_id", estabelecimentoId).is("anonimizado_em", null),
    admin.from("push_inscricoes").select("cliente_id, clientes!inner(estabelecimento_id, anonimizado_em)").eq("clientes.estabelecimento_id", estabelecimentoId).is("clientes.anonimizado_em", null),
    admin.from("passes").select("cliente_id, google_object_id, registros_apple (device_library_id), clientes!inner(anonimizado_em)").eq("estabelecimento_id", estabelecimentoId).is("clientes.anonimizado_em", null),
  ]);
  const comPush = new Set((push.data ?? []).map((p) => p.cliente_id as string));
  const comApple = new Set(
    ((passes.data ?? []) as { cliente_id: string; registros_apple: unknown[] | null }[]).filter((p) => (p.registros_apple?.length ?? 0) > 0).map((p) => p.cliente_id),
  );
  const googleAbertos = ((passes.data ?? []) as { google_object_id: string | null }[]).filter((p) => p.google_object_id).length;
  return {
    clientes: clientes.count ?? 0,
    comAvisos: new Set([...comPush, ...comApple]).size,
    push: comPush.size,
    apple: comApple.size,
    googleAbertos,
  };
}
