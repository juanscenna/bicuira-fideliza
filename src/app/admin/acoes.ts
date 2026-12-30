"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { atualizarCartoesDaCasa, sincronizarGoogleDoEstabelecimento } from "@/lib/wallet";
import { redirect } from "next/navigation";
import { exigirSuperAdmin } from "@/lib/auth";
import { assinaturaDaCasa, cancelarAssinatura } from "@/lib/cobranca";
import { registrarAuditoria } from "@/lib/auditoria";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { apagarClientePorId } from "@/lib/lgpd";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { lerPercentual, lerReais } from "@/lib/dominio/dinheiro";
import { ehPlano } from "@/lib/dominio/planos";
import type { TipoNegocio } from "@/lib/dominio/negocio";
import { validarEstabelecimento, type DadosEstabelecimento, type ErrosForm, type Modelo, type PremioForm } from "@/lib/dominio/estabelecimento";
import { carregarEstabelecimento, donosDoEstabelecimento } from "@/lib/admin/dados";

export type EstadoForm = { erros?: ErrosForm; mensagem?: string; ok?: boolean };

function texto(form: FormData, campo: string) {
  return String(form.get(campo) ?? "").trim();
}
function inteiro(form: FormData, campo: string) {
  const v = texto(form, campo);
  return /^\d+$/.test(v) ? Number(v) : NaN;
}
function opcional(form: FormData, campo: string) {
  return texto(form, campo) || null;
}

/** Prêmios vêm do editor como JSON num campo escondido. */
function lerPremios(form: FormData): PremioForm[] {
  try {
    const lista = JSON.parse(texto(form, "premios") || "[]");
    if (!Array.isArray(lista)) return [];
    return lista.slice(0, 50).map((p) => ({
      id: typeof p?.id === "string" && /^[0-9a-f-]{36}$/.test(p.id) ? p.id : undefined,
      nome: String(p?.nome ?? "").trim(),
      pontos: Number(p?.pontos),
      ativo: p?.ativo !== false,
    }));
  } catch {
    return [];
  }
}

function lerFormulario(form: FormData): DadosEstabelecimento {
  const modelo = (texto(form, "modelo") || "selos") as Modelo;
  return {
    nome: texto(form, "nome"),
    slug: texto(form, "slug").toLowerCase(),
    tipo_negocio: texto(form, "tipo_negocio") as TipoNegocio,
    modelo,
    pontos_por_real: modelo === "pontos" ? inteiro(form, "pontos_por_real") : 1,
    valor_alerta_centavos: modelo === "pontos" ? (lerReais(texto(form, "valor_alerta")) ?? NaN) : 30000,
    percentual_consumo: modelo === "pontos" ? (lerPercentual(texto(form, "percentual_consumo")) ?? NaN) : 1.5,
    premios: modelo === "pontos" ? lerPremios(form) : [],
    parceiros_ativo: form.get("parceiros_ativo") === "on",
    // pousada: 1 selo por estadia, sem gasto mínimo
    gasto_minimo_centavos: texto(form, "tipo_negocio") === "pousada" ? 0 : (lerReais(texto(form, "gasto_minimo")) ?? NaN),
    dias_inatividade: form.get("inatividade_sem_limite") === "on" ? null : inteiro(form, "dias_inatividade"),
    max_personalizadas_semana: inteiro(form, "max_personalizadas_semana"),
    contato_privacidade: opcional(form, "contato_privacidade"),
    ativo: form.get("ativo") === "on",
    cobranca_plano: opcional(form, "cobranca_plano"),
    cobranca_status: opcional(form, "cobranca_status"),
    cobranca_vencimento: opcional(form, "cobranca_vencimento"),
    morador: {
      ativo: form.get("morador_ativo") === "on",
      carimbos_meta: inteiro(form, "morador_meta"),
      recompensa_texto: texto(form, "morador_recompensa"),
    },
    turista: {
      ativo: form.get("turista_ativo") === "on",
      carimbos_meta: inteiro(form, "turista_meta"),
      recompensa_texto: texto(form, "turista_recompensa"),
    },
  };
}

