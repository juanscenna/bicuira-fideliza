"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Download, ImagePlus, Loader2, Lock, MessageCircle, Trash2, Undo2 } from "lucide-react";
import { enviarImagem, publicarCartao, salvarRascunho, type TipoImagem } from "@/app/painel/cartao/acoes";
import { Botao, classesBotao } from "@/components/ui/Botao";
import { linkWhatsApp } from "@/components/vendas/conteudo";
import { formatarDia } from "@/lib/dominio/datas";
import { formatarReais } from "@/lib/dominio/dinheiro";
import { selaPorEstadia, TIPOS_NEGOCIO, type TipoNegocio } from "@/lib/dominio/negocio";
import { bloqueiosRegras, comNegocio, errosRegras, planoNecessario, regrasNoPlano, type MudancaPremio, type Regras } from "@/lib/dominio/regras";
import { textoSobre } from "@/lib/tema";
import { CartaoEditavel, CartaoPontosEditavel } from "@/temas/editavel/Cartao";
import { DESENHO_SELO } from "@/temas/editavel/icones";
import {
  bloqueios, CORES_INICIAIS, estiloDo, iconeDoNegocio, ICONES_SELO, MODELOS, NOME_PLANO, NOMES_MODELO, visualNoPlano,
  type ModeloVisual, type PlanoSaas, type Visual,
} from "@/temas/editavel/visual";
import { prepararImagem } from "./logo";
import { PassoRegras } from "./PassoRegras";
import { Cadeado, OPCAO, TITULO } from "./pecas";

type Cartao = { visual: Visual; regras: Regras };
type Casa = { id: string; nome: string; temClientes: boolean };

const PASSOS = ["Modelo", "Cores", "Regras", "Conferir"];
const [MODELO, CORES_E_LOGO, REGRAS, CONFERIR] = [0, 1, 2, 3];
const CORES: Record<string, string> = {
  "#1F6F5C": "Verde", "#0F6E8C": "Azul mar", "#1D3F72": "Azul escuro", "#6B3FA0": "Roxo", "#B3261E": "Vermelho",
  "#D9480F": "Laranja", "#F2B632": "Amarelo", "#7A3E22": "Marrom", "#C2185B": "Rosa", "#2B2B2B": "Preto",
};

