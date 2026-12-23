// Botão "Adicionar ao Google Wallet": cria/atualiza a classe do estabelecimento e redireciona
// para o link oficial de salvar (JWT assinado pela conta de serviço). ?e=slug
import { dadosPorToken } from "@/lib/wallet/dados";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { linkSalvarGoogle } from "@/lib/wallet/google";
import { googleConfigurado, walletVisivel } from "@/lib/wallet/config";

export async function GET(req: Request, { params }: RouteContext<"/api/wallet/google/salvar/[token]">) {
  const { token } = await params;
  if (!walletVisivel()) return new Response("Não encontrado", { status: 404 });
  if (!googleConfigurado()) return new Response("Wallet ainda não configurado", { status: 503 });
  const d = await dadosPorToken(token, new URL(req.url).searchParams.get("e") ?? "");
  if (!d) return new Response("Cartão não encontrado", { status: 404 });
  // cada pedido usa a cota do Google, que é uma só para todos os estabelecimentos
  const { data: permitido } = await supabaseAdmin().rpc("consumir_limite", { p_chave: `google-salvar:${d.clienteId}`, p_maximo: 10, p_janela_segundos: 600 });
  if (permitido !== true) return new Response("Muitas tentativas seguidas. Espere alguns minutos e tente de novo.", { status: 429 });
  try {
    return Response.redirect(await linkSalvarGoogle(d), 302);
  } catch (erro) {
    console.error("[wallet:google]", erro);
    return new Response("Não foi possível abrir o Google Wallet agora. Tente de novo em instantes.", { status: 502 });
  }
}
