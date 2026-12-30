import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { planoAtual, type PlanoSaas } from "@/temas/editavel/visual";

/** Plano que vale agora para uma casa. Erro de leitura não vira "sem limites": quem chama para. */
export async function planoDaCasa(id: string): Promise<PlanoSaas | null> {
  const { data, error } = await supabaseAdmin().from("estabelecimentos").select("plano, teste_ate").eq("id", id).single();
  if (error) throw new Error(error.message);
  return planoAtual(data);
}

export async function clientesAtivos(id: string): Promise<number> {
  const { data, error } = await supabaseAdmin().rpc("clientes_ativos", { p_estab: id });
  if (error) throw new Error(error.message);
  return data as number;
}