/** Cria (sem id) ou atualiza um estabelecimento com seus dois planos. O visual vem do tema (src/temas). */
export async function salvarEstabelecimento(
  id: string | null,
  _anterior: EstadoForm,
  form: FormData,
): Promise<EstadoForm> {
  const sessao = await exigirSuperAdmin();
  const dados = lerFormulario(form);
  const erros = validarEstabelecimento(dados);

  if (Object.keys(erros).length > 0) return { erros, mensagem: "Confira os campos destacados." };

  const supabase = await supabaseServidor();
  const { morador, turista, premios, ...estab } = dados;
  const antes = id ? await carregarEstabelecimento(id) : null;

  let estabelecimentoId = id;
  if (id) {
    const { error } = await supabase.from("estabelecimentos").update(estab).eq("id", id);
    if (error) return erroBanco(error);
  } else {
    const { data, error } = await supabase.from("estabelecimentos").insert(estab).select("id").single();
    if (error) return erroBanco(error);
    estabelecimentoId = data.id;
  }

  for (const [tipo, plano] of [["morador", morador], ["turista", turista]] as const) {
    const { error } = await supabase
      .from("planos")
      .upsert({ estabelecimento_id: estabelecimentoId, tipo, ...plano }, { onConflict: "estabelecimento_id,tipo" });
    if (error) return erroBanco(error);
  }

  // prêmios (só no modelo pontos; trocar para selos mantém os prêmios guardados)
  if (dados.modelo === "pontos") {
    const erro = await salvarPremios(supabase, estabelecimentoId!, premios);
    if (erro) return { mensagem: `Não foi possível salvar os prêmios: ${erro}` };
  }

  await registrarAuditoria({
    acao: id ? "estabelecimento.editar" : "estabelecimento.criar",
    userId: sessao.userId,
    estabelecimentoId,
    alvoTipo: "estabelecimento",
    alvoId: estabelecimentoId!,
    antes,
    depois: dados,
  });

  if (id) {
    // nome ou regras mudaram: os cartões no Wallet precisam ser atualizados
    after(() => atualizarCartoesDaCasa(id).catch((erro) => console.error("[admin] cartões", erro)));
  }

  revalidatePath("/admin");
  if (!id) redirect(`/admin/${estabelecimentoId}?criado=1`);
  revalidatePath(`/admin/${id}`);
  return { ok: true, mensagem: "Alterações salvas." };
}

/** Atualiza a escada de prêmios: altera os existentes, cria os novos e apaga os que saíram da lista. */
async function salvarPremios(supabase: Awaited<ReturnType<typeof supabaseServidor>>, estabelecimentoId: string, premios: PremioForm[]) {
  const { data: atuais, error } = await supabase.from("premios").select("id").eq("estabelecimento_id", estabelecimentoId);
  if (error) return error.message;
  const manter = new Set(premios.map((p) => p.id).filter(Boolean));
  const sair = (atuais ?? []).map((p) => p.id as string).filter((id) => !manter.has(id));
  if (sair.length) {
    // o histórico guarda o nome do prêmio trocado: apagar não perde o registro
    const r = await supabase.from("premios").delete().in("id", sair);
    if (r.error) return r.error.message;
  }
  for (const p of premios) {
    const linha = { estabelecimento_id: estabelecimentoId, nome: p.nome.trim(), pontos: p.pontos, ativo: p.ativo, pontos_novo: null, mudanca_em: null };
    const r = p.id && (atuais ?? []).some((a) => a.id === p.id)
      ? await supabase.from("premios").update(linha).eq("id", p.id).eq("estabelecimento_id", estabelecimentoId)
      : await supabase.from("premios").insert(linha);
    if (r.error) return r.error.message;
  }
  return null;
}

function erroBanco(error: { code?: string; message: string }): EstadoForm {
  if (error.code === "23505") return { erros: { slug: "Esse endereço já está em uso." }, mensagem: "Confira os campos destacados." };
  return { mensagem: `Não foi possível salvar: ${error.message}` };
}

/** Cria o login do dono (e-mail + senha inicial) e liga ao estabelecimento. */
export async function criarLoginDono(estabelecimentoId: string, _a: EstadoForm, form: FormData): Promise<EstadoForm> {
  const sessao = await exigirSuperAdmin();
  const email = texto(form, "email").toLowerCase();
  const senha = String(form.get("senha") ?? "");
  const erros: ErrosForm = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) erros.email = "Informe um e-mail válido.";
  if (senha.length < 8) erros.senha = "A senha precisa ter pelo menos 8 caracteres.";
  if (Object.keys(erros).length) return { erros };

  if (!(await carregarEstabelecimento(estabelecimentoId))) return { mensagem: "Estabelecimento não encontrado." };

  const admin = supabaseAdmin();
  const { data, error } = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error || !data.user) {
    const jaExiste = /already|registered|exists/i.test(error?.message ?? "");
    return { erros: { email: jaExiste ? "Já existe um login com esse e-mail." : `Erro: ${error?.message}` } };
  }

  const { error: erroPerfil } = await admin
    .from("perfis")
    .insert({ user_id: data.user.id, papel: "dono", estabelecimento_id: estabelecimentoId });
  if (erroPerfil) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { mensagem: `Não foi possível ligar o login: ${erroPerfil.message}` };
  }

  await registrarAuditoria({
    acao: "dono.criar_login",
    userId: sessao.userId,
    estabelecimentoId,
    alvoTipo: "usuario",
    alvoId: data.user.id,
    depois: { email },
  });
  // a seção passa a mostrar o login criado; o aviso vem pela URL
  redirect(`/admin/${estabelecimentoId}?dono=criado`);
}

