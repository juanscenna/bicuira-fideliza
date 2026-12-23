import "server-only";
import { after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { enviarPush } from "@/lib/push";
import { endpointPushValido } from "@/lib/dominio/push";
import { SITE_URL } from "@/lib/env";
import { iconesPushDo } from "@/temas/config";
import { traduzir, type Termos } from "@/temas/vocabulario";

const MAX_INSCRICOES_POR_CLIENTE = 5;

type Inscricao = { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
export type CartaoPush = { clienteId: string; nome: string; slug: string; token: string; termos: Termos };

/** Inscrição do navegador (PushSubscription em JSON) com os campos no formato esperado, ou null. */
export function lerInscricao(i: unknown) {
  const x = i as Inscricao | null;
  const endpoint = typeof x?.endpoint === "string" ? x.endpoint : "";
  const p256dh = typeof x?.keys?.p256dh === "string" ? x.keys.p256dh : "";
  const auth = typeof x?.keys?.auth === "string" ? x.keys.auth : "";
  if (!endpointPushValido(endpoint) || !/^[A-Za-z0-9_-]{20,200}={0,2}$/.test(p256dh) || !/^[A-Za-z0-9_-]{8,100}={0,2}$/.test(auth)) return null;
  return { endpoint, p256dh, auth };
}

/**
 * Guarda a inscrição de notificações do aparelho no cartão. Aparelho novo (ou teste) recebe na hora
 * a notificação de boas-vindas, que confirma que funciona. Usado pelo "Ativar avisos" e pelo cadastro.
 */
export async function guardarInscricao(c: CartaoPush, i: NonNullable<ReturnType<typeof lerInscricao>>, teste = false) {
  const admin = supabaseAdmin();
  const { data: permitido } = await admin.rpc("consumir_limite", { p_chave: `push:${c.clienteId}`, p_maximo: 20, p_janela_segundos: 3600 });
  if (permitido !== true) return "limite" as const;
  const { data: existente } = await admin.from("push_inscricoes").select("cliente_id").eq("endpoint", i.endpoint).maybeSingle();
  if (existente?.cliente_id !== c.clienteId) {
    // teto por cliente: um cartão não precisa de mais que alguns aparelhos (vale também para aparelho que vem de outro cartão)
    const { count } = await admin.from("push_inscricoes").select("id", { count: "exact", head: true }).eq("cliente_id", c.clienteId);
    if ((count ?? 0) >= MAX_INSCRICOES_POR_CLIENTE) return "aparelhos_demais" as const;
  }
  const { error } = await admin.from("push_inscricoes").upsert({ cliente_id: c.clienteId, ...i }, { onConflict: "endpoint" });
  if (error) return "erro" as const;

  if (!existente || teste) {
    after(() =>
      enviarPush(c.clienteId, {
        titulo: c.nome,
        // no vocabulário do negócio: "do restaurante" → "da pousada" / "do bar"
        corpo: traduzir("Pronto! Você vai receber os avisos do restaurante aqui. 🎉", c.termos),
        url: `${SITE_URL}/${c.slug}/cartao/${c.token}`,
        ...iconesPushDo(c.slug, SITE_URL),
      }),
    );
  }
  return "ok" as const;
}
