"use server";

import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { obterSessao } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { tamanhoPng } from "@/lib/dominio/png";
import {
  bloqueiosRegras, CAMPOS_REGRAS, errosRegras, grupoUnico, lerRegras, mudancasMarcadas, planoNecessario, regrasDoBanco, regrasParaPublicar,
  type LinhaRegras, type MudancaPremio, type Regras,
} from "@/lib/dominio/regras";
import { atualizarCartoesDaCasa } from "@/lib/wallet";
import { temaDo } from "@/temas/config";
import { bloqueios, lerVisual, planoAtual } from "@/temas/editavel/visual";

export type Resultado = { ok: true } | { ok: false; erro: string };
export type TipoImagem = "logo" | "selo" | "foto";

const FALHA = "Não foi possível salvar agora. Tente de novo.";
const SEM_EDITOR = "O editor não está disponível para esta casa.";
const CONFIRA = "Confira as escolhas do cartão.";

/**
 * Quem pode mexer no cartão desta casa: o dono dela, com a casa ativa, ou a Bicuíra (super admin).
 * Casas com tema feito no código não usam o editor.
 */
async function acessoAoEditor(casaId: unknown) {
  if (typeof casaId !== "string" || !/^[0-9a-f-]{36}$/.test(casaId)) return null;
  const sessao = await obterSessao();
  if (!sessao) return null;
  const bicuira = sessao.papel === "super_admin";
  if (!bicuira && sessao.estabelecimento.id !== casaId) return null;
  const { data, error } = await supabaseAdmin().from("estabelecimentos").select("slug, ativo").eq("id", casaId).maybeSingle();
  if (error || !data || (!bicuira && !data.ativo) || temaDo(data.slug) !== "basico") return null;
  return { id: casaId, slug: data.slug as string, userId: sessao.userId, bicuira };
}

/** Guarda o que está sendo montado. Os clientes não veem. */
export async function salvarRascunho(casaId: string, visual: unknown, regras: unknown): Promise<Resultado> {
  const acesso = await acessoAoEditor(casaId);
  if (!acesso) return { ok: false, erro: SEM_EDITOR };
  const v = lerVisual(visual, acesso.id);
  const r = lerRegras(regras);
  if (!v || !r) return { ok: false, erro: CONFIRA };
  const { error } = await supabaseAdmin().from("estabelecimentos").update({ visual_rascunho: v, regras_rascunho: r }).eq("id", acesso.id);
  if (error) console.error("[editor] rascunho", error.message);
  return error ? { ok: false, erro: FALHA } : { ok: true };
}

/** Passa a valer para os clientes: página, cartão e Wallet. */
export async function publicarCartao(casaId: string, visual: unknown, regras: unknown): Promise<{ ok: true; regras: Regras; mudancas: MudancaPremio[] } | { ok: false; erro: string }> {
  const acesso = await acessoAoEditor(casaId);
  if (!acesso) return { ok: false, erro: SEM_EDITOR };
  const { id, slug, bicuira } = acesso;
  const v = lerVisual(visual, id);
  const r = lerRegras(regras);
  if (!v || !r) return { ok: false, erro: CONFIRA };
  const [falta] = Object.values(errosRegras(r));
  if (falta) return { ok: false, erro: falta };

  const admin = supabaseAdmin();
  const { data, error: erroLeitura } = await admin
    .from("estabelecimentos")
    .select(`plano, teste_ate, visual, ${CAMPOS_REGRAS}`)
    .eq("id", id)
    .single();
  if (erroLeitura) return { ok: false, erro: FALHA };
  const antes = data as unknown as LinhaRegras & { plano: string | null; teste_ate: string | null; visual: unknown };
  // o cadeado da tela é só aviso: quem decide é o servidor
  const plano = bicuira ? null : planoAtual(antes);
  const fora = [...bloqueios(v, plano), ...bloqueiosRegras(r, plano)];
  if (fora.length) return { ok: false, erro: `Para publicar ${fora[0].oque}, é preciso o plano ${planoNecessario(fora)}.` };

  const { error } = await admin.rpc("publicar_cartao", {
    p_estab: id,
    p_visual: v,
    p_regras: regrasParaPublicar(r, grupoUnico(antes.planos, r.tipo_negocio)),
    p_trocar_modelo: bicuira,
  });
  if (error) {
    if (error.message.startsWith("modelo_preso")) return { ok: false, erro: "Seu cartão já tem clientes. Para trocar entre selos e pontos, fale com a gente." };
    console.error("[editor] publicar", error.message);
    return { ok: false, erro: FALHA };
  }
  await registrarAuditoria({
    acao: "cartao.publicar",
    userId: acesso.userId,
    estabelecimentoId: id,
    alvoTipo: "estabelecimento",
    alvoId: id,
    antes: { visual: antes.visual, regras: regrasDoBanco(antes) },
    depois: { visual: v, regras: r },
  });

  // os cartões já salvos no Wallet recebem o visual e a regra novos
  after(() => atualizarCartoesDaCasa(id).catch((erro) => console.error("[editor] cartões", erro)));
  // o painel e o admin mostram o tipo de negócio e o modelo no menu e nos textos
  for (const caminho of [`/${slug}`, "/painel", "/admin"]) revalidatePath(caminho, "layout");
  // devolve o que ficou gravado: os prêmios novos já com o id, para a próxima publicação não duplicar
  const { data: depois } = await admin.from("estabelecimentos").select(CAMPOS_REGRAS).eq("id", id).single();
  const gravadas = depois as unknown as LinhaRegras | null;
  return { ok: true, regras: gravadas ? regrasDoBanco(gravadas) : r, mudancas: gravadas ? mudancasMarcadas(gravadas) : [] };
}