/** Define uma nova senha para o dono (ele esqueceu, ou na entrega do sistema). */
export async function redefinirSenhaDono(
  estabelecimentoId: string,
  userId: string,
  _a: EstadoForm,
  form: FormData,
): Promise<EstadoForm> {
  const sessao = await exigirSuperAdmin();
  const senha = String(form.get("senha") ?? "");
  if (senha.length < 8) return { erros: { senha: "A senha precisa ter pelo menos 8 caracteres." } };

  const donos = await donosDoEstabelecimento(estabelecimentoId);
  if (!donos.some((d) => d.userId === userId)) return { mensagem: "Esse login não pertence a este estabelecimento." };

  const { error } = await supabaseAdmin().auth.admin.updateUserById(userId, { password: senha });
  if (error) return { mensagem: `Não foi possível trocar a senha: ${error.message}` };

  await registrarAuditoria({
    acao: "dono.redefinir_senha",
    userId: sessao.userId,
    estabelecimentoId,
    alvoTipo: "usuario",
    alvoId: userId,
  });
  return { ok: true, mensagem: "Senha redefinida. Passe a nova senha ao dono." };
}

/**
 * Remove o login do dono (ex.: um login de teste, ou trocar o e-mail do dono). Apaga só o usuário:
 * clientes, cartões, visitas e histórico do estabelecimento continuam; nos registros, "quem fez" fica vazio.
 * Depois a seção volta a mostrar "Criar login do dono".
 */
export async function removerLoginDono(estabelecimentoId: string, userId: string, _a: EstadoForm, form: FormData): Promise<EstadoForm> {
  const sessao = await exigirSuperAdmin();
  if (texto(form, "confirmacao").toUpperCase() !== "REMOVER") return { erros: { confirmacao: "Digite REMOVER para confirmar." } };

  // só um login de dono deste estabelecimento (nunca um super admin)
  const donos = await donosDoEstabelecimento(estabelecimentoId);
  const dono = donos.find((d) => d.userId === userId);
  if (!dono) return { mensagem: "Esse login não pertence a este estabelecimento." };

  const { error } = await supabaseAdmin().auth.admin.deleteUser(userId);
  if (error) return { mensagem: `Não foi possível remover o login: ${error.message}` };

  await registrarAuditoria({
    acao: "dono.remover_login",
    userId: sessao.userId,
    estabelecimentoId,
    alvoTipo: "usuario",
    alvoId: userId,
    antes: { email: dono.email },
  });
  redirect(`/admin/${estabelecimentoId}?dono=removido`);
}

/** LGPD: apaga o cliente de vez (cadastro, cartão, visitas e histórico) e encerra o cartão no Wallet. */
export async function anonimizarCliente(estabelecimentoId: string, _a: EstadoForm, form: FormData): Promise<EstadoForm> {
  const sessao = await exigirSuperAdmin();
  const busca = texto(form, "busca");
  const confirmacao = texto(form, "confirmacao").toUpperCase();
  if (!busca) return { erros: { busca: "Informe o código do cartão ou o telefone." } };
  if (confirmacao !== "APAGAR") return { erros: { confirmacao: "Digite APAGAR para confirmar." } };

  const admin = supabaseAdmin();
  const digitos = busca.replace(/\D/g, "");
  const telefone = digitos.length >= 10 ? `+55${digitos.slice(-11)}` : null;
  const codigo = busca.toUpperCase();
  let consulta = admin
    .from("clientes")
    .select("id, nome, codigo, telefone")
    .eq("estabelecimento_id", estabelecimentoId)
    .is("anonimizado_em", null);
  consulta = telefone ? consulta.eq("telefone", telefone) : consulta.eq("codigo", codigo);
  const { data: cliente } = await consulta.maybeSingle();
  if (!cliente) return { erros: { busca: "Nenhum cliente ativo encontrado com esse código ou telefone." } };

  const r = await apagarClientePorId(cliente.id);
  if (!r.ok) return { mensagem: `Não foi possível apagar: ${r.erro}` };

  await registrarAuditoria({
    acao: "cliente.apagar",
    userId: sessao.userId,
    estabelecimentoId,
    alvoTipo: "cliente",
    alvoId: cliente.id,
    antes: { codigo: cliente.codigo },
  });
  return { ok: true, mensagem: `Cliente ${cliente.codigo} apagado de vez.` };
}

