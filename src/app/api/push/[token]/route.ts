import { estabelecimentoPorSlug } from "@/lib/publico";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { pushConfigurado } from "@/lib/push";
import { guardarInscricao, lerInscricao } from "@/lib/push-inscricao";
import { termosDo } from "@/temas/vocabulario";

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
  return data ? { clienteId: data.id as string, nome: estab.nome, slug, token, termos: termosDo(estab) } : null;
}

const FALHAS = {
  limite: ["Muitas tentativas", 429],
  aparelhos_demais: ["Aparelhos demais", 409],
  erro: ["Erro", 500],
} as const;

/**
 * O cartão aceitou notificações: guarda a inscrição do navegador.
 * Aparelho novo (ou ?teste=1) recebe na hora uma notificação de boas-vindas, que confirma que funciona.
 */
export async function POST(req: Request, { params }: RouteContext<"/api/push/[token]">) {
  if (!pushConfigurado()) return new Response("Indisponível", { status: 503 });
  const { token } = await params;
  const c = await cartao(req, token);
  if (!c) return new Response("Não encontrado", { status: 404 });

  const i = lerInscricao(await req.json().catch(() => null));
  if (!i) return new Response("Inscrição inválida", { status: 400 });
  const r = await guardarInscricao(c, i, new URL(req.url).searchParams.get("teste") === "1");
  if (r === "ok") return new Response(null, { status: 204 });
  const [texto, status] = FALHAS[r];
  return new Response(texto, { status });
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
