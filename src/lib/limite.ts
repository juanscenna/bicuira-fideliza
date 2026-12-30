import "server-only";
import { createHash } from "node:crypto";
import { origemDaRequisicao } from "@/lib/auditoria";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Freio por aparelho e por e-mail, em janelas de 10 minutos. Sem resposta do banco, não libera. */
export async function dentroDoLimite(oque: string, email: string, porEmail: number, porIp: number) {
  const { ipHash } = await origemDaRequisicao();
  const quem = createHash("sha256").update(email).digest("hex").slice(0, 32);
  for (const [chave, maximo] of [[`${oque}-ip:${ipHash ?? "sem-ip"}`, porIp], [`${oque}:${quem}`, porEmail]] as const) {
    const { data } = await supabaseAdmin().rpc("consumir_limite", { p_chave: chave, p_maximo: maximo, p_janela_segundos: 600 });
    if (data !== true) return false;
  }
  return true;
}
