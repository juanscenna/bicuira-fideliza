import { after } from "next/server";
import { estabelecimentoPorSlug } from "@/lib/publico";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { enviarPush, pushConfigurado } from "@/lib/push";
import { endpointPushValido } from "@/lib/dominio/push";
import { SITE_URL } from "@/lib/env";
import { iconesPushDo } from "@/temas/config";
import { termosDo, traduzir } from "@/temas/vocabulario";

const MAX_INSCRICOES_POR_CLIENTE = 5;

type Inscricao = { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };

async function cartao(req: Request, token: string) {
  const slug = new URL(req.url).searchParams.get("e") ?? "";
  if (!/^[0-9a-f]{48}$/.test(token)) return null;
  const estab = await estabelecimentoPorSlug(slug);
  if (!estab) return null;
  const { data } = await supabaseAdmin()
    .from("clientes")
    .select("id")
    .eq("estabelecimento_id", estab.id)
    .eq("token_cartao", token)
    .is("anonimizado_em", null)
    .maybeSingle();
  return data ? { clienteId: data.id as string, nome: estab.nome, slug, termos: termosDo(estab) } : null;
}

/**
 * O cartão aceitou notificações: guarda a inscrição do navegador.
 * Aparelho novo (ou ?teste=1) recebe na hora uma notificação de boas-vindas, que confirma que funciona.
 */
export async function POST(req: Request, { params }: RouteContext<"/api/push/[token]">) {
  if (!pushConfigurado()) return new Response("Indisponível", { status: 503 });
  const { token } = await params;
  const c = await cartao(req, token);
  if (!c) return new Response("Não encontrado", { status: 404 });

  const i = (await req.json().catch(() => null)) as Inscricao | null;
  const endpoint = typeof i?.endpoint === "string" ? i.endpoint : "";
  const p256dh = typeof i?.keys?.p256dh === "string" ? i.keys.p256dh : "";
  const auth = typeof i?.keys?.auth === "string" ? i.keys.auth : "";
  if (!endpointPushValido(endpoint) || !/^[A-Za-z0-9_-]{20,200}={0,2}$/.test(p256dh) || !/^[A-Za-z0-9_-]{8,100}={0,2}$/.test(auth)) {
    return new Response("Inscrição inválida", { status: 400 });
  }
  const admin = supabaseAdmin();
  const { data: permitido } = await admin.rpc("consumir_limite", {
    p_chave: `push:${c.clienteId}`,
    p_maximo: 20,
    p_janela_segundos: 3600,
  });
  if (permitido !== true) return new Response("Muitas tentativas", { status: 429 });
  const { data: existente } = await admin.from("push_inscricoes").select("id").eq("endpoint", endpoint).maybeSingle();
  if (!existente) {
    // teto por cliente: um cartão não precisa de mais que alguns aparelhos
    const { count } = await admin.from("push_inscricoes").select("id", { count: "exact", head: true }).eq("cliente_id", c.clienteId);
    if ((count ?? 0) >= MAX_INSCRICOES_POR_CLIENTE) return new Response("Aparelhos demais", { status: 409 });
  }
  const { error } = await admin.from("push_inscricoes").upsert({ cliente_id: c.clienteId, endpoint, p256dh, auth }, { onConflict: "endpoint" });
  if (error) return new Response("Erro", { status: 500 });

  if (!existente || new URL(req.url).searchParams.get("teste") === "1") {
    after(() =>
      enviarPush(c.clienteId, {
        titulo: c.nome,
        // no vocabulário do negócio: "do restaurante" → "da pousada" / "do bar"
        corpo: traduzir("Pronto! Você vai receber os avisos do restaurante aqui. 🎉", c.termos),
        url: `${SITE_URL}/${c.slug}/cartao/${token}`,
        ...iconesPushDo(c.slug, SITE_URL),
      }),
    );
  }
  return new Response(null, { status: 204 });
}

/** O cliente desligou as notificações neste aparelho. */
export async function DELETE(req: Request, { params }: RouteContext<"/api/push/[token]">) {
  const { token } = await params;
  const c = await cartao(req, token);
  if (!c) return new Response("Não encontrado", { status: 404 });
  const { endpoint } = ((await req.json().catch(() => ({}))) ?? {}) as { endpoint?: string };
  if (endpoint) await supabaseAdmin().from("push_inscricoes").delete().eq("cliente_id", c.clienteId).eq("endpoint", endpoint);
  return new Response(null, { status: 204 });
}
