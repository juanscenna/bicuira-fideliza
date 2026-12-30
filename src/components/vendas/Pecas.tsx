import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Plus, X } from "lucide-react";
import { cadastroAberto } from "@/lib/email";
import { SITE_URL } from "@/lib/env";
import { ABAS_ABERTO } from "./aberto";
import { ABAS, DIGITAL, INSTAGRAM, linkWhatsApp, MES_GRATIS, PAPEL, type Pergunta } from "./conteudo";
import { MenuCelular } from "./MenuCelular";

// No computador (lg), cada seção cabe inteira numa tela de notebook (1280 x 680), descontado o topo fixo.
// Peças das páginas de vendas (/, /funcionalidades e /como-funciona).

export const LARGURA = "mx-auto w-full max-w-6xl px-5 sm:px-8";
export const TITULO = "font-titulo text-[1.9rem] leading-[1.1] text-balance sm:text-[2.4rem] lg:text-[2.1rem]";
const LINK = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

export function BotaoWhatsApp({
  tom = "escuro",
  mensagem,
  children,
}: {
  tom?: "escuro" | "lima";
  /** o que já vem escrito na conversa */
  mensagem?: string;
  children: ReactNode;
}) {
  return (
    <a href={linkWhatsApp(mensagem)} target="_blank" rel="noopener" className={classesDoBotao(tom)}>
      {children}
      <ArrowRight aria-hidden className="size-5 shrink-0" />
    </a>
  );
}

const classesDoBotao = (tom: "escuro" | "lima") =>
  `toque inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-center text-lg leading-tight font-semibold sm:px-7 lg:min-h-12 lg:px-6 lg:text-base transition-[scale,background-color] duration-150 sm:w-auto ${
    tom === "lima" ? "bg-lima text-carvao hover:bg-areia" : "bg-restinga text-areia hover:bg-carvao"
  }`;

/** Botão principal: cria a conta com o cadastro aberto; fechado, abre o WhatsApp com o texto e a mensagem de cada lugar. */
export function BotaoComecar(props: { tom?: "escuro" | "lima"; mensagem?: string; children: ReactNode }) {
  if (!cadastroAberto()) return <BotaoWhatsApp {...props} />;
  return (
    <Link href="/comecar" className={classesDoBotao(props.tom ?? "escuro")}>
      Criar conta grátis
      <ArrowRight aria-hidden className="size-5 shrink-0" />
    </Link>
  );
}

/** Embaixo do botão principal: diz para onde ele leva. */
export function AvisoComecar() {
  if (cadastroAberto()) return <p className="mt-3 text-sm lg:mt-2">30 dias do plano Profissional, sem cartão de crédito.</p>;
  return <p className="mt-3 text-sm lg:mt-2">A conversa abre no WhatsApp. Você vê os valores antes de começar.</p>;
}

export function Cabecalho({ atual }: { atual: string }) {
  const aberto = cadastroAberto();
  const abas = aberto ? ABAS_ABERTO : ABAS;
  const botao = "inline-flex min-h-11 items-center rounded-xl bg-restinga px-3.5 text-sm font-semibold whitespace-nowrap text-areia transition-colors hover:bg-carvao sm:px-4";
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only z-20 rounded-xl bg-restinga px-5 py-3 font-semibold text-areia focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-10 bg-areia">
        <div className={`${LARGURA} flex min-h-16 items-center gap-2 sm:gap-5`}>
          <Link href="/" className="mr-auto inline-flex min-h-11 min-w-0 items-center">
            <Image
              src="/bicuira/logo-digital.png"
              alt="Bicuíra Digital: página inicial do Fideliza"
              width={1914}
              height={462}
              sizes="200px"
              className="h-auto w-[9.25rem] max-[359px]:w-[7rem] sm:w-48"
              priority
            />
          </Link>
          <nav aria-label="Principal" className="hidden gap-6 text-sm font-semibold text-restinga lg:flex">
            {abas.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                aria-current={a.href === atual ? "page" : undefined}
                className={`${LINK} decoration-2 aria-[current]:underline`}
              >
                {a.nome}
              </Link>
            ))}
          </nav>
          <Link href="/entrar" className={`${LINK} px-1.5 text-sm font-semibold text-restinga max-lg:hidden`}>
            Entrar
          </Link>
          {aberto ? (
            <Link href="/comecar" className={botao}>Criar conta</Link>
          ) : (
            <a href={linkWhatsApp()} target="_blank" rel="noopener" className={botao}>
              <span className="sm:hidden">Testar grátis</span>
              <span className="hidden sm:inline">Ver no meu negócio</span>
            </a>
          )}
          <MenuCelular atual={atual} abas={abas} />
        </div>
      </header>
    </>
  );
}

