import Link from "next/link";
import { notFound } from "next/navigation";
import { BarChart3, ChevronLeft, Download, ExternalLink, Palette } from "lucide-react";
import { exigirSuperAdmin } from "@/lib/auth";
import { carregarEstabelecimento, donosDoEstabelecimento } from "@/lib/admin/dados";
import { formatarDia, formatarIso } from "@/lib/dominio/datas";
import { NOME_PLANO, planoAtual, type PlanoSaas } from "@/temas/editavel/visual";
import { temaDo } from "@/temas/config";
import { anonimizarCliente, atualizarGoogleWalletAgora, criarLoginDono, mudarPlano, cancelarMensalidade, redefinirSenhaDono, removerLoginDono, salvarEstabelecimento } from "@/app/admin/acoes";
import { FormEstabelecimento } from "@/components/admin/FormEstabelecimento";
import { FormAnonimizar, FormCancelarMensalidade, FormAtualizarGoogle, FormCriarDono, FormPlano, FormRedefinirSenha, FormRemoverDono } from "@/components/admin/Secoes";
import { classesBotao } from "@/components/ui/Botao";
import { assinaturaDaCasa } from "@/lib/cobranca";
import { formatarReais } from "@/lib/dominio/dinheiro";
import { clientesAtivos } from "@/lib/plano";
import { qrSvg } from "@/lib/qr";
import { SITE_URL } from "@/lib/env";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { ConsumoDados, SelosDados, type ConsumoMes, type SelosMes } from "@/components/painel/SelosDados";

