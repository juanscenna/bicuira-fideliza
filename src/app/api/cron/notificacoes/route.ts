// Tarefa agendada: envia campanhas cuja hora chegou e, em horário comercial, as automáticas diárias.
// Chamada a cada 5 min pelo pg_cron do Supabase (e uma vez por dia pelo Vercel Cron, como reserva).
// Protegida por CRON_SECRET (cabeçalho "Authorization: Bearer <segredo>").
import { timingSafeEqual } from "node:crypto";
import { rotinaDeCobranca } from "@/lib/cobranca";
import { processarCampanhasVencidas } from "@/lib/notificacoes/campanhas";
import { processarAutomaticasDiarias } from "@/lib/notificacoes/automaticas";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { atualizarCartoesDaCasa } from "@/lib/wallet";
import { horarioComercial } from "@/lib/notificacoes/regras";

export const maxDuration = 60;

function autorizado(req: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) return false;
  const a = Buffer.from(req.headers.get("authorization") ?? "");
  const b = Buffer.from(`Bearer ${segredo}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function executar(req: Request) {
  if (!autorizado(req)) return new Response("Não autorizado", { status: 401 });
  // mensalidades (docs/COBRANCA.md): antes de conferir os planos, para um pagamento de agora já valer
  await rotinaDeCobranca().catch((erro) => console.error("[cron] cobrança", erro));
  // plano trocado, fim do teste e limite de clientes (docs/PLANOS-SAAS.md)
  const { data: mudaram, error: erroPlanos } = await supabaseAdmin().rpc("conferir_planos");
  if (erroPlanos) console.error("[cron] planos", erroPlanos.message);
  // prêmios com mudança marcada (docs/EDITOR-CARTAO.md): vale a partir daqui, no cartão e no Wallet
  const { data: casas, error } = await supabaseAdmin().rpc("aplicar_premios_agendados");
  if (error) console.error("[cron] prêmios", error.message);
  for (const casa of new Set([...(casas ?? []), ...(mudaram ?? [])] as string[])) await atualizarCartoesDaCasa(casa).catch((erro) => console.error("[cron] cartões", casa, erro));
  const campanhas = await processarCampanhasVencidas().catch((erro) => {
    console.error("[cron] campanhas", erro);
    return { campanhas: 0, enviados: 0, erro: true };
  });
  const automaticas = horarioComercial() ? await processarAutomaticasDiarias() : { enviados: 0, foraDoHorario: true };
  return Response.json({ campanhas, automaticas });
}

export const GET = executar;
export const POST = executar;
