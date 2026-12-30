import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { estabelecimentoPorSlug } from "@/lib/publico";
import { carregarCartao, novidadesAceitas } from "@/lib/cartao";
import { qrSvg } from "@/lib/qr";
import { formatarReais } from "@/lib/dominio/dinheiro";
import { formatarDia } from "@/lib/dominio/datas";
import { appleConfigurado, googleConfigurado, walletVisivel } from "@/lib/wallet/config";
import { MolduraPublica } from "@/components/publico/MolduraPublica";
import { CartaoAoVivo } from "@/components/publico/CartaoAoVivo";
import { BotoesWallet, SalvarNaTelaInicial } from "@/components/publico/BotoesWallet";
import { PAGINAS_CARTAO } from "@/temas/paginas-cartao";
import { classesPagina } from "@/temas/classes-pagina";
import { iconesDo, temaDo, TEMAS } from "@/temas/config";
import { textoSobre } from "@/lib/tema";
import { AtivarAvisos } from "@/components/publico/AtivarAvisos";
import { GuardarCartaoNoAparelho } from "@/components/publico/CartaoNoAparelho";
import { pushConfigurado } from "@/lib/push";
import { PreferenciaNovidades } from "@/components/publico/PreferenciaNovidades";
import { SeusDados } from "@/components/publico/SeusDados";
import { apagarMeusDados, definirNovidades } from "./acoes";