export function Garantias() {
  return (
    <ul className="mt-6 space-y-2.5 font-semibold lg:mt-5 lg:space-y-1.5 lg:text-[0.9375rem]">
      {["Primeiro mês grátis", "Sem aplicativo para o cliente baixar", cadastroAberto() ? "Você mesmo monta o cartão" : "Vagas limitadas por região"].map((t) => (
        <li key={t} className="flex items-center gap-2.5">
          <Check aria-hidden className="size-5 shrink-0" strokeWidth={3} />
          {t}
        </li>
      ))}
    </ul>
  );
}

export function Comparacao() {
  return (
    <section className="bg-restinga text-areia">
      <div className={`${LARGURA} py-16 sm:py-24 lg:py-12`}>
        <h2 className={`${TITULO} max-w-3xl`}>O que muda quando o cartão sai do papel</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-[1fr_1.2fr] md:gap-8 lg:mt-7">
          <div className="rounded-3xl border-2 border-dashed border-areia/40 p-6 sm:p-8 lg:px-7 lg:py-5">
            <h3 className="text-xl font-semibold">Cartão de papel</h3>
            <ul className="mt-4 lg:mt-2.5">
              {PAPEL.map((t) => (
                <li key={t} className="flex gap-3 border-t border-areia/25 py-3.5 lg:py-2.5">
                  <X aria-hidden className="mt-0.5 size-5 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-lima p-6 text-carvao sm:p-8 lg:px-7 lg:py-5">
            <h3 className="font-titulo text-xl text-restinga">Bicuíra Fideliza</h3>
            <ul className="mt-4 lg:mt-2.5 font-semibold">
              {DIGITAL.map((t) => (
                <li key={t} className="flex gap-3 border-t border-restinga/30 py-3.5 lg:py-2.5">
                  <Check aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={3} />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-10 lg:mt-7">
          <BotaoComecar tom="lima" mensagem="Olá! Quero trocar o cartão de papel do meu negócio pelo digital.">
            Trocar o papel pelo digital
          </BotaoComecar>
        </div>
      </div>
    </section>
  );
}

/** Lista numerada: "como funciona" para o cliente e para o dono */
export function Passos({ itens }: { itens: { titulo: string; texto: string }[] }) {
  return (
    <ol className="mt-8 grid gap-6 sm:mt-10 sm:grid-cols-2 sm:gap-10 lg:grid-cols-4">
      {itens.map((p, i) => (
        <li key={p.titulo} className="grid grid-cols-[2.5rem_1fr] sm:block">
          <span className="font-titulo text-4xl leading-none text-sol">{i + 1}</span>
          <div className="sm:mt-2">
            <h3 className="font-titulo text-xl text-restinga">{p.titulo}</h3>
            <p className="mt-1 leading-relaxed">{p.texto}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Fecha as páginas de vendas. Com o cadastro aberto, a inicial mostra os planos no lugar. */
export function MesGratis() {
  if (cadastroAberto())
    return (
      <section className="bg-lima text-carvao">
        <div className={`${LARGURA} py-16 sm:py-24 lg:py-20`}>
          <h2 className={`${TITULO} max-w-3xl text-restinga`}>Monte o seu cartão hoje. Teste um mês sem pagar.</h2>
          <p className="mt-5 mb-7 max-w-xl text-lg leading-relaxed lg:mt-4 lg:mb-6 lg:text-base lg:leading-relaxed">
            Você cria a conta, monta o cartão no celular e já pode registrar a primeira visita.
          </p>
          <BotaoComecar>Criar conta grátis</BotaoComecar>
          <Link href="/#planos" className="mt-4 flex min-h-11 w-fit items-center font-semibold text-restinga underline underline-offset-4">Ver os planos e preços</Link>
        </div>
      </section>
    );
  return (
    <section className="bg-lima text-carvao">
      <div className={`${LARGURA} grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.2fr_1fr] lg:gap-16 lg:py-20`}>
      <div>
        <h2 className={`${TITULO} text-restinga`}>A gente monta. Você testa um mês sem pagar.</h2>
        <p className="mt-5 mb-7 max-w-xl text-lg leading-relaxed lg:mt-4 lg:mb-6 lg:text-base lg:leading-relaxed">
          Você manda a logo, as cores e os prêmios. A Bicuíra prepara o cartão, o QR Code para imprimir e o acesso ao
          painel, e mostra para a sua equipe como usar.
        </p>
        <BotaoComecar mensagem="Olá! Quero começar o primeiro mês grátis do Bicuíra Fideliza.">
          Começar meu mês grátis
        </BotaoComecar>
      </div>
      <dl className="self-center">
        {MES_GRATIS.map((m) => (
          <div key={m.quando} className="border-b border-restinga/25 py-5 last:border-0 lg:py-4">
            <dt className="font-titulo text-xl text-restinga">{m.quando}</dt>
            <dd className="mt-1 leading-relaxed">{m.texto}</dd>
          </div>
        ))}
      </dl>
      </div>
    </section>
  );
}

export function Perguntas({ titulo, perguntas }: { titulo: string; perguntas: Pergunta[] }) {
  return (
    <section
      id="perguntas"
      className={`${LARGURA} grid scroll-mt-16 gap-8 py-16 sm:py-24 lg:py-14 lg:grid-cols-[1fr_1.6fr] lg:gap-16`}
    >
      <h2 className={`${TITULO} text-restinga`}>{titulo}</h2>
      <div className="border-t-2 border-restinga">
        {perguntas.map((p) => (
          <details key={p.pergunta} className="group border-b border-restinga/30">
            <summary className="flex min-h-16 cursor-pointer lg:min-h-12 list-none items-center gap-4 py-3 lg:py-2 [&::-webkit-details-marker]:hidden">
              <h3 className="flex-1 text-lg font-semibold text-restinga lg:text-base">{p.pergunta}</h3>
              <Plus
                aria-hidden
                className="size-6 shrink-0 text-restinga transition-transform duration-200 group-open:rotate-45"
              />
            </summary>
            <p className="max-w-2xl pb-5 leading-relaxed lg:pb-4 lg:text-[0.9375rem]">{p.resposta}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Rodape() {
  return (
    <footer className="bg-carvao pt-12 pb-10 text-areia">
      <div className={LARGURA}>
        <div className="grid gap-8 sm:grid-cols-[1.2fr_1.4fr_1fr]">
          <div>
            <Image src="/bicuira/simbolo-areia.png" alt="" width={411} height={215} className="h-9 w-auto" />
            <p className="mt-3 font-display text-xl">Bicuíra Fideliza</p>
            <p className="mt-1 text-sm leading-relaxed">
              Um produto da Bicuíra Digital.
              <br />
              Garopaba, Praia do Rosa e região, SC.
            </p>
          </div>
          <nav aria-label="Rodapé">
            <p className="font-semibold">Conheça</p>
            <ul className="mt-1 grid grid-cols-2 gap-x-4 text-sm">
              {[
                ...(cadastroAberto() ? ABAS_ABERTO : ABAS),
                { nome: "Perguntas", href: "/#perguntas" },
              ].map(({ nome, href }) => (
                <li key={href}>
                  <Link href={href} className={LINK}>
                    {nome}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="font-semibold">Fideliza</p>
            <ul className="mt-1 text-sm">
              <li>
                <a href={linkWhatsApp()} target="_blank" rel="noopener" className={LINK}>
                  WhatsApp
                </a>
              </li>
              <li>
                <a href={INSTAGRAM.url} target="_blank" rel="noopener" className={LINK}>
                  Instagram {INSTAGRAM.nome}
                </a>
              </li>
              <li>
                <Link href="/entrar" className={LINK}>
                  Já sou cliente
                </Link>
              </li>
              {cadastroAberto() ? (
                <li>
                  <Link href="/termos" className={LINK}>
                    Termos de uso
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** Dados estruturados (schema.org) para o Google entender a página. Só fatos: sem nota ou avaliação. */
export function DadosEstruturados({ itens }: { itens: object[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": itens }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export const ORGANIZACAO = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organizacao`,
  name: "Bicuíra Digital",
  url: SITE_URL,
  logo: `${SITE_URL}/bicuira/icon-512.png`,
  sameAs: [INSTAGRAM.url],
};

/** caminho da página para o Google: Início > nome */
export const trilha = (nome: string, caminho: string) => ({
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Início", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: nome, item: `${SITE_URL}${caminho}` },
  ],
});

export const perguntasEstruturadas = (perguntas: Pergunta[]) => ({
  "@type": "FAQPage",
  mainEntity: perguntas.map((p) => ({
    "@type": "Question",
    name: p.pergunta,
    acceptedAnswer: { "@type": "Answer", text: p.resposta },
  })),
});