/** Atualiza agora o Google Wallet do estabelecimento e mostra o que o Google respondeu. */
export async function atualizarGoogleWalletAgora(estabelecimentoId: string): Promise<EstadoForm> {
  await exigirSuperAdmin();
  const { data: passes } = await supabaseAdmin()
    .from("passes")
    .select("cliente_id")
    .eq("estabelecimento_id", estabelecimentoId)
    .not("google_object_id", "is", null);
  const ids = (passes ?? []).map((p) => p.cliente_id as string);
  if (!ids.length) return { mensagem: "Nenhum cliente deste estabelecimento salvou o cartão no Google Wallet ainda." };
  const r = await sincronizarGoogleDoEstabelecimento(ids);
  const partes = [
    r.classe === null ? null : r.classe.ok ? "Nome, logo e cor: atualizados." : `Nome, logo e cor: o Google recusou (${r.classe.status}): ${r.classe.erro}`,
    `Cartões atualizados: ${r.cartoes} de ${ids.length}.`,
    ...r.erros.map((e) => `Recusado: ${e}`),
  ].filter(Boolean);
  return { ok: (r.classe?.ok ?? true) && r.erros.length === 0, mensagem: partes.join(" ") };
}

/** Muda o plano da casa na hora (enquanto não há cobrança automática, é assim que o dono sobe de plano). */
export async function mudarPlano(estabelecimentoId: string, _a: EstadoForm, form: FormData): Promise<EstadoForm> {
  const sessao = await exigirSuperAdmin();
  const escolhido = texto(form, "plano");
  if (escolhido && !ehPlano(escolhido)) return { mensagem: "Escolha um plano." };
  const dia = texto(form, "teste_ate");
  // vale até o fim do dia escolhido, no horário de São Paulo
  const teste = escolhido && dia ? new Date(`${dia}T23:59:59-03:00`) : null;
  if (teste && Number.isNaN(teste.getTime())) return { erros: { teste_ate: "Data inválida." } };
  const antes = await carregarEstabelecimento(estabelecimentoId);
  if (!antes) return { mensagem: "Estabelecimento não encontrado." };
  const assinatura = await assinaturaDaCasa(estabelecimentoId);
  if (assinatura?.status === "ativa") return { mensagem: "Esta casa paga pelo Mercado Pago. Cancele a mensalidade antes de mudar o plano à mão." };
  if (assinatura) await supabaseAdmin().from("assinaturas").update({ status: "encerrada" }).eq("id", assinatura.id);

  const depois = { plano: escolhido || null, teste_ate: teste?.toISOString() ?? null, plano_novo: null, plano_muda_em: null, limite_passou_em: null };
  const { error } = await supabaseAdmin().from("estabelecimentos").update(depois).eq("id", estabelecimentoId);
  if (error) return { mensagem: `Não foi possível mudar: ${error.message}` };
  await registrarAuditoria({
    acao: "plano.mudar",
    userId: sessao.userId,
    estabelecimentoId,
    alvoTipo: "estabelecimento",
    alvoId: estabelecimentoId,
    antes: { plano: antes.plano, teste_ate: antes.teste_ate },
    depois,
  });
  after(() => atualizarCartoesDaCasa(estabelecimentoId).catch((erro) => console.error("[admin] cartões", erro)));
  revalidatePath(`/admin/${estabelecimentoId}`);
  return { ok: true, mensagem: "Plano mudado." };
}

/** Para a mensalidade de uma casa. O plano vale até o fim do que ela já pagou. */
export async function cancelarMensalidade(estabelecimentoId: string): Promise<EstadoForm> {
  const sessao = await exigirSuperAdmin();
  const a = await assinaturaDaCasa(estabelecimentoId);
  if (a?.status !== "ativa") return { mensagem: "Não há mensalidade ativa." };
  await cancelarAssinatura(a);
  await registrarAuditoria({ acao: "plano.cancelar", userId: sessao.userId, estabelecimentoId, antes: { plano: a.plano, forma: a.forma } });
  revalidatePath(`/admin/${estabelecimentoId}`);
  return { ok: true, mensagem: "Mensalidade cancelada." };
}
