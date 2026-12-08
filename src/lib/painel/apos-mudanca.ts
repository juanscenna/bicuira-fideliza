import "server-only";
import { after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { avisarCartoes } from "@/lib/tempo-real-servidor";
import { atualizarWallet } from "@/lib/wallet";
import { automaticasDaOperacao } from "@/lib/notificacoes/automaticas";

export type EstadoOperacao = {
  cliente_id: string;
  /** só nas operações de pontos */
  modelo?: "pontos";
  saldo?: number;
  pontos?: number;
  proximo?: { nome: string; pontos: number; faltam: number } | null;
  nome: string;
  carimbos: number;
  meta: number;
  recompensa: string;
  recompensa_disponivel: boolean;
  plano: "morador" | "turista";
  visita_id?: string;
  evento_id?: string;
  gerou_carimbo?: boolean;
  motivo?: "abaixo_minimo" | "cartao_cheio" | null;
  completou?: boolean;
  falta_um?: boolean;
  aviso?: "resgate_posterior" | "cartao_cheio" | "pontos_usados" | null;
  delta?: number;
  recompensa_entregue?: string;
};

/**
 * Depois de qualquer mudança no cartão:
 *  1. avisa o cartão web aberto (tempo real), na hora;
 *  2. atualiza Apple/Google Wallet depois de responder ao painel (não atrasa o caixa).
 *  3. dispara "falta pouco" / "recompensa disponível", se estiverem ligadas.
 */
export async function aposMudanca(estabelecimentoId: string, estado: EstadoOperacao) {
  // o token do cartão não vem mais do banco para o painel: busca aqui, no servidor
  const { data: c } = await supabaseAdmin().from("clientes").select("token_cartao").eq("id", estado.cliente_id).maybeSingle();
  if (c?.token_cartao) await avisarCartoes([c.token_cartao]);
  after(async () => {
    await atualizarWallet(estado.cliente_id);
    await automaticasDaOperacao(estabelecimentoId, estado).catch((e) => console.error("[automáticas]", e));
  });
}
