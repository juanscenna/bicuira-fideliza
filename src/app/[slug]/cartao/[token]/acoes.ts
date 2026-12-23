"use server";

import { revalidatePath } from "next/cache";
import { estabelecimentoPorSlug } from "@/lib/publico";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { registrarAuditoria } from "@/lib/auditoria";
import { normalizarTelefone } from "@/lib/dominio/telefone";
import { apagarClientePorId } from "@/lib/lgpd";

const TOKEN_VALIDO = /^[0-9a-f]{48}$/;

/**
 * O cliente liga ou desliga as novidades e promoções no próprio cartão (LGPD art. 8º, § 5º:
 * o consentimento pode ser revogado a qualquer momento, de forma fácil).
 * Os avisos do próprio cartão (carimbos e recompensas) continuam.
 */
export async function definirNovidades(slug: string, token: string, aceita: boolean): Promise<{ ok: boolean; aceita: boolean }> {
  if (!TOKEN_VALIDO.test(token)) return { ok: false, aceita: !aceita };
  const estab = await estabelecimentoPorSlug(slug);
  if (!estab) return { ok: false, aceita: !aceita };

  const { data, error } = await supabaseAdmin()
    .from("clientes")
    .update({ novidades_aceitas_em: aceita ? new Date().toISOString() : null })
    .eq("estabelecimento_id", estab.id)
    .eq("token_cartao", token)
    .is("anonimizado_em", null)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, aceita: !aceita };

  await registrarAuditoria({
    acao: "cliente.novidades",
    userId: null,
    estabelecimentoId: estab.id,
    alvoTipo: "cliente",
    alvoId: data.id as string,
    depois: { aceita },
  });
  revalidatePath(`/${slug}/cartao/${token}`);
  return { ok: true, aceita };
}


/**
 * "Apagar meus dados" (LGPD art. 18, VI), pelo próprio cliente, no cartão.
 * Mesma exclusão do painel e do admin: o cliente é apagado de vez e o link do cartão para de funcionar.
 * Como não dá para desfazer, pede o celular completo do cadastro como confirmação.
 */
export async function apagarMeusDados(slug: string, token: string, telefoneDigitado: string): Promise<{ ok: boolean; erro?: string }> {
  if (!TOKEN_VALIDO.test(token)) return { ok: false };
  const estab = await estabelecimentoPorSlug(slug);
  if (!estab) return { ok: false };
  const { data: cliente } = await supabaseAdmin()
    .from("clientes")
    .select("id, telefone")
    .eq("estabelecimento_id", estab.id)
    .eq("token_cartao", token)
    .is("anonimizado_em", null)
    .maybeSingle();
  if (!cliente) return { ok: false };
  const { data: permitido } = await supabaseAdmin().rpc("consumir_limite", { p_chave: `apagar:${cliente.id}`, p_maximo: 5, p_janela_segundos: 3600 });
  if (permitido !== true) return { ok: false, erro: "Muitas tentativas seguidas. Espere uma hora e tente de novo." };
  const telefone = normalizarTelefone(telefoneDigitado);
  if (!telefone || telefone !== cliente.telefone) {
    return { ok: false, erro: "O celular não confere com o do cadastro deste cartão." };
  }
  const clienteId = cliente.id as string;
  const r = await apagarClientePorId(clienteId);
  if (!r.ok) {
    console.error("[apagar-meus-dados]", r.erro);
    return { ok: false };
  }
  await registrarAuditoria({
    acao: "cliente.apagar",
    userId: null,
    estabelecimentoId: estab.id,
    alvoTipo: "cliente",
    alvoId: clienteId,
    depois: { pedido_por: "cliente" },
  });
  return { ok: true };
}
