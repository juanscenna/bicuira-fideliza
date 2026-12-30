import "server-only";
import { avisarAparelhosApple } from "./apple";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { walletVisivel } from "./config";
import { dadosPorCliente } from "./dados";
import { atualizarClasseGoogle, atualizarObjetoGoogle, type ResultadoGoogle } from "./google";

/**
 * Atualiza o cartão do cliente no Apple Wallet (push → o iPhone busca a versão nova)
 * e no Google Wallet (PATCH do objeto). Sem credenciais, só registra em log.
 */
export async function atualizarWallet(clienteId: string) {
  if (!walletVisivel()) return; // piloto só com cartão web
  const d = await dadosPorCliente(clienteId);
  if (!d) return;
  await Promise.allSettled([avisarAparelhosApple(d.serial), atualizarObjetoGoogle(d)]).then((r) =>
    r.forEach((x) => x.status === "rejected" && console.error("[wallet]", x.reason)),
  );
}

/** Atualiza todos os cartões de um estabelecimento (ex.: mudou logo, cor ou regras). */
export async function atualizarWalletDoEstabelecimento(clienteIds: string[]) {
  if (!walletVisivel() || !clienteIds.length) return;
  // a classe (nome, logo, cor e título no topo) é uma só por estabelecimento: sem isso, só mudaria quando
  // alguém tocasse de novo em "Salvar no Google Wallet"
  const d = await dadosPorCliente(clienteIds[0]);
  if (d) await atualizarClasseGoogle(d).catch((erro) => console.error("[wallet:google] classe", erro));
  for (const id of clienteIds) await atualizarWallet(id);
}

/**
 * Atualiza agora, no Google Wallet, a classe (nome, logo, cor, título) e todos os cartões salvos de um
 * estabelecimento, e devolve o que o Google respondeu (botão do /admin, para conferir quando algo não muda).
 */
export async function sincronizarGoogleDoEstabelecimento(clienteIds: string[]) {
  if (!walletVisivel()) return { classe: { ok: false, status: 0, erro: "Wallet desligado (WALLET_ATIVO)." } as ResultadoGoogle, cartoes: 0, erros: [] as string[] };
  const dados = (await Promise.all(clienteIds.map((id) => dadosPorCliente(id)))).filter((d) => d !== null);
  if (!dados.length) return { classe: null, cartoes: 0, erros: [] as string[] };
  const classe = await atualizarClasseGoogle(dados[0]).catch((e: Error) => ({ ok: false, status: 0, erro: e.message }) as ResultadoGoogle);
  let cartoes = 0;
  const erros: string[] = [];
  for (const d of dados) {
    const r = await atualizarObjetoGoogle(d).catch((e: Error) => ({ ok: false, status: 0, erro: e.message }) as ResultadoGoogle);
    if (r?.ok) cartoes++;
    else if (r) erros.push(`${d.codigo}: ${r.status} ${r.erro}`);
  }
  return { classe, cartoes, erros };
}

/** Visual, regra ou prêmio da casa mudou: marca versão nova em todos os cartões salvos e avisa Apple e Google. */
export async function atualizarCartoesDaCasa(estabelecimentoId: string) {
  const admin = supabaseAdmin();
  const { data: passes, error } = await admin.from("passes").select("cliente_id, versao").eq("estabelecimento_id", estabelecimentoId);
  if (error) throw new Error(error.message);
  for (const p of passes ?? []) {
    await admin.from("passes").update({ versao: p.versao + 1, atualizado_em: new Date().toISOString() }).eq("cliente_id", p.cliente_id);
  }
  await atualizarWalletDoEstabelecimento((passes ?? []).map((p) => p.cliente_id));
}
