"use server";

import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { origemDaRequisicao, registrarAuditoria } from "@/lib/auditoria";
import { normalizarTelefone } from "@/lib/dominio/telefone";
import { mesmoPrimeiroNome } from "@/lib/dominio/nome";
import { googleConfigurado, walletVisivel } from "@/lib/wallet/config";
import { dadosPorToken } from "@/lib/wallet/dados";
import { linkSalvarGoogle } from "@/lib/wallet/google";
import { estabelecimentoPorSlug } from "@/lib/publico";
import { pushConfigurado } from "@/lib/push";
import { guardarInscricao, lerInscricao } from "@/lib/push-inscricao";
import { termosDo } from "@/temas/vocabulario";

export type EstadoCadastro = {
  erros?: Partial<Record<"nome" | "telefone" | "plano" | "consentimento", string>>;
  mensagem?: string;
  /** Android: o formulário leva direto ao Google Wallet (url) e deixa o cartão web (cartao) no histórico */
  wallet?: { url: string; cartao: string; token: string };
};

// Muita gente usa o Wi-Fi do restaurante (mesmo IP): limite generoso, só para barrar robôs.
const LIMITE_POR_IP = 30;
const LIMITE_POR_TELEFONE = 10;
const JANELA_SEGUNDOS = 10 * 60;
// Recuperar um cartão que já existe (celular + primeiro nome): poucas tentativas por celular, para ninguém chutar nomes.
const LIMITE_RECUPERAR_POR_TELEFONE = 5;
const JANELA_RECUPERAR_SEGUNDOS = 60 * 60;
// Mesmo formato aceito no banco. Conferido antes dos limites: endereço inventado não cria chaves novas.
const SLUG_VALIDO = /^[a-z0-9-]{3,60}$/;
const MSG_MUITAS_TENTATIVAS = "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";

/** Conta uma tentativa de abrir o cartão de um celular que já existe. false = passou do limite. */
async function podeRecuperar(slug: string, telefone: string) {
  const { data } = await supabaseAdmin().rpc("consumir_limite", {
    p_chave: `recuperar-tel:${slug}:${telefone}`,
    p_maximo: LIMITE_RECUPERAR_POR_TELEFONE,
    p_janela_segundos: JANELA_RECUPERAR_SEGUNDOS,
  });
  return data === true;
}

