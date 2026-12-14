"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirDono } from "@/lib/auth";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { lerPercentual, lerReais } from "@/lib/dominio/dinheiro";
import type { EstadoForm } from "@/app/admin/acoes";

const MENSAGENS: Record<string, string> = {
  sem_parceiros: "Cartões de pousada não estão ligados. Fale com a Bicuíra.",
  inativo: "Estabelecimento desativado. Fale com a Bicuíra.",
  nao_encontrado: "Não encontrado. Atualize a página.",
  parceiro_inativo: "Esta pousada está desativada. Reative em “Editar pousada”.",
  mes_pago: "",
  mes_aberto: "O mês ainda não terminou: marque como pago a partir do dia 1º.",
  nome_invalido: "Escreva o nome da pousada.",
  percentual_invalido: "Informe o cashback, como 10.",
  valor_invalido: "Valor inválido.",
};

function texto(form: FormData, campo: string) {
  return String(form.get(campo) ?? "").trim();
}

/** Chama a função do banco com o login do dono; erro → mensagem para a tela. */
async function chamar(funcao: string, args: Record<string, unknown>) {
  const { estabelecimento } = await exigirDono();
  if (!estabelecimento.parceiros_ativo) return { erro: MENSAGENS.sem_parceiros, data: null };
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc(funcao, args);
  if (error) {
    const [codigo, ...resto] = error.message.split(": ");
    const msg = MENSAGENS[codigo];
    if (msg === undefined) console.error(`[${funcao}]`, error.message);
    return { erro: msg || resto.join(": ") || "Não foi possível concluir. Tente de novo.", data: null };
  }
  return { erro: null, data };
}

function revalidar(id?: string) {
  revalidatePath("/painel/pousadas");
  if (id) revalidatePath(`/painel/pousadas/${id}`);
  revalidatePath("/painel/metricas");
}

export async function criarPousada(_anterior: EstadoForm, form: FormData): Promise<EstadoForm> {
  const nome = texto(form, "nome");
  const percentual = lerPercentual(texto(form, "percentual"));
  const erros: Record<string, string> = {};
  if (nome.length < 2) erros.nome = "Escreva o nome da pousada.";
  if (percentual === null || percentual <= 0) erros.percentual = "Informe o cashback, como 10.";
  if (Object.keys(erros).length) return { erros, mensagem: "Confira os campos destacados." };

  const { erro, data } = await chamar("criar_parceiro", { p_nome: nome, p_percentual: percentual, p_contato: texto(form, "contato") });
  if (erro) return { mensagem: erro };
  revalidar();
  redirect(`/painel/pousadas/${data}?criada=1`);
}

export async function editarPousada(id: string, _anterior: EstadoForm, form: FormData): Promise<EstadoForm> {
  const nome = texto(form, "nome");
  const percentual = lerPercentual(texto(form, "percentual"));
  const erros: Record<string, string> = {};
  if (nome.length < 2) erros.nome = "Escreva o nome da pousada.";
  if (percentual === null || percentual <= 0) erros.percentual = "Informe o cashback, como 10.";
  if (Object.keys(erros).length) return { erros, mensagem: "Confira os campos destacados." };

  const { erro } = await chamar("editar_parceiro", {
    p_parceiro: id,
    p_nome: nome,
    p_percentual: percentual,
    p_contato: texto(form, "contato"),
    p_ativo: form.get("ativo") === "on",
  });
  if (erro) return { mensagem: erro };
  revalidar(id);
  return { ok: true, mensagem: "Pousada atualizada." };
}

export async function lancarGasto(id: string, _anterior: EstadoForm, form: FormData): Promise<EstadoForm> {
  const centavos = lerReais(texto(form, "valor"));
  if (!centavos) return { erros: { valor: "Digite o valor gasto. Ex.: 42,50" }, mensagem: "Confira o valor." };
  const { erro } = await chamar("registrar_gasto_parceiro", {
    p_parceiro: id,
    p_valor_centavos: centavos,
    p_descricao: texto(form, "descricao").slice(0, 200),
  });
  if (erro) return { mensagem: erro };
  revalidar(id);
  return { ok: true, mensagem: "Lançado no cartão da pousada." };
}

export async function removerGasto(id: string, gastoId: string): Promise<{ erro: string | null }> {
  const { erro } = await chamar("remover_gasto_parceiro", { p_gasto: gastoId });
  if (!erro) revalidar(id);
  return { erro };
}

export async function marcarPago(id: string, mes: string, pago: boolean): Promise<{ erro: string | null }> {
  const { erro } = await chamar(pago ? "marcar_mes_pago" : "desmarcar_mes_pago", { p_parceiro: id, p_mes: mes });
  if (!erro) revalidar(id);
  return { erro };
}
