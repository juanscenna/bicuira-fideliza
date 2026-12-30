import "server-only";
import { registrarAuditoria } from "@/lib/auditoria";
import { acabou, avisoDoMomento, DIAS_ANTES, DIAS_DE_ATRASO, fimDaTolerancia, type Forma, type TipoAviso } from "@/lib/dominio/cobranca";
import { formatarDia } from "@/lib/dominio/datas";
import { ehPlanoPago, PRECO_CENTAVOS, PRECO_MENSAL, type PlanoPago } from "@/lib/dominio/planos";
import { enviarEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/env";
import { horarioComercial } from "@/lib/notificacoes/regras";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { NOME_PLANO } from "@/temas/editavel/visual";
import { cobrancaAtiva, ErroMp, mp } from "./mercadopago";

export { cobrancaAtiva } from "./mercadopago";

const HORA = 3_600_000;
const DIA = 24 * HORA;

export type Assinatura = {
  id: string; estabelecimento_id: string | null; plano: PlanoPago; forma: Forma; status: "pendente" | "ativa" | "cancelada" | "encerrada";
  pago_ate: string | null; mp_id: string | null; mp_cancelar: boolean; aviso: string | null; conferido_em: string | null; criado_em: string;
};
export type Cobranca = {
  id: string; estabelecimento_id: string | null; assinatura_id: string | null; plano: PlanoPago; forma: Forma; valor_centavos: number;
  status: "aberta" | "paga" | "vencida" | "cancelada" | "devolvida"; vence_em: string | null; pago_em: string | null;
  mp_pagamento_id: string | null; pix_codigo: string | null; conferido_em: string | null; criado_em: string;
};
type Casa = { id: string; nome: string };

const banco = () => supabaseAdmin();
const certo = <T>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
/** Quando a linha tem que existir. */
const linha = <T>(r: { data: T; error: { message: string } | null }): NonNullable<T> => { const d = certo(r); if (d === null || d === undefined) throw new Error("linha não encontrada"); return d; };
const nomeDaCobranca = (p: PlanoPago) => `Bicuíra Fideliza ${NOME_PLANO[p]}`;
const avisarErro = (onde: string) => (e: unknown) => console.error(`[cobrança] ${onde}`, e instanceof Error ? e.message : e);

/** A assinatura que vale hoje para a casa (renovando ou já cancelada, mas paga). */
export async function assinaturaDaCasa(casaId: string): Promise<Assinatura | null> {
  return certo(await banco().from("assinaturas").select("*").eq("estabelecimento_id", casaId).in("status", ["ativa", "cancelada"]).maybeSingle());
}
export async function pixAberto(casaId: string): Promise<Cobranca | null> {
  return certo(await banco().from("cobrancas").select("*").eq("estabelecimento_id", casaId).eq("status", "aberta").maybeSingle());
}

/** Desceu de plano e já pagou o mês novo: só dá para subir quando ele começar. */
export async function travadoAte(casaId: string, a: Assinatura | null): Promise<string | null> {
  const e = linha(await banco().from("estabelecimentos").select("plano_novo, plano_muda_em").eq("id", casaId).single());
  return a?.status === "ativa" && a.pago_ate && e.plano_muda_em && Date.parse(a.pago_ate) > Date.parse(e.plano_muda_em) + DIA ? e.plano_muda_em : null;
}

export async function inicioDaCobranca(casaId: string, plano: PlanoPago): Promise<string> {
  return certo(await banco().rpc("inicio_da_cobranca", { p_estab: casaId, p_plano: plano })) as string;
}

// ---------------------------------------------------------------- cartão

/** Devolve o endereço do Mercado Pago em que o dono põe o cartão. O número do cartão nunca passa por aqui. */
export async function iniciarCartao(casa: Casa, plano: PlanoPago, email: string): Promise<string> {
  const inicio = Date.parse(await inicioDaCobranca(casa.id, plano));
  const nova = linha(await banco().from("assinaturas").insert({ estabelecimento_id: casa.id, plano, forma: "cartao", comeca_em: new Date(Math.max(inicio, Date.now())).toISOString() }).select("id").single());
  try {
    const m = await mp.criarAssinatura({
      ref: nova.id, nome: nomeDaCobranca(plano), valor: PRECO_CENTAVOS[plano], email,
      comecaEm: inicio > Date.now() + HORA ? inicio : null, volta: `${SITE_URL}/painel/plano?volta=cartao`,
    });
    certo(await banco().from("assinaturas").update({ mp_id: m.id, mp_link: m.init_point }).eq("id", nova.id));
    return m.init_point;
  } catch (erro) {
    await banco().from("assinaturas").delete().eq("id", nova.id).is("mp_id", null);
    throw erro;
  }
}

async function cancelarNoMp(a: Pick<Assinatura, "id" | "mp_id">) {
  if (!a.mp_id) return;
  try {
    await mp.cancelarAssinatura(a.mp_id);
  } catch (erro) {
    // já estava cancelada lá: é o que a gente queria
    if (!(erro instanceof ErroMp) || erro.status >= 500 || (await mp.lerAssinatura(a.mp_id)).status !== "cancelled") throw erro;
  }
  certo(await banco().from("assinaturas").update({ mp_cancelar: false }).eq("id", a.id));
}

async function pararDeRenovar(a: Assinatura) {
  certo(await banco().from("assinaturas").update({ status: "cancelada" }).eq("id", a.id).eq("status", "ativa"));
  certo(await banco().from("estabelecimentos").update({ plano_novo: "gratis", plano_muda_em: new Date(Math.max(Date.parse(a.pago_ate!), Date.now())).toISOString() }).eq("id", a.estabelecimento_id!));
}

/** Pergunta ao Mercado Pago como está o cartão e o que já foi cobrado. Pode rodar quantas vezes for. */
export async function conferirCartao(a: Assinatura) {
  if (!a.mp_id) return;
  const la = await mp.lerAssinatura(a.mp_id);
  if (la.status === "authorized" && a.status === "pendente") {
    const { data: ativou } = await banco().rpc("ativar_assinatura", { p_id: a.id });
    if (ativou) await registrarAuditoria({ acao: "plano.assinar", userId: null, estabelecimentoId: a.estabelecimento_id, depois: { plano: a.plano, forma: "cartao" } });
  }
  for (const c of await mp.cobrancasDoCartao(a.mp_id)) {
    if (c.payment?.status !== "approved" || !c.payment.id) continue;
    certo(await banco().rpc("pagar_cartao", { p_assinatura: a.id, p_mp_pagamento: String(c.payment.id), p_valor: Math.round(Number(c.transaction_amount) * 100), p_pago_em: c.debit_date ?? new Date().toISOString() }));
  }
  const agora = linha(await banco().from("assinaturas").update({ conferido_em: new Date().toISOString() }).eq("id", a.id).select("*").single()) as Assinatura;
  if (la.status === "cancelled" && agora.status === "ativa") await pararDeRenovar(agora);
  if (la.status === "cancelled" && agora.status === "pendente") certo(await banco().from("assinaturas").update({ status: "encerrada" }).eq("id", a.id));
  // autorizado aqui e já trocado por outro: não pode cobrar de novo
  if (la.status === "authorized" && agora.status === "encerrada") {
    certo(await banco().from("assinaturas").update({ mp_cancelar: true }).eq("id", a.id));
    await cancelarNoMp(a);
  }
  if (agora.status === "ativa") await cancelarSobras(agora.estabelecimento_id!);
}

/** Cartões trocados por outra forma: cancela agora o que o banco marcou. O que falhar, a tarefa agendada repete. */
async function cancelarSobras(casaId: string) {
  const sobras = certo(await banco().from("assinaturas").select("id, mp_id").eq("estabelecimento_id", casaId).eq("mp_cancelar", true));
  for (const s of sobras ?? []) await cancelarNoMp(s).catch(avisarErro("cancelar"));
}

// ---------------------------------------------------------------- pix

async function emitirPix(c: Cobranca, email: string, venceEm: number): Promise<Cobranca> {
  const p = await mp.criarPix({ ref: c.id, nome: nomeDaCobranca(c.plano), valor: c.valor_centavos, email, venceEm });
  const codigo = p.point_of_interaction?.transaction_data?.qr_code;
  if (!codigo) throw new Error("Pix sem código");
  return linha(await banco().from("cobrancas").update({ mp_pagamento_id: String(p.id), pix_codigo: codigo, vence_em: new Date(venceEm).toISOString() }).eq("id", c.id).select("*").single());
}

async function cancelarPix(c: Cobranca) {
  certo(await banco().from("cobrancas").update({ status: "cancelada" }).eq("id", c.id).eq("status", "aberta"));
  if (c.mp_pagamento_id) await mp.cancelarPagamento(c.mp_pagamento_id).catch(avisarErro("cancelar pix"));
}

async function novoPix(casaId: string, plano: PlanoPago, email: string, venceEm: number, assinatura: string | null) {
  const c = linha(await banco().from("cobrancas").insert({ estabelecimento_id: casaId, assinatura_id: assinatura, plano, forma: "pix", valor_centavos: PRECO_CENTAVOS[plano] }).select("*").single()) as Cobranca;
  try {
    return await emitirPix(c, email, venceEm);
  } catch (erro) {
    await banco().from("cobrancas").delete().eq("id", c.id).is("mp_pagamento_id", null);
    throw erro;
  }
}

/** Pix para assinar ou renovar. Já existe um igual e dentro do prazo? Usa o mesmo. */
export async function iniciarPix(casa: Casa, plano: PlanoPago, email: string): Promise<Cobranca> {
  let aberto = await pixAberto(casa.id);
  if (aberto?.mp_pagamento_id) aberto = await conferirPix(aberto);
  if (aberto?.status === "paga") return aberto;
  if (aberto?.status === "aberta") {
    if (aberto.plano === plano && aberto.pix_codigo && Date.parse(aberto.vence_em!) > Date.now() + HORA) return aberto;
    await cancelarPix(aberto);
  }
  return novoPix(casa.id, plano, email, Date.now() + DIA, null);
}

/** Pergunta ao Mercado Pago se o Pix entrou. */
export async function conferirPix(c: Cobranca): Promise<Cobranca> {
  if (!c.mp_pagamento_id) return c;
  const p = await mp.lerPagamento(c.mp_pagamento_id);
  if (p.status === "approved" && c.status !== "paga" && c.status !== "devolvida") {
    if (Math.round(p.transaction_amount * 100) < c.valor_centavos) throw new Error(`Pix ${c.id} veio com valor menor`);
    const contou = certo(await banco().rpc("pagar_pix", { p_cobranca: c.id, p_pago_em: p.date_approved ?? new Date().toISOString() }));
    if (contou && c.estabelecimento_id) {
      await registrarAuditoria({ acao: "plano.pagar", userId: null, estabelecimentoId: c.estabelecimento_id, depois: { plano: c.plano, forma: "pix" } });
      await cancelarSobras(c.estabelecimento_id);
    }
  } else if (p.status === "refunded" || p.status === "charged_back") {
    await devolver(c);
  } else if ((p.status === "cancelled" || p.status === "rejected") && c.status === "aberta") {
    certo(await banco().from("cobrancas").update({ status: "vencida" }).eq("id", c.id).eq("status", "aberta"));
  }
  return linha(await banco().from("cobrancas").update({ conferido_em: new Date().toISOString() }).eq("id", c.id).select("*").single());
}

/** Dinheiro devolvido: se era o último pagamento, o plano acaba agora. */
async function devolver(c: Cobranca) {
  if (c.status !== "paga") return;
  certo(await banco().from("cobrancas").update({ status: "devolvida" }).eq("id", c.id));
  if (!c.assinatura_id || !c.estabelecimento_id) return;
  const ultima = linha(await banco().from("cobrancas").select("id").eq("assinatura_id", c.assinatura_id).in("status", ["paga", "devolvida"]).order("pago_em", { ascending: false }).limit(1).single());
  if (ultima.id !== c.id) return;
  certo(await banco().rpc("encerrar_assinatura", { p_id: c.assinatura_id }));
  await cancelarSobras(c.estabelecimento_id);
}

// ---------------------------------------------------------------- mudar e cancelar

/** Para de renovar. O plano vale até o fim do que foi pago. */
export async function cancelarAssinatura(a: Assinatura) {
  // marca antes de chamar: se o Mercado Pago não responder, a tarefa agendada insiste
  if (a.mp_id) certo(await banco().from("assinaturas").update({ mp_cancelar: true }).eq("id", a.id));
  await pararDeRenovar(a);
  if (a.mp_id) await cancelarNoMp(a).catch(avisarErro("cancelar"));
  const aberto = await pixAberto(a.estabelecimento_id!);
  if (aberto) await cancelarPix(aberto);
}

/** Próximas mensalidades com outro preço (descer de plano ou desistir de descer). */
export async function mudarPreco(a: Assinatura, plano: PlanoPago) {
  if (a.mp_id) await mp.mudarValor(a.mp_id, PRECO_CENTAVOS[plano]);
  const aberto = await pixAberto(a.estabelecimento_id!);
  if (aberto && aberto.plano !== plano) await cancelarPix(aberto);
}

export async function voltarARenovar(a: Assinatura): Promise<boolean> {
  if (a.forma !== "pix") return false; // cartão cancelado no Mercado Pago não volta: assina de novo
  certo(await banco().from("assinaturas").update({ status: "ativa" }).eq("id", a.id).eq("status", "cancelada"));
  return true;
}

/** Antes de apagar a conta: nada pode continuar cobrando. Falhou? Não apaga. */
export async function pararTudo(casaId: string) {
  const vivas = certo(await banco().from("assinaturas").select("id, mp_id, status").eq("estabelecimento_id", casaId).not("mp_id", "is", null)) ?? [];
  for (const a of vivas.filter((x) => x.status !== "encerrada")) await cancelarNoMp(a);
  await banco().from("assinaturas").update({ status: "encerrada" }).eq("estabelecimento_id", casaId);
  const aberto = await pixAberto(casaId);
  if (aberto) await cancelarPix(aberto);
}

// ---------------------------------------------------------------- avisos do Mercado Pago e tarefa agendada

/** O aviso só diz "olha este número". O que vale é o que o Mercado Pago responde quando a gente pergunta. */
export async function receberAviso(tipo: string, id: string) {
  if (tipo === "payment") {
    const c = certo(await banco().from("cobrancas").select("*").eq("mp_pagamento_id", id).maybeSingle()) as Cobranca | null;
    if (c) await conferirPix(c); // no cartão, só percebe devolução; o pagamento entra pelos outros dois avisos
    return;
  }
  const mpId = tipo === "subscription_preapproval" ? id : tipo === "subscription_authorized_payment" ? (await mp.lerCobrancaCartao(id)).preapproval_id : null;
  if (!mpId) return;
  const a = certo(await banco().from("assinaturas").select("*").eq("mp_id", mpId).maybeSingle()) as Assinatura | null;
  if (a) await conferirCartao(a);
}

async function emailDoDono(casaId: string): Promise<string | null> {
  const p = certo(await banco().from("perfis").select("user_id").eq("estabelecimento_id", casaId).eq("papel", "dono").order("criado_em").limit(1).maybeSingle());
  return p ? ((await banco().auth.admin.getUserById(p.user_id)).data.user?.email ?? null) : null;
}

const LINK = `Abra ${SITE_URL}/painel/plano`;
const textoDoAviso = (t: TipoAviso, plano: PlanoPago, ate: string): { assunto: string; linhas: string[] } => {
  const oque = `${NOME_PLANO[plano]}, ${PRECO_MENSAL[plano]}`;
  const fim = formatarDia(fimDaTolerancia(ate));
  return {
    pix_gerado: { assunto: `Pix do plano: vence em ${formatarDia(ate)}`, linhas: [`O Pix do seu plano (${oque}) já está no painel. Vence em ${formatarDia(ate)}.`, `${LINK} para copiar o código.`] },
    pix_vence: { assunto: "O Pix do plano vence hoje", linhas: [`O Pix do seu plano (${oque}) vence em ${formatarDia(ate)}.`, `${LINK} para copiar o código.`] },
    pix_atrasado: { assunto: "O Pix do plano está atrasado", linhas: [`Ainda não recebemos o Pix do seu plano (${oque}).`, `Sem o pagamento, a conta passa para o Grátis em ${fim}. Nada é apagado.`, `${LINK} para pagar.`] },
    cartao_falhou: { assunto: "O cartão do plano não passou", linhas: [`O Mercado Pago não conseguiu cobrar o seu plano (${oque}).`, `Sem o pagamento, a conta passa para o Grátis em ${fim}. Nada é apagado.`, `${LINK} para usar outro cartão ou pagar com Pix.`] },
  }[t];
};

/** Roda a cada 5 minutos. Um erro em uma casa não para as outras. */
export async function rotinaDeCobranca() {
  if (!cobrancaAtiva()) return;
  const agora = Date.now();
  const iso = (ms: number) => new Date(agora + ms).toISOString();
  const semConferir = `conferido_em.is.null,conferido_em.lt.${iso(-HORA)}`;
  const cada = async <T>(onde: string, itens: PromiseLike<{ data: T[] | null; error: { message: string } | null }>, fazer: (x: T) => Promise<unknown>) => {
    for (const x of certo(await itens) ?? []) await fazer(x).catch(avisarErro(onde));
  };
  const tabela = (t: "assinaturas" | "cobrancas") => banco().from(t).select("*").limit(20);

  await cada<Assinatura>("cancelar", tabela("assinaturas").eq("mp_cancelar", true), cancelarNoMp);
  await cada<Assinatura>("cartão pendente", tabela("assinaturas").eq("status", "pendente").not("mp_id", "is", null).gt("criado_em", iso(-3 * DIA)).or(semConferir), conferirCartao);
  await cada<Assinatura>("cartão vencido", tabela("assinaturas").eq("status", "ativa").eq("forma", "cartao").lt("pago_ate", iso(0)).or(semConferir), conferirCartao);
  // sem número do Mercado Pago = parou no meio da criação: some e é criado de novo abaixo
  await cada<Cobranca>("pix pela metade", tabela("cobrancas").eq("status", "aberta").is("mp_pagamento_id", null).lt("criado_em", iso(-HORA / 6)), async (c) => certo(await banco().from("cobrancas").delete().eq("id", c.id).is("mp_pagamento_id", null)));
  await cada<Cobranca>("pix aberto", tabela("cobrancas").eq("status", "aberta").not("mp_pagamento_id", "is", null).or(semConferir), conferirPix);

  await cada<Assinatura>("vencimento", banco().from("assinaturas").select("*").eq("status", "ativa").lt("pago_ate", iso(DIAS_ANTES * DIA)).order("pago_ate").limit(100), async (a) => {
    const casaId = a.estabelecimento_id!;
    if (acabou(a.pago_ate!, agora)) {
      // última pergunta antes de tirar o plano; se o Mercado Pago não responder, espera
      if (a.forma === "cartao") await conferirCartao(a);
      else { const p = await pixAberto(casaId); if (p) await conferirPix(p); }
      const depois = await assinaturaDaCasa(casaId);
      if (depois?.id !== a.id || depois.status !== "ativa" || !acabou(depois.pago_ate!, agora)) return;
      certo(await banco().rpc("encerrar_assinatura", { p_id: a.id }));
      await cancelarSobras(casaId);
      await registrarAuditoria({ acao: "plano.sem_pagamento", userId: null, estabelecimentoId: casaId, antes: { plano: a.plano } });
      const para = await emailDoDono(casaId);
      if (para) await enviarEmail({ para, assunto: "A sua conta passou para o Grátis", linhas: ["Não recebemos o pagamento do plano. Nada foi apagado: o que você montou volta quando assinar de novo.", `${LINK} para ver os planos.`] });
      return;
    }
    const e = linha(await banco().from("estabelecimentos").select("plano_novo").eq("id", casaId).single());
    const plano = ehPlanoPago(e.plano_novo) ? e.plano_novo : a.plano;
    if (a.forma === "pix" && !(await pixAberto(casaId))) {
      const email = await emailDoDono(casaId);
      if (email) await novoPix(casaId, plano, email, Math.max(Date.parse(fimDaTolerancia(a.pago_ate!)), agora + HORA), a.id);
    }
    const aviso = avisoDoMomento(a.forma, a.pago_ate!, agora);
    const chave = `${aviso}:${a.pago_ate}`;
    if (!aviso || a.aviso === chave || !horarioComercial()) return;
    const para = await emailDoDono(casaId);
    if (para && (await enviarEmail({ para, ...textoDoAviso(aviso, plano, a.pago_ate!) }))) certo(await banco().from("assinaturas").update({ aviso: chave }).eq("id", a.id).eq("pago_ate", a.pago_ate!));
  });
}

export { DIAS_DE_ATRASO };