/** Recebe a imagem já reduzida pelo navegador: logo e selo em PNG, foto em JPEG. */
export async function enviarImagem(casaId: string, tipo: TipoImagem, form: FormData): Promise<{ ok: true; caminho: string } | { ok: false; erro: string }> {
  const acesso = await acessoAoEditor(casaId);
  if (!acesso) return { ok: false, erro: SEM_EDITOR };
  const foto = tipo === "foto";
  const arquivo = form.get("imagem");
  if (!(arquivo instanceof File) || arquivo.size > (foto ? 600_000 : 2_000_000)) return { ok: false, erro: "Essa imagem é grande demais. Tente outra." };
  const dados = Buffer.from(await arquivo.arrayBuffer());
  const tamanho = tamanhoPng(dados);
  const valida = foto ? dados.toString("hex", 0, 3) === "ffd8ff" : tamanho && tamanho.largura <= 1200 && tamanho.altura <= 1200;
  if (!valida) return { ok: false, erro: "Não consegui ler essa imagem. Tente uma foto ou um PNG." };

  const caminho = `${acesso.id}/${randomUUID()}.${foto ? "jpg" : "png"}`;
  const { error } = await supabaseAdmin().storage.from("logos").upload(caminho, dados, { contentType: foto ? "image/jpeg" : "image/png", cacheControl: "31536000" });
  if (error) {
    console.error("[editor] imagem", error.message);
    return { ok: false, erro: FALHA };
  }
  after(() => limparImagens(acesso.id, caminho));
  return { ok: true, caminho };
}

/** Apaga as imagens antigas que não estão em uso: ficam a nova, as publicadas, as do rascunho e as da última hora ("Desfazer"). */
async function limparImagens(id: string, nova: string) {
  const admin = supabaseAdmin();
  const [{ data: estab, error }, { data: arquivos }] = await Promise.all([
    admin.from("estabelecimentos").select("logo_path, visual, visual_rascunho").eq("id", id).single(),
    admin.storage.from("logos").list(id),
  ]);
  if (error || !arquivos) return;
  const emUso = [estab.visual, estab.visual_rascunho].map((v) => lerVisual(v, id)).flatMap((v) => [v?.logo, v?.selo, v?.foto]);
  const usadas = new Set([nova, estab.logo_path, ...emUso]);
  const umaHoraAtras = Date.now() - 3_600_000;
  const sobras = arquivos.filter((a) => Date.parse(a.created_at ?? "") < umaHoraAtras).map((a) => `${id}/${a.name}`).filter((c) => !usadas.has(c));
  if (sobras.length) await admin.storage.from("logos").remove(sobras);
}
