"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, ImagePlus, Loader2, Lock, MessageCircle, Trash2 } from "lucide-react";
import { enviarLogo, publicarVisual, salvarRascunho } from "@/app/painel/cartao/acoes";
import { Botao, classesBotao } from "@/components/ui/Botao";
import { linkWhatsApp } from "@/components/vendas/conteudo";
import { CartaoEditavel, CartaoPontosEditavel } from "@/temas/editavel/Cartao";
import { DESENHO_SELO } from "@/temas/editavel/icones";
import {
  bloqueios, CORES_INICIAIS, estiloDo, ICONES_SELO, MODELOS, NOME_PLANO, NOMES_MODELO,
  type ModeloVisual, type PlanoSaas, type Visual,
} from "@/temas/editavel/visual";
import { prepararLogo } from "./logo";

type Casa = {
  nome: string;
  porEstadia: boolean;
  modelo: "selos" | "pontos";
  meta: number;
  recompensa: string;
  premios: { id: string; nome: string; pontos: number }[];
};

const PASSOS = ["Modelo", "Logo e cores", "Conferir"];
const CORES = ["#1F6F5C", "#0F6E8C", "#1D3F72", "#6B3FA0", "#B3261E", "#D9480F", "#F2B632", "#7A3E22", "#C2185B", "#2B2B2B"];

