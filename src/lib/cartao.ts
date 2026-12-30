import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** O que o cartão do cliente mostra (cartão web e, depois, Wallet). Só dados do próprio cliente. */
export type EstadoCartao = {
  nome: string;
  codigo: string;
  plano: "morador" | "turista";
  carimbos: number;
  meta: number;
  recompensa: string;
  recompensaDisponivel: boolean;
  /** regra da casa já mudou e este cartão termina na antiga: o que vale no próximo */
  proximaRegra: { meta: number; recompensa: string } | null;
  mensagem: string | null;
  mensagemEm: string | null;
  versao: number;
  /** modelo de fidelidade do estabelecimento */
  modelo: "selos" | "pontos";
  /** pontos: saldo atual e escada de prêmios ativos (do mais barato ao mais caro) */
  saldo: number;
  premios: { id: string; nome: string; pontos: number }[];
  /** pontos: prêmios que ficam mais caros (`para`) ou saem da lista (`para` null), com a data */
  mudancas: { nome: string; de: number; para: number | null; em: string }[];
};

const TOKEN_VALIDO = /^[0-9a-f]{48}$/;

/** Busca o cartão pelo token secreto, conferindo que é do estabelecimento do endereço. */
export async function carregarCartao(estabelecimentoId: string, token: string): Promise<EstadoCartao | null> {
  if (!TOKEN_VALIDO.test(token)) return null;
  const admin = supabaseAdmin();
  const { data: c } = await admin
    .from("clientes")
    .select("id, nome, codigo, plano_tipo, carimbos_atuais, regra_meta, regra_recompensa, saldo, recompensa_desde, anonimizado_em, passes (versao, mensagem_atual, mensagem_em), estabelecimentos (modelo)")
    .eq("token_cartao", token)
    .eq("estabelecimento_id", estabelecimentoId)
    .maybeSingle();
  if (!c || c.anonimizado_em) return null;

  const modelo = ((c.estabelecimentos as unknown as { modelo: string } | null)?.modelo === "pontos" ? "pontos" : "selos") as EstadoCartao["modelo"];
  const [{ data: plano }, { data: premios }] = await Promise.all([
    admin.from("planos").select("carimbos_meta, recompensa_texto").eq("estabelecimento_id", estabelecimentoId).eq("tipo", c.plano_tipo).single(),
    modelo === "pontos"
      ? admin.from("premios").select("id, nome, pontos, pontos_novo, mudanca_em").eq("estabelecimento_id", estabelecimentoId).eq("ativo", true).order("pontos")
      : Promise.resolve({ data: [] as { id: string; nome: string; pontos: number; pontos_novo: number | null; mudanca_em: string | null }[] }),
  ]);
  const pass = (Array.isArray(c.passes) ? c.passes[0] : c.passes) as
    | { versao: number; mensagem_atual: string | null; mensagem_em: string | null }
    | null;
  const atual = { meta: plano?.carimbos_meta ?? 10, recompensa: plano?.recompensa_texto ?? "" };
  const meta = c.regra_meta ?? atual.meta;
  const recompensa = c.regra_recompensa ?? atual.recompensa;

  return {
    nome: c.nome,
    codigo: c.codigo,
    plano: c.plano_tipo as EstadoCartao["plano"],
    carimbos: Math.min(c.carimbos_atuais, meta),
    meta,
    recompensa,
    recompensaDisponivel: c.carimbos_atuais >= meta,
    proximaRegra: atual.meta !== meta || atual.recompensa !== recompensa ? atual : null,
    mensagem: pass?.mensagem_atual ?? null,
    mensagemEm: pass?.mensagem_em ?? null,
    versao: pass?.versao ?? 1,
    modelo,
    saldo: c.saldo ?? 0,
    premios: (premios ?? []).map(({ id, nome, pontos }) => ({ id, nome, pontos })),
    mudancas: (premios ?? []).filter((p) => p.mudanca_em).map((p) => ({ nome: p.nome, de: p.pontos, para: p.pontos_novo, em: p.mudanca_em! })),
  };
}

/** Se o cliente aceitou novidades e promoções (para mostrar o botão certo no cartão). */
export async function novidadesAceitas(estabelecimentoId: string, token: string) {
  if (!TOKEN_VALIDO.test(token)) return false;
  const { data } = await supabaseAdmin()
    .from("clientes")
    .select("novidades_aceitas_em")
    .eq("estabelecimento_id", estabelecimentoId)
    .eq("token_cartao", token)
    .is("anonimizado_em", null)
    .maybeSingle();
  return Boolean(data?.novidades_aceitas_em);
}

/** Id do cliente dono do cartão (token secreto + estabelecimento do endereço), ou null. */
export async function clientePorToken(estabelecimentoId: string, token: string) {
  if (!TOKEN_VALIDO.test(token)) return null;
  const { data } = await supabaseAdmin()
    .from("clientes")
    .select("id")
    .eq("estabelecimento_id", estabelecimentoId)
    .eq("token_cartao", token)
    .is("anonimizado_em", null)
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}
