"use server";

import { revalidatePath } from "next/cache";
import { exigirDono } from "@/lib/auth";
import { origemDaRequisicao, registrarAuditoria } from "@/lib/auditoria";
import { apagarClientePorId } from "@/lib/lgpd";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { temGrupos } from "@/lib/dominio/planos";
import { lerReais } from "@/lib/dominio/dinheiro";
import { aposMudanca, type EstadoOperacao } from "@/lib/painel/apos-mudanca";

export type Resultado = { ok: true; estado: EstadoOperacao } | { ok: false; erro: string };

const MENSAGENS: Record<string, string> = {
  limite: "",
  // pontos: as mensagens vêm do banco ("O cliente não tem pontos suficientes" etc.)
  incompleto: "A recompensa só pode ser resgatada com o cartão completo.",
  nao_encontrado: "Não encontrado. Atualize a página.",
  inativo: "Estabelecimento desativado. Fale com a Bicuíra.",
  expirado: "Não dá mais para desfazer (passou o tempo ou já houve resgate).",
  plano_invalido: "Esse plano não está disponível.",
  mesmo_plano: "O cliente já está nesse plano.",
  valor_invalido: "Valor inválido.",
  modelo: "Este estabelecimento não usa pontos. Atualize a página.",
  premio_invalido: "Esse prêmio não está disponível. Atualize a página.",
  saldo_insuficiente: "Pontos insuficientes para esse prêmio.",
  sem_motivo: "Escreva o motivo do ajuste.",
  delta_invalido: "Informe quantos pontos (até 100.000).",
};

/** Chama uma função do banco com o login do dono e traduz o resultado para a tela. */
async function operar(funcao: string, args: Record<string, unknown>, revalidar: string[] = []): Promise<Resultado> {
  const { estabelecimento } = await exigirDono();
  const { userAgent, ipHash } = await origemDaRequisicao();
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc(funcao, { ...args, p_user_agent: userAgent, p_ip_hash: ipHash });
  if (error) {
    const [codigo, ...resto] = error.message.split(": ");
    const texto = MENSAGENS[codigo];
    if (texto === undefined) console.error(`[${funcao}]`, error.message);
    return { ok: false, erro: texto || resto.join(": ") || "Não foi possível concluir. Tente de novo." };
  }
  const estado = data as EstadoOperacao;
  await aposMudanca(estabelecimento.id, estado);
  for (const caminho of ["/painel", `/painel/clientes/${estado.cliente_id}`, ...revalidar]) revalidatePath(caminho);
  return { ok: true, estado };
}

export async function registrarVisita(clienteId: string, valorTexto: string, descricao: string): Promise<Resultado> {
  const centavos = lerReais(valorTexto);
  if (centavos === null) return { ok: false, erro: "Digite o valor gasto. Ex.: 42,50" };
  return operar("registrar_visita", { p_cliente: clienteId, p_valor_centavos: centavos, p_descricao: descricao.slice(0, 200) });
}

export async function ajustarCarimbos(clienteId: string, delta: 1 | -1, motivo: string): Promise<Resultado> {
  return operar("ajustar_carimbos", { p_cliente: clienteId, p_delta: delta, p_motivo: motivo.slice(0, 200) });
}

export async function resgatar(clienteId: string): Promise<Resultado> {
  return operar("resgatar", { p_cliente: clienteId });
}

export async function trocarPlano(clienteId: string, plano: "morador" | "turista"): Promise<Resultado> {
  const { estabelecimento } = await exigirDono();
  if (plano === "turista" && !temGrupos(estabelecimento.plano)) return { ok: false, erro: "Separar morador e turista é do plano Profissional." };
  return operar("trocar_plano", { p_cliente: clienteId, p_plano: plano });
}

export async function editarVisita(visitaId: string, valorTexto: string, descricao: string): Promise<Resultado> {
  const centavos = lerReais(valorTexto);
  if (centavos === null) return { ok: false, erro: "Digite o valor gasto. Ex.: 42,50" };
  return operar("editar_visita", { p_visita: visitaId, p_valor_centavos: centavos, p_descricao: descricao.slice(0, 200) });
}

export async function desfazerVisita(visitaId: string): Promise<Resultado> {
  return operar("desfazer_visita", { p_visita: visitaId });
}

/** Remove uma visita lançada por engano (a qualquer momento); o selo dela sai junto, se ainda estiver no cartão. */
export async function removerVisita(visitaId: string): Promise<Resultado> {
  return operar("remover_visita", { p_visita: visitaId }, ["/painel/metricas"]);
}

export async function desfazerAjuste(eventoId: string): Promise<Resultado> {
  return operar("desfazer_ajuste", { p_evento: eventoId });
}