/** Editor do cartão (docs/EDITOR-CARTAO.md): um passo por tela, com o cartão sempre à vista. */
export function Editor({ inicial, publicado, plano, baseLogos, enderecoPagina, casa, qrSvg }: {
  inicial: Visual;
  publicado: Visual | null;
  plano: PlanoSaas | null;
  baseLogos: string;
  enderecoPagina: string;
  casa: Casa;
  qrSvg: string;
}) {
  const [visual, setVisual] = useState(inicial);
  const [noAr, setNoAr] = useState(publicado);
  const [passo, setPasso] = useState(0);
  const [situacao, setSituacao] = useState<"" | "salvando" | "salvo" | "erro">("");
  const [coresLogo, setCoresLogo] = useState<string[]>([]);
  const [publicando, setPublicando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => () => clearTimeout(espera.current), []);

  /** Muda o cartão na hora e guarda o rascunho logo depois da última mudança. */
  function mudar(parte: Partial<Visual>) {
    const novo = { ...visual, ...parte };
    setVisual(novo);
    setAviso(null);
    setSituacao("salvando");
    clearTimeout(espera.current);
    espera.current = setTimeout(async () => {
      const r = await salvarRascunho(novo).catch(() => ({ ok: false }));
      setSituacao(r.ok ? "salvo" : "erro");
    }, 700);
  }

  function irPara(n: number) {
    setPasso(n);
    topo.current?.scrollIntoView({ block: "start" });
  }

  async function publicar() {
    clearTimeout(espera.current);
    setPublicando(true);
    const r = await publicarVisual(visual).catch(() => ({ ok: false as const, erro: "Sem conexão. Tente de novo." }));
    setPublicando(false);
    if (r.ok) {
      setNoAr(visual);
      setSituacao("");
    }
    setAviso(r.ok ? { ok: true, texto: "Publicado! Seus clientes já veem o cartão novo." } : { ok: false, texto: r.erro });
  }

  const mudou = JSON.stringify(ordenar(visual)) !== JSON.stringify(ordenar(noAr));
  const presos = bloqueios(visual, plano);
  const cartao = (v: Visual, compacto: boolean) => {
    const comum = {
      compacto,
      qrSvg,
      estab: { nome: casa.nome, porEstadia: casa.porEstadia, logoUrl: v.logo ? baseLogos + v.logo : null, visual: v },
      cliente: { nome: "Cliente exemplo", codigo: "ABC123" },
    };
    return casa.modelo === "pontos" ? (
      <CartaoPontosEditavel {...comum} visual={v} saldo={saldoExemplo(casa.premios)} premios={casa.premios} />
    ) : (
      <CartaoEditavel {...comum} carimbos={Math.ceil(casa.meta * 0.6)} meta={casa.meta} recompensa={casa.recompensa} carimboNovo={null} />
    );
  };

  return (
    <div ref={topo} className="flex scroll-mt-4 flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-3xl leading-none text-restinga md:text-4xl">Seu cartão</h1>
        <p role="status" className="text-sm text-carvao/80">
          {situacao === "salvando" ? "Salvando…" : situacao === "salvo" ? "Rascunho salvo" : situacao === "erro" ? "Não salvou. Confira a internet." : mudou ? (noAr ? "Mudanças não publicadas" : "Ainda não publicado") : "Publicado"}
        </p>
      </div>

      <ol className="grid grid-cols-3 gap-2" aria-label="Passos">
        {PASSOS.map((nome, i) => (
          <li key={nome}>
            <button
              type="button"
              onClick={() => irPara(i)}
              aria-current={i === passo ? "step" : undefined}
              className={`min-h-11 w-full cursor-pointer border-t-4 pt-1.5 text-left text-sm font-semibold ${i <= passo ? "border-restinga text-restinga" : "border-restinga/20 text-carvao/80"}`}
            >
              {i + 1}. {nome}
            </button>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_340px] md:gap-8">
        {/* celular: a prévia fica presa no topo enquanto a pessoa escolhe; no último passo o cartão aparece inteiro */}
        <section
          aria-label="Prévia do cartão"
          className={`-mx-4 bg-areia px-4 pb-3 md:sticky md:top-6 md:order-2 md:mx-0 md:p-0 ${passo < 2 ? "sticky top-0 z-10 pt-2" : ""}`}
        >
          {passo < 2 ? (
            <>
              <div className="mx-auto w-[380px] [zoom:0.68] md:hidden">{cartao(visual, true)}</div>
              <div className="hidden md:block">{cartao(visual, false)}</div>
            </>
          ) : (
            cartao(visual, false)
          )}
        </section>

        <div className="flex min-w-0 flex-col gap-6 max-md:[&_input]:scroll-mt-80">
          {passo === 0 ? <PassoModelo visual={visual} plano={plano} casa={casa.nome} mudar={mudar} cartao={cartao} /> : null}
          {passo === 1 ? <PassoCores visual={visual} plano={plano} baseLogos={baseLogos} coresLogo={coresLogo} setCoresLogo={setCoresLogo} mudar={mudar} /> : null}
          {passo === 2 ? (
            <section className="flex flex-col gap-4">
              <h2 className="font-display text-2xl text-restinga">Tudo certo?</h2>
              <p>
                {noAr
                  ? "Ao publicar, quem já tem o cartão vê o visual novo na próxima vez que abrir. Selos, pontos e prêmios continuam iguais."
                  : "Ao publicar, este passa a ser o cartão e a página de cadastro que seus clientes veem."}
              </p>
              {presos.length ? (
                <div className="flex flex-col gap-3 rounded-2xl border-2 border-restinga bg-white p-4">
                  <p className="flex gap-2 font-semibold">
                    <Lock aria-hidden className="mt-0.5 size-5 shrink-0" />
                    <span>Você está usando {presos.map((b) => b.oque).join(" e ")}, do plano {NOME_PLANO[presos[0].plano]}.</span>
                  </p>
                  <a href={linkWhatsApp(`Olá! Quero mudar o plano da ${casa.nome} para usar mais opções no cartão.`)} target="_blank" rel="noreferrer" className={classesBotao("principal")}>
                    Mudar de plano
                  </a>
                  <Botao type="button" variante="secundario" onClick={() => mudar({ modelo: "limpo", destaque: null })}>
                    Usar o que o meu plano inclui
                  </Botao>
                </div>
              ) : (
                <Botao type="button" grande onClick={publicar} disabled={publicando || !mudou}>
                  {publicando ? <Loader2 aria-hidden className="size-5 animate-spin" /> : null}
                  {publicando ? "Publicando…" : mudou ? "Publicar" : "Já está publicado"}
                </Botao>
              )}
              {aviso ? (
                <p role="status" className={`rounded-xl px-4 py-3 font-medium ${aviso.ok ? "bg-lima" : "border-2 border-sol bg-white"}`}>{aviso.texto}</p>
              ) : null}
              {noAr ? (
                <a href={enderecoPagina} target="_blank" rel="noreferrer" className="font-semibold text-restinga underline underline-offset-4">
                  Ver a página dos clientes
                </a>
              ) : null}
            </section>
          ) : null}

          <div className="flex gap-3">
            {passo > 0 ? (
              <Botao type="button" variante="secundario" onClick={() => irPara(passo - 1)}>
                <ArrowLeft aria-hidden className="size-5" /> Voltar
              </Botao>
            ) : null}
            {passo < 2 ? (
              <Botao type="button" className="flex-1" onClick={() => irPara(passo + 1)}>
                Continuar
              </Botao>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

type Mudar = (parte: Partial<Visual>) => void;

function PassoModelo({ visual, plano, casa, mudar, cartao }: { visual: Visual; plano: PlanoSaas | null; casa: string; mudar: Mudar; cartao: (v: Visual, compacto: boolean) => ReactNode }) {
  const criacaoPresa = plano === "gratis" || plano === "essencial";
  return (
    <>
      <fieldset>
        <legend className="mb-3 font-display text-2xl text-restinga">Escolha um modelo</legend>
        <div className="grid grid-cols-2 gap-3">
          {MODELOS.map((m) => {
            const opcao = comModelo(visual, m, plano);
            const preso = bloqueios({ ...opcao, destaque: null }, plano)[0];
            return (
              <label key={m} className="relative flex cursor-pointer flex-col gap-2 rounded-2xl border-2 border-restinga/20 bg-white p-2 has-checked:border-restinga has-focus-visible:outline-3 has-focus-visible:outline-restinga">
                <input type="radio" name="modelo" className="sr-only" checked={visual.modelo === m} onChange={() => mudar(opcao)} />
                <span aria-hidden inert className="block h-[10.5rem] overflow-hidden rounded-xl bg-areia/60 p-1.5">
                  <span className="mx-auto block w-[380px] [zoom:0.37] max-[380px]:[zoom:0.32]">{cartao(opcao, true)}</span>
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
      <section className="flex flex-col items-start gap-2 border-t-2 border-restinga/15 pt-5">
        <h2 className="font-semibold text-restinga">Prefere que a Bicuíra crie?</h2>
        <p className="text-carvao/90">A gente faz o cartão com a cara da sua casa: foto, letra e um selo desenhado só para você.</p>
        {criacaoPresa ? <Cadeado plano="profissional" /> : null}
        <a
          href={linkWhatsApp(criacaoPresa ? `Olá! Quero saber do plano Profissional para a ${casa}, com o cartão criado por vocês.` : `Olá! Quero que vocês criem o cartão da ${casa}.`)}
          target="_blank"
          rel="noreferrer"
          className={classesBotao("secundario")}
        >
          <MessageCircle aria-hidden className="size-5" /> {criacaoPresa ? "Saber mais" : "Quero que a Bicuíra crie"}
        </a>
      </section>
    </>
  );
}

function PassoCores({ visual, plano, baseLogos, coresLogo, setCoresLogo, mudar }: { visual: Visual; plano: PlanoSaas | null; baseLogos: string; coresLogo: string[]; setCoresLogo: (c: string[]) => void; mudar: Mudar }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro("");
    setEnviando(true);
    try {
      const { png, cores } = await prepararLogo(arquivo);
      const form = new FormData();
      form.set("logo", png, "logo.png");
      const r = await enviarLogo(form);
      if (!r.ok) return setErro(r.erro);
      setCoresLogo(cores);
      mudar({ logo: r.caminho });
    } catch {
      setErro("Não consegui ler essa imagem. Tente uma foto ou um PNG.");
    } finally {
      setEnviando(false);
    }
  }

  const ajustada = estiloDo(visual).acento !== visual.cor;
  const travaDestaque = plano === "gratis";
  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl text-restinga">Logo</h2>
        <div className="flex flex-wrap items-center gap-3">
          {visual.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={baseLogos + visual.logo} alt="Sua logo" className="h-20 max-w-40 rounded-xl bg-white object-contain p-2" />
          ) : null}
          <label className={`${classesBotao("secundario")} has-focus-visible:outline-3 has-focus-visible:outline-restinga`}>
            {enviando ? <Loader2 aria-hidden className="size-5 animate-spin" /> : <ImagePlus aria-hidden className="size-5" />}
            {enviando ? "Enviando…" : visual.logo ? "Trocar" : "Enviar logo"}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={enviando} onChange={(e) => { void escolher(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {visual.logo ? (
            <button type="button" onClick={() => { setCoresLogo([]); mudar({ logo: null }); }} className="flex min-h-11 cursor-pointer items-center gap-1.5 px-2 font-semibold text-restinga">
              <Trash2 aria-hidden className="size-5" /> Tirar
            </button>
          ) : null}
        </div>
        {erro ? <p role="alert" className="font-medium">{erro}</p> : <p className="text-sm text-carvao/80">Pode ser foto da galeria. Fica melhor com fundo branco ou transparente.</p>}
      </section>

      <Cores titulo="Cor principal" nome="cor" valor={visual.cor} sugeridas={coresLogo} aoMudar={(cor) => mudar({ cor })}>
        {ajustada ? <p className="text-sm text-carvao/80">Nos textos, ajustamos um pouco o tom para todo mundo conseguir ler.</p> : null}
      </Cores>

      <Cores titulo="Cor dos selos" nome="destaque" valor={visual.destaque} sugeridas={coresLogo} igual aoMudar={(destaque) => mudar({ destaque })} aoIgualar={() => mudar({ destaque: null })}>
        {travaDestaque ? <Cadeado plano="essencial" /> : null}
      </Cores>

      <fieldset>
        <legend className="mb-3 font-display text-2xl text-restinga">Desenho do selo</legend>
        <div className="grid grid-cols-6 gap-2">
          {ICONES_SELO.map((i) => {
            const { nome, Icone } = DESENHO_SELO[i];
            return (
              <label key={i} title={nome} className="relative grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-transparent bg-white text-restinga has-checked:border-restinga has-checked:bg-lima has-focus-visible:outline-3 has-focus-visible:outline-restinga">
                <input type="radio" name="icone" className="sr-only" aria-label={nome} checked={visual.icone === i} onChange={() => mudar({ icone: i })} />
                <Icone aria-hidden className="size-6" />
              </label>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}

function Cores({ titulo, nome, valor, sugeridas, igual, aoMudar, aoIgualar, children }: {
  titulo: string; nome: string; valor: string | null; sugeridas: string[]; igual?: boolean; aoMudar: (cor: string) => void; aoIgualar?: () => void; children?: ReactNode;
}) {
  const amostra = (cor: string) => (
    <label key={cor} className="relative grid size-11 cursor-pointer place-items-center rounded-full border-2 border-carvao/20 text-white has-checked:border-4 has-checked:border-white has-checked:shadow-[0_0_0_3px_#25433D] has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-restinga" style={{ background: cor }}>
      <input type="radio" name={nome} className="sr-only" aria-label={`Cor ${cor}`} checked={valor === cor} onChange={() => aoMudar(cor)} />
    </label>
  );
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 font-display text-2xl text-restinga">{titulo}</legend>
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
              <div className="flex flex-wrap gap-2.5">{sugeridas.map(amostra)}</div>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2.5">
            {CORES.filter((c) => !sugeridas.includes(c)).map(amostra)}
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

/** Opção de um plano maior: dá para ver no cartão, só não publica. */
function Cadeado({ plano }: { plano: PlanoSaas }) {
  return (
    <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-restinga">
      <Lock aria-hidden className="size-4" /> Plano {NOME_PLANO[plano]}
    </span>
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

const ordenar = (v: Visual | null) => v && Object.entries(v).sort();