export default async function EditarEstabelecimento({ params, searchParams }: PageProps<"/admin/[id]">) {
  await exigirSuperAdmin();
  const { id } = await params;
  const { criado, dono } = await searchParams;
  const estab = await carregarEstabelecimento(id);
  if (!estab) notFound();

  const supabase = await supabaseServidor();
  const [donos, qrPagina, selos, consumo, ativos, assinatura, pagos] = await Promise.all([
    donosDoEstabelecimento(id),
    qrSvg(`${SITE_URL}/${estab.slug}`),
    supabase.rpc("selos_por_mes", { p_estab: id, p_meses: 12 }),
    supabase.rpc("consumo_por_mes", { p_estab: id, p_meses: 12 }),
    clientesAtivos(id),
    assinaturaDaCasa(id),
    supabase.from("cobrancas").select("id, plano, forma, valor_centavos, status, pago_em, mp_pagamento_id").eq("estabelecimento_id", id).in("status", ["paga", "devolvida"]).order("pago_em", { ascending: false }).limit(24),
  ]);
  const emTeste = estab.plano !== null && estab.teste_ate !== null && Date.parse(estab.teste_ate) > new Date().getTime();
  const inicial = { ...estab, id: undefined, logo_path: undefined, plano: undefined, teste_ate: undefined, plano_novo: undefined, plano_muda_em: undefined };
  const urlPublica = `${SITE_URL}/${estab.slug}`;

  return (
    <div className="flex min-w-0 flex-col gap-10 [overflow-wrap:anywhere]">
      <div className="flex flex-col gap-3">
        <Link href="/admin" className="flex min-h-11 items-center gap-1 self-start font-semibold text-restinga">
          <ChevronLeft aria-hidden className="size-5" /> Estabelecimentos
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl text-restinga">{estab.nome}</h1>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${estab.ativo ? "bg-lima" : "bg-carvao/10"}`}>
            {estab.ativo ? "Ativo" : "Inativo"}
          </span>
        </div>
        <a href={urlPublica} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-1 self-start font-semibold text-restinga underline underline-offset-4">
          {urlPublica.replace(/^https?:\/\//, "")} <ExternalLink aria-hidden className="size-4 shrink-0" />
        </a>
        <Link href={`/admin/${id}/clientes`} className={`${classesBotao("principal")} self-start`}>
          <BarChart3 aria-hidden className="size-5" /> Clientes e métricas
        </Link>
        {temaDo(estab.slug) === "basico" ? (
          <Link href={`/admin/${id}/cartao`} className={`${classesBotao("secundario")} self-start`}>
            <Palette aria-hidden className="size-5" /> Montar o cartão
          </Link>
        ) : null}
        <p className="text-sm text-carvao/80">
          Modelo: <strong>{estab.modelo === "pontos" ? "pontos" : "selos"}</strong> · Design da página e do cartão: <strong>{temaDo(estab.slug) === "basico" ? "editor do cartão" : temaDo(estab.slug)}</strong>
        </p>
        {criado ? (
          <p role="status" className="rounded-xl bg-lima px-4 py-3 font-medium">
            Estabelecimento criado. Agora crie o login do dono e baixe o QR Code.
          </p>
        ) : null}
      </div>

      {estab.plano ? null : estab.modelo === "pontos" ? (
        <ConsumoDados
          meses={(consumo.data ?? []) as ConsumoMes[]}
          percentual={estab.percentual_consumo}
          explicacao="Base da cobrança de pontos: soma de todas as visitas registradas no mês (a primeira do cliente também), sem as removidas. O dono vê este mesmo bloco em Métricas. Cliente apagado sai da conta."
        />
      ) : (
        <SelosDados
          meses={(selos.data ?? []) as SelosMes[]}
          explicacao="Para a cobrança mensal (fixo + valor por selo): selos ganhos no mês, já descontados os desfeitos e removidos. Resgates não descontam; cliente apagado não muda o que já foi dado."
        />
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2">
        <section aria-labelledby="titulo-qr" className="flex flex-col gap-4 rounded-2xl bg-white p-5">
          <h2 id="titulo-qr" className="font-display text-2xl text-restinga">QR Code</h2>
          <div className="flex items-center gap-4">
            <div className="size-32 shrink-0 [&_svg]:size-full" aria-hidden dangerouslySetInnerHTML={{ __html: qrPagina }} />
            <p className="text-sm">Leva para a página de cadastro. Imprima e deixe no balcão ou nas mesas.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`/admin/${id}/qr/pdf`} className={classesBotao("principal")} download>
              <Download aria-hidden className="size-5" /> PDF para imprimir
            </a>
            <a href={`/admin/${id}/qr/png`} className={classesBotao("secundario")} download>
              <Download aria-hidden className="size-5" /> PNG
            </a>
          </div>
        </section>

        <section aria-labelledby="titulo-dono" className="flex flex-col gap-4 rounded-2xl bg-white p-5">
          <h2 id="titulo-dono" className="font-display text-2xl text-restinga">Login do dono</h2>
          {dono === "criado" ? (
            <p role="status" className="rounded-xl bg-lima px-4 py-3 font-medium">
              Login criado. Passe ao dono o e-mail e a senha inicial que você digitou.
            </p>
          ) : dono === "removido" ? (
            <p role="status" className="rounded-xl bg-lima px-4 py-3 font-medium">
              Login removido. Crie o novo login abaixo.
            </p>
          ) : null}
          {donos.length === 0 ? (
            <FormCriarDono acao={criarLoginDono.bind(null, id)} />
          ) : (
            donos.map((d) => (
              <div key={d.userId} className="flex flex-col gap-3">
                <p>
                  Login: <strong>{d.email}</strong>
                </p>
                <FormRedefinirSenha acao={redefinirSenhaDono.bind(null, id, d.userId)} email={d.email} />
                <FormRemoverDono acao={removerLoginDono.bind(null, id, d.userId)} email={d.email} />
              </div>
            ))
          )}
        </section>
      </div>

      <section aria-labelledby="titulo-plano" className="flex flex-col gap-4 rounded-2xl bg-white p-5">
        <h2 id="titulo-plano" className="font-display text-2xl text-restinga">Plano</h2>
        <p>
          Hoje: <strong>{planoAtual(estab) ? NOME_PLANO[planoAtual(estab)!] : "acordo antigo, sem limites"}</strong>
          {emTeste ? `, em teste até ${formatarDia(estab.teste_ate!)}` : ""}
          {estab.plano ? `. ${ativos.toLocaleString("pt-BR")} clientes ativos.` : "."}
          {estab.plano_novo ? ` O dono pediu ${NOME_PLANO[estab.plano_novo as PlanoSaas]} a partir de ${formatarDia(estab.plano_muda_em!)}.` : ""}
        </p>
        <FormPlano acao={mudarPlano.bind(null, id)} plano={estab.plano ?? ""} testeAte={emTeste ? formatarIso(estab.teste_ate!) : ""} />
        {assinatura ? (
          <p>
            Mensalidade no {assinatura.forma === "pix" ? "Pix" : "cartão"}: <strong>{NOME_PLANO[assinatura.plano]}</strong>,{" "}
            {assinatura.status === "cancelada" ? "cancelada, vale até" : "paga até"} {formatarDia(assinatura.pago_ate!)}.
          </p>
        ) : null}
        {assinatura?.status === "ativa" ? <FormCancelarMensalidade acao={cancelarMensalidade.bind(null, id)} /> : null}
        {pagos.data?.length ? (
          <details>
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-restinga underline underline-offset-4">Pagamentos ({pagos.data.length})</summary>
            <ul className="divide-y divide-restinga/20">
              {pagos.data.map((c) => (
                <li key={c.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                  <span>{formatarDia(c.pago_em!)} · {NOME_PLANO[c.plano as PlanoSaas]} · {c.forma === "pix" ? "Pix" : "cartão"} · nº {c.mp_pagamento_id}</span>
                  <strong className="tabular-nums">{formatarReais(c.valor_centavos)}{c.status === "devolvida" ? " (devolvido)" : ""}</strong>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      <FormEstabelecimento
        acao={salvarEstabelecimento.bind(null, id)}
        inicial={inicial}
        novo={false}
        urlBase={SITE_URL}
      />

      <section aria-labelledby="titulo-google" className="flex flex-col gap-4 rounded-2xl bg-white p-5">
        <h2 id="titulo-google" className="font-display text-2xl text-restinga">Google Wallet</h2>
        <p>
          Salvar o estabelecimento já atualiza os cartões. Use este botão quando algo não mudar no cartão: ele atualiza agora o
          nome, a logo, a cor e todos os cartões salvos, e mostra aqui o que o Google respondeu.
        </p>
        <FormAtualizarGoogle acao={atualizarGoogleWalletAgora.bind(null, id)} />
      </section>

      <section aria-labelledby="titulo-lgpd" className="flex flex-col gap-4 rounded-2xl border-2 border-carvao/15 bg-white p-5">
        <h2 id="titulo-lgpd" className="font-display text-2xl text-restinga">Apagar dados de um cliente (LGPD)</h2>
        <p>
          Use quando um cliente pedir a exclusão. O cliente é apagado de vez: cadastro, cartão, visitas e histórico saem do
          sistema e das métricas, e o cartão deixa de funcionar. <strong>Não dá para desfazer.</strong>
        </p>
        <FormAnonimizar acao={anonimizarCliente.bind(null, id)} />
      </section>
    </div>
  );
}
