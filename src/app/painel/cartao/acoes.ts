"use server";

import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { exigirDono } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { tamanhoPng } from "@/lib/dominio/png";
import { atualizarWalletDoEstabelecimento } from "@/lib/wallet";
import { temaDo } from "@/temas/config";
import { bloqueios, lerVisual, NOME_PLANO, type PlanoSaas } from "@/temas/editavel/visual";

export type Resultado = { ok: true } | { ok: false; erro: string };

const FALHA = "Não foi possível salvar agora. Tente de novo.";

/** Dono do login, com a casa ativa e sem tema feito no código. */
async function donoDoEditor() {
  const sessao = await exigirDono();
  const { estabelecimento } = sessao;
  if (!estabelecimento.ativo || temaDo(estabelecimento.slug) !== "basico") return null;
  return sessao;
}

/** Guarda o que está sendo montado. Os clientes não veem. */
export async function salvarRascunho(dados: unknown): Promise<Resultado> {
  const sessao = await donoDoEditor();
  if (!sessao) return { ok: false, erro: "O editor não está disponível para esta casa." };
  const { id } = sessao.estabelecimento;
  const visual = lerVisual(dados, id);
  if (!visual) return { ok: false, erro: "Confira as escolhas do cartão." };
  const { error } = await supabaseAdmin().from("estabelecimentos").update({ visual_rascunho: visual }).eq("id", id);
  if (error) console.error("[editor] rascunho", error.message);
  return error ? { ok: false, erro: FALHA } : { ok: true };
}

/** Passa a valer para os clientes: página, cartão e Wallet. */
export async function publicarVisual(dados: unknown): Promise<Resultado> {
  const sessao = await donoDoEditor();
  if (!sessao) return { ok: false, erro: "O editor não está disponível para esta casa." };
  const { id, slug } = sessao.estabelecimento;
  const visual = lerVisual(dados, id);
  if (!visual) return { ok: false, erro: "Confira as escolhas do cartão." };

  const admin = supabaseAdmin();
  const { data: antes, error: erroLeitura } = await admin.from("estabelecimentos").select("plano, visual").eq("id", id).single();
  if (erroLeitura) return { ok: false, erro: FALHA };
  // o cadeado da tela é só aviso: quem decide é o servidor
  const [fora] = bloqueios(visual, antes.plano as PlanoSaas | null);
  if (fora) return { ok: false, erro: `Para publicar ${fora.oque}, é preciso o plano ${NOME_PLANO[fora.plano]}.` };

  const { error } = await admin.from("estabelecimentos").update({ visual, visual_rascunho: null }).eq("id", id);
  if (error) {
    console.error("[editor] publicar", error.message);
    return { ok: false, erro: FALHA };
  }
  await registrarAuditoria({
    acao: "cartao.publicar",
    userId: sessao.userId,
    estabelecimentoId: id,
    alvoTipo: "estabelecimento",
    alvoId: id,
    antes: antes.visual,
    depois: visual,
  });

  // os cartões já salvos no Wallet recebem o visual novo
  after(async () => {
    const { data: passes } = await admin.from("passes").select("cliente_id, versao").eq("estabelecimento_id", id);
    for (const p of passes ?? []) {
      await admin.from("passes").update({ versao: p.versao + 1, atualizado_em: new Date().toISOString() }).eq("cliente_id", p.cliente_id);
    }
    await atualizarWalletDoEstabelecimento((passes ?? []).map((p) => p.cliente_id));
  });
  revalidatePath(`/${slug}`, "layout");
  return { ok: true };
}

/** Recebe a logo já reduzida e convertida em PNG pelo navegador. */
export async function enviarLogo(form: FormData): Promise<{ ok: true; caminho: string } | { ok: false; erro: string }> {
  const sessao = await donoDoEditor();
  if (!sessao) return { ok: false, erro: "O editor não está disponível para esta casa." };
  const { id } = sessao.estabelecimento;
  const arquivo = form.get("logo");
  if (!(arquivo instanceof File) || arquivo.size > 2_000_000) return { ok: false, erro: "Essa imagem é grande demais. Tente outra." };
  const dados = Buffer.from(await arquivo.arrayBuffer());
  const tamanho = tamanhoPng(dados);
  if (!tamanho || tamanho.largura > 1200 || tamanho.altura > 1200) return { ok: false, erro: "Não consegui ler essa imagem. Tente uma foto ou um PNG." };

  const admin = supabaseAdmin();
  const caminho = `${id}/${randomUUID()}.png`;
  const { error } = await admin.storage.from("logos").upload(caminho, dados, { contentType: "image/png", cacheControl: "31536000" });
  if (error) {
    console.error("[editor] logo", error.message);
    return { ok: false, erro: FALHA };
  }
  after(() => limparLogos(id, caminho));
  return { ok: true, caminho };
}

/** Apaga as logos que não estão em uso: ficam a nova, a publicada e a do rascunho. */
async function limparLogos(id: string, nova: string) {
  const admin = supabaseAdmin();
  const [{ data: estab, error }, { data: arquivos }] = await Promise.all([
    admin.from("estabelecimentos").select("logo_path, visual, visual_rascunho").eq("id", id).single(),
    admin.storage.from("logos").list(id),
  ]);
  if (error || !arquivos) return;
  const usadas = new Set([nova, estab.logo_path, lerVisual(estab.visual, id)?.logo, lerVisual(estab.visual_rascunho, id)?.logo]);
  const sobras = arquivos.map((a) => `${id}/${a.name}`).filter((c) => !usadas.has(c));
  if (sobras.length) await admin.storage.from("logos").remove(sobras);
}