export async function cadastrar(slug: string, _anterior: EstadoCadastro, form: FormData): Promise<EstadoCadastro> {
  // honeypot: campo invisível que só robôs preenchem
  if (String(form.get("site") ?? "") !== "") return { mensagem: "Não foi possível concluir. Tente novamente." };
  if (!SLUG_VALIDO.test(slug)) return { mensagem: "Estabelecimento não encontrado." };

  const nome = String(form.get("nome") ?? "").replace(/\s+/g, " ").trim();
  const telefone = normalizarTelefone(String(form.get("telefone") ?? ""));
  const plano = String(form.get("plano") ?? "");
  const precisaPlano = form.get("precisa_plano") === "1";

  const erros: EstadoCadastro["erros"] = {};
  if (nome.length < 2 || nome.length > 60) erros.nome = "Digite seu nome (2 a 60 letras).";
  if (!telefone) erros.telefone = "Confira o número: DDD + celular com 9 dígitos. Ex.: (48) 99999-0001";
  if (precisaPlano && plano !== "morador" && plano !== "turista") erros.plano = "Escolha uma das opções.";
  if (form.get("consentimento") !== "on") erros.consentimento = "Para criar o cartão, é preciso concordar.";
  if (Object.keys(erros).length) return { erros };
  if (!telefone) return { erros };

  const { ipHash } = await origemDaRequisicao();
  const admin = supabaseAdmin();
  const { data: permitido } = await admin.rpc("consumir_limite", {
    p_chave: `cadastro:${slug}:${ipHash ?? "sem-ip"}`,
    p_maximo: LIMITE_POR_IP,
    p_janela_segundos: JANELA_SEGUNDOS,
  });
  if (permitido !== true) return { mensagem: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo." };
  const { data: permitidoTel } = await admin.rpc("consumir_limite", {
    p_chave: `cadastro-tel:${slug}:${telefone}`,
    p_maximo: LIMITE_POR_TELEFONE,
    p_janela_segundos: JANELA_SEGUNDOS,
  });
  if (permitidoTel !== true) return { mensagem: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo." };

  if ((await estabelecimentoPorSlug(slug))?.emMontagem) return { mensagem: "O cartão desta casa ainda está sendo montado. Tente mais tarde." };

  const { data, error } = await admin.rpc("cadastrar_cliente", {
    p_slug: slug,
    p_nome: nome,
    p_telefone: telefone,
    p_plano: plano || "morador",
    p_ip_hash: ipHash,
    p_aceita_novidades: form.get("novidades") === "on",
  });
  if (error || !data) {
    console.error("[cadastro]", error?.message);
    return { mensagem: "Não foi possível criar o cartão agora. Tente novamente em instantes." };
  }

  const r = data as { status: string; token?: string };

  // Celular já tem cartão: só devolve o cartão se o primeiro nome bater com o do cadastro.
  // Sem isso, bastaria saber o celular de alguém para abrir (e apagar) o cartão dessa pessoa.
  if (r.status === "existente" && r.token) {
    if (!(await podeRecuperar(slug, telefone))) return { mensagem: MSG_MUITAS_TENTATIVAS };
    const { data: existente } = await admin.from("clientes").select("id, nome, estabelecimento_id, novidades_aceitas_em").eq("token_cartao", r.token).maybeSingle();
    if (!existente || !mesmoPrimeiroNome(nome, existente.nome as string)) {
      return {
        mensagem:
          "Este celular já tem um cartão. Para abrir, toque em “Já tenho cartão” e use o mesmo primeiro nome do cadastro. Se não lembrar, peça ajuda no caixa.",
      };
    }
    // só depois de conferir o nome: marcou a caixa de novidades agora, liga (desmarcada não desliga)
    if (form.get("novidades") === "on" && !existente.novidades_aceitas_em) {
      const { error: erroNovidades } = await admin.from("clientes").update({ novidades_aceitas_em: new Date().toISOString() }).eq("id", existente.id);
      if (!erroNovidades) {
        await registrarAuditoria({
          acao: "cliente.novidades",
          userId: null,
          estabelecimentoId: existente.estabelecimento_id as string,
          alvoTipo: "cliente",
          alvoId: existente.id as string,
          depois: { aceita: true },
        });
      }
    }
  }
  // o cliente aceitou as notificações no mesmo toque de "Criar meu cartão": já liga os avisos no cartão
  if ((r.status === "criado" || r.status === "existente") && r.token) await ligarAvisos(slug, r.token, form.get("push"));
  if ((r.status === "criado" || r.status === "existente") && r.token && form.get("android") === "1") {
    const wallet = await linkDireto(slug, r.token, r.status === "criado" ? "novo" : "recuperado");
    if (wallet) return { wallet };
  }
  if (r.status === "criado") redirect(`/${slug}/cartao/${r.token}?novo=1`);
  if (r.status === "existente") redirect(`/${slug}/cartao/${r.token}?recuperado=1`);
  if (r.status === "inativo") return { mensagem: "O programa de fidelidade deste estabelecimento está pausado." };
  if (r.status === "limite") return { mensagem: "Novos cadastros estão parados por enquanto. Fale no caixa." };
  if (r.status === "plano_invalido") return { erros: { plano: "Escolha uma das opções." } };
  return { mensagem: "Estabelecimento não encontrado." };
}

/** Guarda a inscrição de notificações enviada junto com o cadastro. Falhar aqui nunca impede o cartão. */
async function ligarAvisos(slug: string, token: string, push: FormDataEntryValue | null) {
  if (typeof push !== "string" || !push || push.length > 4000 || !pushConfigurado()) return;
  try {
    const inscricao = lerInscricao(JSON.parse(push));
    if (!inscricao) return;
    const estab = await estabelecimentoPorSlug(slug);
    if (!estab) return;
    const { data: cliente } = await supabaseAdmin()
      .from("clientes")
      .select("id")
      .eq("estabelecimento_id", estab.id)
      .eq("token_cartao", token)
      .maybeSingle();
    if (!cliente) return;
    await guardarInscricao({ clienteId: cliente.id as string, nome: estab.nome, slug, token, termos: termosDo(estab) }, inscricao);
  } catch (erro) {
    console.error("[push] no cadastro", erro);
  }
}

/**
 * Link "Salvar no Google Wallet" já pronto na resposta do formulário. O Chrome do Android só abre o app
 * do Wallet quando a navegação vem logo depois de um toque; por isso o próprio toque em "Criar meu cartão"
 * leva ao Google, sem passar antes pela página do cartão. Se algo falhar, segue o caminho normal (página do cartão).
 */
async function linkDireto(slug: string, token: string, status: "novo" | "recuperado") {
  if (!walletVisivel() || !googleConfigurado()) return null;
  try {
    const d = await dadosPorToken(token, slug);
    if (!d) return null;
    return { url: await linkSalvarGoogle(d), cartao: `/${slug}/cartao/${token}?${status}=1`, token };
  } catch (erro) {
    console.error("[wallet:google] link no cadastro", erro);
    return null;
  }
}

export type EstadoAbrir = { erro?: string };

/**
 * "Já tenho cartão": abre o cartão pelo celular + primeiro nome do cadastro (mesma regra do cadastro com celular já usado).
 * A resposta é a mesma quando o celular não existe e quando o nome não bate: ninguém descobre quem é cliente testando números.
 */
export async function abrirCartao(slug: string, _anterior: EstadoAbrir, form: FormData): Promise<EstadoAbrir> {
  const telefone = normalizarTelefone(String(form.get("telefone") ?? ""));
  const nome = String(form.get("nome") ?? "").trim();
  if (!telefone) return { erro: "Confira o número: DDD + celular com 9 dígitos." };
  if (nome.length < 2) return { erro: "Digite seu primeiro nome, como no cadastro." };
  if (!SLUG_VALIDO.test(slug)) return { erro: "Estabelecimento não encontrado." };

  const { ipHash } = await origemDaRequisicao();
  const admin = supabaseAdmin();
  const { data: permitido } = await admin.rpc("consumir_limite", {
    p_chave: `abrir:${slug}:${ipHash ?? "sem-ip"}`,
    p_maximo: LIMITE_POR_IP,
    p_janela_segundos: JANELA_SEGUNDOS,
  });
  if (permitido !== true) return { erro: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo." };
  const { data: permitidoTel } = await admin.rpc("consumir_limite", {
    p_chave: `abrir-tel:${slug}:${telefone}`,
    p_maximo: LIMITE_POR_TELEFONE,
    p_janela_segundos: JANELA_SEGUNDOS,
  });
  if (permitidoTel !== true) return { erro: MSG_MUITAS_TENTATIVAS };
  if (!(await podeRecuperar(slug, telefone))) return { erro: MSG_MUITAS_TENTATIVAS };

  const { data: estab } = await admin.from("estabelecimentos").select("id").eq("slug", slug).eq("ativo", true).maybeSingle();
  if (!estab) return { erro: "Estabelecimento não encontrado." };
  const { data: cliente } = await admin
    .from("clientes")
    .select("token_cartao, nome")
    .eq("estabelecimento_id", estab.id)
    .eq("telefone", telefone)
    .is("anonimizado_em", null)
    .maybeSingle();
  if (!cliente || !mesmoPrimeiroNome(nome, cliente.nome as string)) {
    return {
      erro: "Não achamos um cartão com esse celular e esse nome. Confira o primeiro nome usado no cadastro, ou crie seu cartão logo abaixo.",
    };
  }
  redirect(`/${slug}/cartao/${cliente.token_cartao}?recuperado=1`);
}