/** Editor do cartão (docs/EDITOR-CARTAO.md): um passo por tela, com o cartão à vista. Usado pelo dono e, no /admin, pela Bicuíra. */
export function Editor({ inicial, publicado, plano: planoDaCasa, baseLogos, enderecoPagina, casa, qrSvg, mudancas: mudancasIniciais, bicuira = false }: {
  inicial: Cartao;
  publicado: { visual: Visual | null; regras: Regras };
  plano: PlanoSaas | null;
  baseLogos: string;
  enderecoPagina: string;
  casa: Casa;
  qrSvg: string;
  mudancas: MudancaPremio[];
  /** aberto pela Bicuíra no /admin: sem cadeados e podendo trocar selos ↔ pontos */
  bicuira?: boolean;
}) {
  const plano = bicuira ? null : planoDaCasa;
  const [{ visual, regras }, setCartao] = useState(inicial);
  const [noAr, setNoAr] = useState(publicado);
  const [mudancas, setMudancas] = useState(mudancasIniciais);
  // o passo fica no endereço: o "voltar" do celular volta um passo
  const passo = Math.min(Math.max(Number(useSearchParams().get("passo") ?? 1) - 1 || 0, 0), CONFERIR);
  const [situacao, setSituacao] = useState<"" | "salvando" | "salvo" | "erro">("");
  const [coresLogo, setCoresLogo] = useState<string[]>([]);
  const [mostrarErros, setMostrarErros] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => () => clearTimeout(espera.current), []);

  /** Muda o cartão na hora e guarda o rascunho logo depois da última mudança. */
  function mudar(parte: Partial<Cartao>) {
    const novo = { visual, regras, ...parte };
    setCartao(novo);
    setAviso(null);
    setSituacao("salvando");
    clearTimeout(espera.current);
    espera.current = setTimeout(async () => {
      const r = await salvarRascunho(casa.id, novo.visual, novo.regras).catch(() => ({ ok: false }));
      setSituacao(r.ok ? "salvo" : "erro");
    }, 700);
  }
  const mudarVisual = (parte: Partial<Visual>) => mudar({ visual: { ...visual, ...parte } });
  const mudarRegras = (parte: Partial<Regras>) => mudar({ regras: { ...regras, ...parte } });

  function escolherNegocio(tipo: TipoNegocio) {
    // o ícone acompanha o negócio enquanto a pessoa não escolheu outro
    const icone = visual.icone === iconeDoNegocio(regras.tipo_negocio) ? iconeDoNegocio(tipo) : visual.icone;
    mudar({ visual: { ...visual, icone }, regras: comNegocio(regras, tipo, casa.temClientes) });
  }

  function irPara(n: number) {
    window.history.pushState(null, "", `?passo=${n + 1}`);
    topo.current?.scrollIntoView({ block: "start" });
  }

  const erros = errosRegras(regras);
  const temErro = Object.keys(erros).length > 0;

  function continuar() {
    if (passo === REGRAS && temErro) {
      setMostrarErros(true);
      // espera o erro aparecer para levar a pessoa até ele
      requestAnimationFrame(() => topo.current?.querySelector<HTMLElement>("[aria-invalid=true], [role=alert]")?.scrollIntoView({ block: "center" }));
      return;
    }
    irPara(passo + 1);
  }

  async function publicar() {
    clearTimeout(espera.current);
    setPublicando(true);
    const r = await publicarCartao(casa.id, visual, regras).catch(() => ({ ok: false as const, erro: "Sem conexão. Tente de novo." }));
    setPublicando(false);
    if (r.ok) {
      setCartao({ visual, regras: r.regras });
      setNoAr({ visual, regras: r.regras });
      setMudancas(r.mudancas);
      setSituacao("");
    }
    setAviso(r.ok ? { ok: true, texto: "Publicado! Os clientes já veem o cartão novo." } : { ok: false, texto: r.erro });
  }

  const regraMudou = !iguais(regras, noAr.regras);
  const mudou = !iguais(visual, noAr.visual) || regraMudou;
  const presos = [...bloqueios(visual, plano), ...bloqueiosRegras(regras, plano)];
  const porEstadia = selaPorEstadia(regras.tipo_negocio);
  const premios = regras.premios.map((p, i) => ({ id: p.id ?? String(i), nome: p.nome || "Seu prêmio", pontos: p.pontos || 1 })).sort((a, b) => a.pontos - b.pontos);
  const cartao = (v: Visual, compacto: boolean) => {
    const comum = {
      compacto,
      qrSvg,
      estab: { nome: casa.nome, porEstadia, logoUrl: v.logo ? baseLogos + v.logo : null, visual: v },
      cliente: { nome: "Cliente exemplo", codigo: "ABC123" },
    };
    const meta = regras.geral.meta || 10;
    return regras.modelo === "pontos" ? (
      <CartaoPontosEditavel {...comum} visual={v} saldo={saldoExemplo(premios)} premios={premios} />
    ) : (
      <CartaoEditavel {...comum} carimbos={Math.ceil(meta * 0.6)} meta={meta} recompensa={regras.geral.recompensa || "Seu prêmio"} carimboNovo={null} />
    );
  };
  const comTeclado = passo === REGRAS; // passo de digitar: a prévia não fica presa, para o campo continuar visível

  return (
    <div ref={topo} className="flex scroll-mt-4 flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-3xl leading-none text-restinga md:text-4xl">{bicuira ? "Montar o cartão" : "Seu cartão"}</h1>
        <p role="status" className="text-right text-sm text-carvao/80">
          {situacao === "salvando" ? "Salvando…" : situacao === "salvo" ? "Rascunho salvo" : situacao === "erro" ? "Não salvou. Confira a internet." : mudou ? (noAr.visual ? "Mudanças não publicadas" : "Ainda não publicado") : "Publicado"}
        </p>
      </div>
      {bicuira ? (
        <p className="rounded-2xl bg-white p-4">
          Plano da casa: <strong>{planoDaCasa ? NOME_PLANO[planoDaCasa] : "acordo antigo"}</strong>. Aqui não há cadeados. O rascunho aparece no painel do dono, que pode conferir e publicar.
        </p>
      ) : null}

      <ol className="grid grid-cols-4 gap-2" aria-label="Passos">
        {PASSOS.map((nome, i) => (
          <li key={nome}>
            <button
              type="button"
              onClick={() => irPara(i)}
              aria-current={i === passo ? "step" : undefined}
              className={`min-h-11 w-full cursor-pointer border-t-4 pt-1.5 text-left text-sm font-semibold ${i <= passo ? "border-restinga text-restinga" : "border-restinga/20 text-carvao/80"}`}
            >
              <span className="max-[340px]:hidden">{i + 1}. </span>{nome}
            </button>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,1fr)_340px] md:gap-8">
        {/* celular: a prévia fica presa no topo enquanto a pessoa escolhe; no último passo o cartão aparece inteiro */}
        <section
          aria-label="Prévia do cartão"
          className={`-mx-4 bg-areia px-4 pb-3 md:sticky md:top-6 md:order-2 md:mx-0 md:p-0 ${passo < REGRAS ? "sticky top-0 z-10 pt-2 max-md:[@media(max-height:600px)]:static" : ""}`}
        >
          {passo === CONFERIR ? (
            cartao(visual, false)
          ) : (
            <>
              <div className="mx-auto w-[380px] [zoom:0.68] md:hidden">{cartao(visual, true)}</div>
              <div className="hidden md:block">{cartao(visual, false)}</div>
            </>
          )}
        </section>

        <div className={`flex min-w-0 flex-col gap-7 ${comTeclado ? "" : "max-md:[&_input]:scroll-mt-80"}`}>
          {passo === MODELO ? (
            <PassoModelo visual={visual} plano={plano} casa={casa.nome} negocio={regras.tipo_negocio} bicuira={bicuira} aoNegocio={escolherNegocio} mudar={mudarVisual} cartao={cartao} />
          ) : null}
          {passo === CORES_E_LOGO ? (
            <PassoCores casaId={casa.id} visual={visual} plano={plano} baseLogos={baseLogos} coresLogo={coresLogo} setCoresLogo={setCoresLogo} mudar={mudarVisual} />
          ) : null}
          {passo === REGRAS ? (
            <PassoRegras
              regras={regras}
              plano={plano}
              casa={casa.nome}
              trava={casa.temClientes && !bicuira ? noAr.regras.modelo : null}
              avisoRegraAntiga={casa.temClientes}
              erros={mostrarErros ? erros : {}}
              mudar={mudarRegras}
            />
          ) : null}
          {passo === CONFERIR ? (
            <section className="flex flex-col gap-4">
              <h2 className={TITULO}>Tudo certo?</h2>
              <Resumo r={regras} />
              <p>
                {noAr.visual
                  ? "Ao publicar, quem já tem o cartão vê a mudança na próxima vez que abrir. Selos e pontos juntados continuam iguais."
                  : "Ao publicar, este passa a ser o cartão e a página de cadastro que os clientes veem."}
              </p>
              {casa.temClientes && regraMudou ? (
                <p>
                  {regras.modelo === "pontos"
                    ? "Prêmio mais caro ou retirado só muda 30 dias depois, com aviso no cartão."
                    : "Quem já tem selos termina na regra antiga. A nova vale no próximo cartão."}
                </p>
              ) : null}
              {casa.temClientes && regras.modelo !== noAr.regras.modelo ? (
                <p className="rounded-2xl border-2 border-sol bg-white p-4 font-medium">
                  Todos os clientes passam de {noAr.regras.modelo} para {regras.modelo} e começam do zero. O que eles juntaram fica guardado, mas não aparece.
                </p>
              ) : null}
              {temErro ? (
                <div className="flex flex-col gap-3 rounded-2xl border-2 border-sol bg-white p-4">
                  <p className="font-semibold">Falta completar as regras: {Object.values(erros)[0]}</p>
                  <Botao type="button" onClick={() => { setMostrarErros(true); irPara(REGRAS); }}>Completar as regras</Botao>
                </div>
              ) : presos.length ? (
                <div className="flex flex-col gap-3 rounded-2xl border-2 border-restinga bg-white p-4">
                  <p className="flex gap-2 font-semibold">
                    <Lock aria-hidden className="mt-0.5 size-5 shrink-0" />
                    <span>Você está usando {emLista(presos.map((b) => b.oque))}. Isso é do plano {planoNecessario(presos)}.</span>
                  </p>
                  <a href={linkWhatsApp(`Olá! Quero mudar o plano da ${casa.nome} para usar mais opções no cartão.`)} target="_blank" rel="noreferrer" className={classesBotao("principal")}>
                    Mudar de plano
                  </a>
                  <Botao type="button" variante="secundario" onClick={() => mudar({ visual: visualNoPlano(visual, plano!), regras: regrasNoPlano(regras, plano!) })}>
                    Usar o que o meu plano inclui
                  </Botao>
                </div>
              ) : mudou ? (
                <Botao type="button" grande onClick={publicar} disabled={publicando}>
                  {publicando ? <Loader2 aria-hidden className="size-5 animate-spin" /> : null}
                  {publicando ? "Publicando…" : "Publicar"}
                </Botao>
              ) : aviso?.ok ? null : (
                <p className="flex items-center gap-2 font-semibold text-restinga">
                  <Check aria-hidden className="size-5" strokeWidth={3} /> Este cartão já está publicado.
                </p>
              )}
              {aviso ? (
                <p role="status" className={`rounded-xl px-4 py-3 font-medium ${aviso.ok ? "bg-lima" : "border-2 border-sol bg-white"}`}>{aviso.texto}</p>
              ) : null}
              {mudancas.length ? (
                <div>
                  <h3 className="font-semibold text-restinga">Mudanças marcadas</h3>
                  <ul className="list-disc pl-5">
                    {mudancas.map((m) => (
                      <li key={m.nome}>
                        {m.nome} {m.para === null ? "sai da lista" : `passa a ${m.para.toLocaleString("pt-BR")} pontos`} em {formatarDia(m.em)}.
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {noAr.visual ? (
                <div className="flex flex-col gap-3 rounded-2xl bg-white p-4">
                  <h3 className="font-semibold text-restinga">Mostre aos clientes</h3>
                  <p>Imprima o QR Code e deixe no balcão ou nas mesas.</p>
                  <a href={`/admin/${casa.id}/qr/pdf`} download className={classesBotao(mudou ? "secundario" : "principal")}>
                    <Download aria-hidden className="size-5" /> Folha para imprimir
                  </a>
                  <a href={`/admin/${casa.id}/qr/png`} download className={classesBotao("secundario")}>
                    <Download aria-hidden className="size-5" /> Só o QR Code
                  </a>
                  <a href={enderecoPagina} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center self-start font-semibold text-restinga underline underline-offset-4">
                    Ver a página dos clientes
                  </a>
                </div>
              ) : null}
            </section>
          ) : null}

          <div className="flex gap-3">
            {passo > 0 ? (
              <Botao type="button" variante="secundario" onClick={() => irPara(passo - 1)}>
                <ArrowLeft aria-hidden className="size-5" /> Voltar
              </Botao>
            ) : null}
            {passo < CONFERIR ? (
              <Botao type="button" className="flex-1" onClick={continuar}>
                Continuar
              </Botao>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/** As regras em poucas linhas, para conferir antes de publicar. */
function Resumo({ r }: { r: Regras }) {
  const minimo = r.gasto_minimo_centavos ?? 0;
  const linhas: [string, string][] = [
    ["Negócio", TIPOS_NEGOCIO[r.tipo_negocio]],
    ...(r.modelo === "pontos"
      ? ([
          ["Pontos", `${r.pontos_por_real ?? 0} a cada R$ 1`],
          ...r.premios.map((p) => [p.nome || "Prêmio sem nome", `${(p.pontos ?? 0).toLocaleString("pt-BR")} pontos`] as [string, string]),
        ] as [string, string][])
      : r.separado
        ? ([["Morador", `${r.geral.meta} selos: ${r.geral.recompensa}`], ["Turista", `${r.turista.meta} selos: ${r.turista.recompensa}`]] as [string, string][])
        : ([["Prêmio", `${r.geral.meta} selos: ${r.geral.recompensa}`]] as [string, string][])),
    ...(selaPorEstadia(r.tipo_negocio) ? [] : ([["Gasto mínimo", minimo ? formatarReais(minimo) : "Sem mínimo"]] as [string, string][])),
  ];
  return (
    <dl className="rounded-2xl bg-white px-4 py-1">
      {linhas.map(([nome, valor], i) => (
        <div key={i} className="flex justify-between gap-4 border-b border-restinga/15 py-2.5 last:border-0">
          <dt className="min-w-0 text-carvao/80 [overflow-wrap:anywhere]">{nome}</dt>
          <dd className="min-w-0 text-right font-semibold [overflow-wrap:anywhere]">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

type Mudar = (parte: Partial<Visual>) => void;

function PassoModelo({ visual, plano, casa, negocio, bicuira, aoNegocio, mudar, cartao }: { visual: Visual; plano: PlanoSaas | null; casa: string; negocio: TipoNegocio; bicuira: boolean; aoNegocio: (t: TipoNegocio) => void; mudar: Mudar; cartao: (v: Visual, compacto: boolean) => ReactNode }) {
  const criacaoPresa = plano === "gratis" || plano === "essencial";
  return (
    <>
      <fieldset>
        <legend className={`mb-1 ${TITULO}`}>Qual é o seu negócio?</legend>
        <p className="mb-3 text-sm text-carvao/80">Muda os textos e a sugestão de prêmio. O modelo você escolhe abaixo.</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TIPOS_NEGOCIO) as TipoNegocio[]).map((t) => (
            <label key={t} className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-restinga/20 bg-white px-4 font-semibold text-restinga has-checked:border-restinga has-checked:bg-restinga has-checked:text-areia has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-restinga">
              <input type="radio" name="negocio" className="sr-only" checked={negocio === t} onChange={() => aoNegocio(t)} />
              {negocio === t ? <Check aria-hidden className="size-4" strokeWidth={3} /> : null}
              {TIPOS_NEGOCIO[t]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className={`mb-3 ${TITULO}`}>Escolha um modelo</legend>
        <div className="grid grid-cols-2 gap-3">
          {MODELOS.map((m) => {
            const opcao = comModelo(visual, m, plano);
            const preso = bloqueios({ ...opcao, destaque: null, selo: null, foto: null }, plano)[0];
            return (
              <label key={m} className={`${OPCAO} flex-col gap-2 p-2`}>
                <input type="radio" name="modelo" className="sr-only" checked={visual.modelo === m} onChange={() => mudar(opcao)} />
                <span aria-hidden inert className="block h-[10.5rem] overflow-hidden rounded-xl bg-areia/60 p-1.5">
                  <span className="mx-auto block w-[380px] [zoom:0.37] max-[380px]:[zoom:0.32] max-[340px]:[zoom:0.26]">{cartao(opcao, true)}</span>
                </span>
                <span className="px-1 pb-1">
                  <span className="flex items-center justify-between gap-1 font-semibold text-restinga">
                    {NOMES_MODELO[m].nome}
                    {visual.modelo === m ? <Check aria-hidden className="size-5" strokeWidth={3} /> : null}
                  </span>
                  <span className="block text-sm leading-snug text-carvao/80">{NOMES_MODELO[m].descricao}</span>
                  {preso ? <Cadeado plano={preso.plano} /> : null}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {bicuira ? null : <section className="flex flex-col items-start gap-2 border-t-2 border-restinga/15 pt-5">
        <h2 className="font-semibold text-restinga">Prefere que a Bicuíra crie?</h2>
        <p className="text-carvao/90">A gente faz o cartão com a cara da sua casa: foto no topo e um selo desenhado só para você.</p>
        {criacaoPresa ? <Cadeado plano="profissional" /> : null}
        <a
          href={linkWhatsApp(criacaoPresa ? `Olá! Quero saber do plano Profissional para a ${casa}, com o cartão criado por vocês.` : `Olá! Quero que vocês criem o cartão da ${casa}.`)}
          target="_blank"
          rel="noreferrer"
          className={classesBotao("secundario")}
        >
          <MessageCircle aria-hidden className="size-5" /> {criacaoPresa ? "Saber mais" : "Quero que a Bicuíra crie"}
        </a>
      </section>}
    </>
  );
}

function PassoCores({ casaId, visual, plano, baseLogos, coresLogo, setCoresLogo, mudar }: { casaId: string; visual: Visual; plano: PlanoSaas | null; baseLogos: string; coresLogo: string[]; setCoresLogo: (c: string[]) => void; mudar: Mudar }) {
  const extrasPresos = plano === "gratis" || plano === "essencial";
  const ajustada = estiloDo(visual).acento !== visual.cor;
  const travaDestaque = plano === "gratis";
  return (
    <>
      <Imagem
        titulo="Logo"
        tipo="logo"
        ajuda="Pode ser foto da galeria. Fica melhor com fundo branco ou transparente."
        casaId={casaId}
        base={baseLogos}
        valor={visual.logo}
        aoMudar={(logo, cores) => { setCoresLogo(cores); mudar({ logo }); }}
      />

      <Cores titulo="Cor principal" nome="cor" valor={visual.cor} sugeridas={coresLogo} aoMudar={(cor) => mudar({ cor })}>
        {ajustada ? <p className="text-sm text-carvao/80">Nos textos, ajustamos um pouco o tom para todo mundo conseguir ler.</p> : null}
      </Cores>

      <Cores titulo="Cor dos selos" nome="destaque" valor={visual.destaque} sugeridas={coresLogo} igual aoMudar={(destaque) => mudar({ destaque })} aoIgualar={() => mudar({ destaque: null })}>
        {travaDestaque ? <Cadeado plano="essencial" /> : null}
      </Cores>

      <fieldset>
        <legend className={`mb-3 ${TITULO}`}>Desenho do selo</legend>
        <div className="grid grid-cols-6 gap-2">
          {ICONES_SELO.map((i) => {
            const { nome, Icone } = DESENHO_SELO[i];
            return (
              <label key={i} title={nome} className="relative grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-transparent bg-white text-restinga has-checked:border-restinga has-checked:bg-lima has-focus-visible:outline-3 has-focus-visible:outline-restinga">
                <input type="radio" name="icone" className="sr-only" aria-label={nome} checked={!visual.selo && visual.icone === i} onChange={() => mudar({ icone: i, selo: null })} />
                <Icone aria-hidden className="size-6" />
              </label>
            );
          })}
        </div>
      </fieldset>

      <Imagem
        titulo="Selo só seu"
        tipo="selo"
        ajuda="Um desenho no lugar do ícone. Use um PNG quadrado, de fundo transparente."
        casaId={casaId}
        base={baseLogos}
        valor={visual.selo}
        aoMudar={(selo) => mudar({ selo })}
      >
        {extrasPresos ? <Cadeado plano="profissional" /> : null}
      </Imagem>
      <Imagem
        titulo="Foto no topo"
        tipo="foto"
        ajuda="A praia, o prato ou a fachada. Escurecemos um pouco para o nome continuar legível."
        casaId={casaId}
        base={baseLogos}
        valor={visual.foto}
        aoMudar={(foto) => mudar({ foto })}
      >
        {extrasPresos ? <Cadeado plano="profissional" /> : null}
      </Imagem>
    </>
  );
}

const ENVIAR: Record<TipoImagem, string> = { logo: "Enviar logo", selo: "Enviar desenho", foto: "Enviar foto" };

/** Envio de imagem com trocar, tirar e desfazer. */
function Imagem({ titulo, tipo, ajuda, casaId, base, valor, aoMudar, children }: {
  titulo: string; tipo: TipoImagem; ajuda: string; casaId: string; base: string; valor: string | null; aoMudar: (caminho: string | null, cores: string[]) => void; children?: ReactNode;
}) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [tirada, setTirada] = useState<string | null>(null);

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro("");
    setEnviando(true);
    try {
      const { imagem, cores } = await prepararImagem(arquivo, tipo);
      const form = new FormData();
      form.set("imagem", imagem, tipo);
      const r = await enviarImagem(casaId, tipo, form);
      if (!r.ok) return setErro(r.erro);
      setTirada(null);
      aoMudar(r.caminho, cores);
    } catch {
      setErro("Não consegui ler essa imagem. Tente uma foto ou um PNG.");
    } finally {
      setEnviando(false);
    }
  }

  const acao = "flex size-12 cursor-pointer items-center justify-center rounded-xl text-restinga";
  return (
    <section className="flex flex-col gap-3" aria-label={titulo}>
      <h2 className={TITULO}>{titulo}</h2>
      <div className="flex items-center gap-3">
        {valor ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={base + valor} alt={`${titulo}: imagem atual`} className="h-20 min-w-0 max-w-36 rounded-xl bg-white object-contain p-2" />
        ) : null}
        <label className={`${classesBotao("secundario")} has-focus-visible:outline-3 has-focus-visible:outline-restinga`}>
          {enviando ? <Loader2 aria-hidden className="size-5 animate-spin" /> : <ImagePlus aria-hidden className="size-5" />}
          {enviando ? "Enviando…" : valor ? "Trocar" : ENVIAR[tipo]}
          <input type="file" aria-label={`${titulo}: escolher imagem`} accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={enviando} onChange={(e) => { void escolher(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {valor ? (
          <button type="button" aria-label={`Tirar: ${titulo}`} onClick={() => { setTirada(valor); aoMudar(null, []); }} className={acao}>
            <Trash2 aria-hidden className="size-5" />
          </button>
        ) : tirada ? (
          <button type="button" onClick={() => { aoMudar(tirada, []); setTirada(null); }} className="flex min-h-12 cursor-pointer items-center gap-1.5 px-2 font-semibold text-restinga">
            <Undo2 aria-hidden className="size-5" /> Desfazer
          </button>
        ) : null}
      </div>
      {erro ? <p role="alert" className="font-medium">{erro}</p> : <p className="text-sm text-carvao/80">{ajuda}</p>}
      {children}
    </section>
  );
}

function Cores({ titulo, nome, valor, sugeridas, igual, aoMudar, aoIgualar, children }: {
  titulo: string; nome: string; valor: string | null; sugeridas: string[]; igual?: boolean; aoMudar: (cor: string) => void; aoIgualar?: () => void; children?: ReactNode;
}) {
  const amostra = (cor: string, rotulo: string) => (
    <label key={cor} className="relative grid size-11 cursor-pointer place-items-center rounded-full border-2 border-carvao/20 has-checked:border-4 has-checked:border-white has-checked:shadow-[0_0_0_3px_#25433D] has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-restinga" style={{ background: cor, color: textoSobre(cor) }} title={rotulo}>
      <input type="radio" name={nome} className="sr-only" aria-label={rotulo} checked={valor === cor} onChange={() => aoMudar(cor)} />
      {valor === cor ? <Check aria-hidden className="size-5" strokeWidth={3} /> : null}
    </label>
  );
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className={`mb-3 ${TITULO}`}>{titulo}</legend>
      {igual ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-6 accent-restinga" checked={valor === null} onChange={(e) => (e.target.checked ? aoIgualar?.() : aoMudar(sugeridas[1] ?? "#D9480F"))} />
          Igual à cor principal
        </label>
      ) : null}
      {valor !== null ? (
        <>
          {sugeridas.length ? (
            <div>
              <p className="mb-2 text-sm font-semibold">Da sua logo</p>
              <div className="flex flex-wrap gap-2.5">{sugeridas.map((c, i) => amostra(c, `Cor ${i + 1} da logo`))}</div>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2.5">
            {Object.entries(CORES).filter(([c]) => !sugeridas.includes(c)).map(([c, rotulo]) => amostra(c, rotulo))}
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold text-restinga">
            <input type="color" value={valor} onChange={(e) => aoMudar(e.target.value.toUpperCase())} className="h-11 w-14 cursor-pointer rounded-lg border-2 border-restinga/25 bg-white p-1" />
            Outra cor
          </label>
        </>
      ) : null}
      {children}
    </fieldset>
  );
}

/** Troca o modelo. As cores de partida acompanham só enquanto a pessoa não escolheu as dela. */
function comModelo(v: Visual, modelo: ModeloVisual, plano: PlanoSaas | null): Visual {
  if (modelo === v.modelo) return v;
  if (v.cor !== CORES_INICIAIS[v.modelo].cor) return { ...v, modelo };
  const { cor, destaque } = CORES_INICIAIS[modelo];
  return { ...v, modelo, cor, destaque: plano === "gratis" || destaque === cor ? null : destaque };
}

/** Saldo que mostra a barra andando até o próximo prêmio. */
function saldoExemplo(premios: { pontos: number }[]) {
  const [a, b] = premios;
  return b ? Math.round((a.pontos + b.pontos) / 2) : a ? Math.round(a.pontos * 0.6) : 60;
}

/** Compara sem depender da ordem dos campos (o banco devolve em outra ordem). */
function iguais(a: unknown, b: unknown): boolean {
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return a === b;
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].every((k) => iguais(x[k], y[k]));
}

const emLista = (itens: string[]) => (itens.length > 1 ? `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}` : itens[0]);