/**
 * Código digitado ou lido no QR → cartão do cliente ou cartão de pousada parceira
 * (só do próprio estabelecimento, pelo RLS).
 */
export async function buscarPorCodigo(codigo: string): Promise<{ href: string } | { erro: string }> {
  const { estabelecimento } = await exigirDono();
  const limpo = codigo.trim().toUpperCase();
  if (!/^[A-HJKMNP-Z]\d{4}$/.test(limpo)) return { erro: "O código tem 1 letra e 4 números. Ex.: K4827" };
  const supabase = await supabaseServidor();
  const { data } = await supabase.from("clientes").select("id").eq("codigo", limpo).is("anonimizado_em", null).maybeSingle();
  if (data) return { href: `/painel/clientes/${data.id}?registrar=1` };
  if (estabelecimento.parceiros_ativo) {
    const { data: pousada } = await supabase.from("parceiros").select("id").eq("codigo", limpo).maybeSingle();
    if (pousada) return { href: `/painel/pousadas/${pousada.id}?registrar=1` };
  }
  return { erro: `Nenhum cartão com o código ${limpo}.` };
}

/**
 * O dono apaga um cliente de vez (cadastro, cartão, visitas e histórico). Confirmação: digitar APAGAR.
 * Só clientes do próprio estabelecimento: a busca usa o login do dono (RLS) antes de apagar.
 */
export async function apagarCliente(clienteId: string, confirmacao: string): Promise<{ ok: true } | { ok: false; erro: string }> {
  const sessao = await exigirDono();
  if (confirmacao.trim().toUpperCase() !== "APAGAR") return { ok: false, erro: "Digite APAGAR para confirmar." };
  if (!/^[0-9a-f-]{36}$/.test(clienteId)) return { ok: false, erro: "Cliente não encontrado." };
  const supabase = await supabaseServidor();
  const { data: cliente } = await supabase
    .from("clientes")
    .select("id, codigo")
    .eq("id", clienteId)
    .eq("estabelecimento_id", sessao.estabelecimento.id)
    .maybeSingle();
  if (!cliente) return { ok: false, erro: "Cliente não encontrado." };

  const r = await apagarClientePorId(cliente.id);
  if (!r.ok) {
    console.error("[apagar-cliente]", r.erro);
    return { ok: false, erro: "Não foi possível apagar agora. Tente de novo." };
  }
  await registrarAuditoria({
    acao: "cliente.apagar",
    userId: sessao.userId,
    estabelecimentoId: sessao.estabelecimento.id,
    alvoTipo: "cliente",
    alvoId: cliente.id,
    antes: { codigo: cliente.codigo }, // só o código: nome e telefone não ficam guardados
    depois: { pedido_por: "dono" },
  });
  for (const caminho of ["/painel", "/painel/clientes", "/painel/metricas"]) revalidatePath(caminho);
  return { ok: true };
}

/* ------------------------------------------------------------------------- */
/* Pontos                                                                     */
/* ------------------------------------------------------------------------- */

export async function registrarVisitaPontos(clienteId: string, valorTexto: string, descricao: string): Promise<Resultado> {
  const centavos = lerReais(valorTexto);
  if (centavos === null) return { ok: false, erro: "Digite o valor gasto. Ex.: 42,50" };
  return operar("registrar_visita_pontos", { p_cliente: clienteId, p_valor_centavos: centavos, p_descricao: descricao.slice(0, 200) });
}

export async function ajustarPontos(clienteId: string, delta: number, motivo: string): Promise<Resultado> {
  if (!Number.isInteger(delta) || delta === 0) return { ok: false, erro: "Informe quantos pontos." };
  return operar("ajustar_pontos", { p_cliente: clienteId, p_delta: delta, p_motivo: motivo.slice(0, 200) });
}

export async function resgatarPremio(clienteId: string, premioId: string): Promise<Resultado> {
  return operar("resgatar_premio", { p_cliente: clienteId, p_premio: premioId });
}

export async function desfazerEventoPontos(eventoId: string): Promise<Resultado> {
  return operar("desfazer_evento_pontos", { p_evento: eventoId });
}

/** Remove uma visita (também é o "Desfazer" logo depois de registrar); os pontos dela saem do saldo. */
export async function removerVisitaPontos(visitaId: string): Promise<Resultado> {
  return operar("remover_visita_pontos", { p_visita: visitaId }, ["/painel/metricas"]);
}

export async function editarVisitaPontos(visitaId: string, valorTexto: string, descricao: string): Promise<Resultado> {
  const centavos = lerReais(valorTexto);
  if (centavos === null) return { ok: false, erro: "Digite o valor gasto. Ex.: 42,50" };
  return operar("editar_visita_pontos", { p_visita: visitaId, p_valor_centavos: centavos, p_descricao: descricao.slice(0, 200) });
}