type P = PageProps<"/[slug]/cartao/[token]">;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug, token } = await params;
  const estab = await estabelecimentoPorSlug(slug);
  return {
    title: estab ? `Meu cartão · ${estab.nome}` : "Cartão",
    robots: { index: false, follow: false },
    referrer: "no-referrer", // o link do cartão é secreto: não vaza para outros sites
    manifest: `/${slug}/cartao/${token}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: estab?.nome ?? "Cartão", statusBarStyle: "default" },
    icons: iconesDo(slug),
  };
}

export async function generateViewport({ params }: P): Promise<Viewport> {
  const estab = await estabelecimentoPorSlug((await params).slug);
  return { themeColor: estab?.cor_primaria ?? "#ffffff" };
}

export default async function PaginaCartao({ params, searchParams }: P) {
  const { slug, token } = await params;
  const { novo, recuperado } = await searchParams;
  const estab = await estabelecimentoPorSlug(slug);
  if (!estab) notFound();
  const cartao = await carregarCartao(estab.id, token);
  if (!cartao) notFound();

  const svg = await qrSvg(cartao.codigo);
  const chavePush = pushConfigurado() ? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY! : null;
  const novidades = await novidadesAceitas(estab.id, token);
  const acaoNovidades = definirNovidades.bind(null, slug, token);
  const acaoApagar = apagarMeusDados.bind(null, slug, token);
  // guarda o cartão neste aparelho; no Android, quem acabou de passar pelo formulário (cartão criado ou
  // recuperado pelo telefone) vai direto ao "Salvar no Google Wallet". Voltar traz de novo ao cartão web.
  const abrirGoogleWallet = walletVisivel() && googleConfigurado() && Boolean(novo || recuperado);
  const guardar = <GuardarCartaoNoAparelho slug={slug} token={token} abrirGoogleWallet={abrirGoogleWallet} />;
  // botões do Wallet perto do cartão (acima logo depois de criar/recuperar; abaixo nas outras visitas)
  const wallet = walletVisivel() ? <BotoesWallet token={token} slug={slug} apple={appleConfigurado()} google={googleConfigurado()} /> : null;
  const walletAcima = Boolean(novo || recuperado);
  const pontos = cartao.modelo === "pontos";
  const base = TEMAS[temaDo(slug)];
  const visualPontos = { faixa: base.faixa, texto: textoSobre(base.cor_primaria), logo: base.logoCartaoPontos };
  const porReal = pontos ? await pontosPorReal(estab.id) : 1;
  // a faixa de avisos pergunta pelo que o cliente ganha com ela
  const tituloAvisos = pontos ? "Quer saber quando liberar um prêmio?" : "Quer saber quando sua recompensa estiver pronta?";

  // Tema com página do cartão própria (ex.: Rosa Norte)
  const PaginaDoTema = PAGINAS_CARTAO[estab.tema];
  if (PaginaDoTema) {
    const c = classesPagina(estab.tema);
    return (
      <>
      {guardar}
      <PaginaDoTema
        outroCartaoHref={`/${slug}?novo=1`}
        estab={{ nome: estab.nome, logoUrl: estab.logoUrl }}
        primeiroNome={cartao.nome.split(" ")[0]}
        status={novo ? "novo" : recuperado ? "recuperado" : null}
        wallet={wallet}
        cartao={
          <CartaoAoVivo
            token={token}
            slug={slug}
            estab={{ nome: estab.nome, logoUrl: estab.logoUrl, tema: estab.tema, porEstadia: estab.porEstadia }}
            inicial={cartao}
            qrSvg={svg}
            visualPontos={visualPontos}
            classes={{ mensagem: c.mensagem, aviso: c.aviso }}
          />
        }
        avisos={
          chavePush ? (
            <AtivarAvisos
              token={token}
              slug={slug}
              chavePublica={chavePush}
              titulo={tituloAvisos}
              classes={{ caixa: c.caixa, botao: c.botao, texto: c.texto }}
            />
          ) : null
        }
        guardar={
          <div className="flex flex-col gap-3">
            <PreferenciaNovidades
              inicial={novidades}
              nomeEstabelecimento={estab.nome}
              acao={acaoNovidades}
              pergunta={Boolean(novo)}
              classes={{ caixa: c.caixa, texto: c.texto }}
            />
            <SalvarNaTelaInicial className={c.caixaNeutra} />
            <SeusDados
              slug={slug}
              token={token}
              acaoApagar={acaoApagar}
              classes={{ caixa: c.caixaNeutra, texto: c.texto, perigo: c.perigo }}
            />
          </div>
        }
        regras={{
          codigo: cartao.codigo,
          gastoMinimo: formatarReais(estab.gasto_minimo_centavos),
          meta: cartao.meta,
          recompensa: cartao.recompensa || null,
          pontos: pontos ? { porReal, premios: cartao.premios } : null,
        }}
        privacidadeHref={`/${slug}/privacidade`}
      />
      </>
    );
  }

  return (
    <MolduraPublica estab={estab}>
      {guardar}
      <div className="flex flex-col gap-6">
        {novo ? (
          <p role="status" className="rounded-2xl border-2 border-neutral-900 bg-white p-4 text-lg font-semibold">
            Pronto, {cartao.nome.split(" ")[0]}! Seu cartão foi criado.
          </p>
        ) : recuperado ? (
          <p role="status" className="rounded-2xl border-2 border-neutral-900 bg-white p-4 text-lg font-semibold">
            Este telefone já tinha um cartão: aqui está ele, com seus {pontos ? "pontos" : "selos"}.
          </p>
        ) : null}

        {/* Logo depois de criar: a pergunta das promoções aparece em destaque, antes do cartão */}
        {novo ? <PreferenciaNovidades inicial={novidades} nomeEstabelecimento={estab.nome} acao={acaoNovidades} pergunta /> : null}

        {walletAcima ? wallet : null}

        <CartaoAoVivo
          token={token}
          slug={slug}
          estab={{ nome: estab.nome, logoUrl: estab.logoUrl, tema: estab.tema, porEstadia: estab.porEstadia, visual: estab.visual }}
          inicial={cartao}
          qrSvg={svg}
          visualPontos={visualPontos}
        />

        {cartao.mudancas.length ? (
          <ul className="flex flex-col gap-1 rounded-2xl border-2 border-neutral-900 bg-white p-4" aria-label="Mudanças nos prêmios">
            {cartao.mudancas.map((m) => (
              <li key={m.nome}>
                <strong>{m.nome}</strong>{" "}
                {m.para === null
                  ? `sai da lista em ${formatarDia(m.em)}. Troque antes dessa data.`
                  : `passa de ${m.de.toLocaleString("pt-BR")} para ${m.para.toLocaleString("pt-BR")} pontos em ${formatarDia(m.em)}.`}
              </li>
            ))}
          </ul>
        ) : null}

        {chavePush ? <AtivarAvisos token={token} slug={slug} chavePublica={chavePush} titulo={tituloAvisos} /> : null}

        {novo ? null : <PreferenciaNovidades inicial={novidades} nomeEstabelecimento={estab.nome} acao={acaoNovidades} />}

        {walletAcima ? null : wallet}

        <section aria-labelledby="titulo-wallet" className="flex flex-col gap-3">
          <h2 id="titulo-wallet" className="text-xl font-bold">
            Guarde no celular
          </h2>
          <SalvarNaTelaInicial />
        </section>

        {/* "Verso" do cartão */}
        <section aria-labelledby="titulo-regras" className="flex flex-col gap-2 rounded-2xl border-2 border-neutral-900 bg-white p-5">
          <h2 id="titulo-regras" className="text-xl font-bold">
            Como funciona
          </h2>
          {pontos ? (
            <ul className="list-disc pl-6 text-base leading-relaxed">
              <li>
                Mostre o código <strong className="font-mono">{cartao.codigo}</strong> {estab.porEstadia ? "na recepção" : "no caixa"} a cada visita.
              </li>
              <li>
                Cada R$ 1 gasto vale {porReal === 1 ? "1 ponto" : `${porReal} pontos`}
                {estab.gasto_minimo_centavos > 0 ? `, em visitas a partir de ${formatarReais(estab.gasto_minimo_centavos)}` : ""}.
              </li>
              <li>Troque seus pontos pelo prêmio que quiser. O valor do prêmio sai do saldo e o resto continua no cartão.</li>
            </ul>
          ) : (
          <ul className="list-disc pl-6 text-base leading-relaxed">
              <li>
                Mostre o código <strong className="font-mono">{cartao.codigo}</strong> {estab.porEstadia ? "na recepção a cada hospedagem" : "no caixa a cada visita"}.
              </li>
              <li>
                {estab.porEstadia
                  ? "Cada hospedagem ganha 1 selo."
                  : estab.gasto_minimo_centavos > 0
                    ? `Visitas a partir de ${formatarReais(estab.gasto_minimo_centavos)} ganham 1 selo.`
                    : "Cada visita ganha 1 selo."}
              </li>
              <li>
                Com {cartao.meta} selos você ganha: <strong>{cartao.recompensa}</strong>.
              </li>
              {cartao.proximaRegra ? (
                <li>
                  A regra mudou, mas este cartão continua igual. No próximo, {cartao.proximaRegra.meta} selos valem: <strong>{cartao.proximaRegra.recompensa}</strong>.
                </li>
              ) : null}
              <li>A recompensa é entregue {estab.porEstadia ? "na recepção" : "no balcão"} e o cartão começa de novo.</li>
            </ul>
          )}
          <p className="mt-2 text-sm text-neutral-600">
            Guarde este link: é o seu cartão. Trocou de celular? Abra de novo com o mesmo celular e o seu primeiro nome.
          </p>
          <Link href={`/${slug}/privacidade`} className="mt-2 inline-flex min-h-11 items-center self-start text-sm font-semibold underline underline-offset-2">
            Política de privacidade
          </Link>
          <Link href={`/${slug}?novo=1`} className="inline-flex min-h-11 items-center self-start text-sm underline underline-offset-2">
            Não é o seu cartão? Criar outro
          </Link>
        </section>

        <SeusDados slug={slug} token={token} acaoApagar={acaoApagar} />
      </div>
    </MolduraPublica>
  );
}

/** Pontos por R$ 1 do estabelecimento (regra mostrada no "Como funciona"). */
async function pontosPorReal(estabelecimentoId: string) {
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { data } = await supabaseAdmin().from("estabelecimentos").select("pontos_por_real").eq("id", estabelecimentoId).single();
  return data?.pontos_por_real ?? 1;
}
