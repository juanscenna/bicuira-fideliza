"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import { Cadeado } from "@/components/editor/pecas";
import type { Resposta, Tema } from "./conteudo";

const simples = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const tudoDe = (tema: Tema, r: Resposta) => simples([tema.titulo, r.pergunta, ...(r.passos ?? []), ...(r.texto ?? [])].join(" "));
/** palavras que não ajudam a achar nada ("como", "de"…) */
const VAZIAS = new Set(["a", "o", "as", "os", "e", "um", "uma", "de", "do", "da", "dos", "das", "no", "na", "em", "eu", "que", "para", "pra", "com", "como", "meu", "minha", "faco", "posso", "quero"]);

/** Busca e perguntas por tema. `noPainel`: quem está logado ganha o atalho para a tela. */
export function ListaAjuda({ temas, noPainel }: { temas: Tema[]; noPainel: boolean }) {
  const [busca, setBusca] = useState("");
  const palavras = simples(busca).split(/[^a-z0-9]+/).filter((p) => p && !VAZIAS.has(p));
  const achados = temas
    .map((t) => ({ ...t, perguntas: t.perguntas.filter((r) => { const tudo = tudoDe(t, r); return palavras.every((p) => tudo.includes(p)); }) }))
    .filter((t) => t.perguntas.length);
  const total = achados.reduce((n, t) => n + t.perguntas.length, 0);

  // /ajuda#fim-do-teste chega com a resposta aberta
  useEffect(() => {
    const abrir = () => {
      const alvo = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (!(alvo instanceof HTMLDetailsElement)) return;
      alvo.open = true;
      alvo.scrollIntoView();
    };
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, []);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex max-w-xl flex-col gap-2">
        <label htmlFor="busca-ajuda" className="font-semibold text-restinga">Qual é a dúvida?</label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-restinga" />
          <input
            id="busca-ajuda"
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Ex.: trocar prêmio"
            autoComplete="off"
            enterKeyHint="search"
            className="min-h-14 w-full rounded-2xl border-2 border-restinga/30 bg-white pr-4 pl-12 text-lg placeholder:text-carvao/65 focus:border-restinga"
          />
        </div>
        <p role="status" className="min-h-6">
          {!palavras.length ? "" : total === 0 ? "Nada com essas palavras. Tente uma só, como “selo” ou “senha”." : total === 1 ? "1 resposta" : `${total} respostas`}
        </p>
      </div>

      {achados.map((t) => (
        <section key={t.id} aria-labelledby={`tema-${t.id}`} className="grid gap-3 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
          <h2 id={`tema-${t.id}`} className="font-display text-3xl leading-tight text-restinga">{t.titulo}</h2>
          <div className="border-t-2 border-restinga">
            {t.perguntas.map((r) => (
              <details key={r.id} id={r.id} className="group scroll-mt-4 border-b border-restinga/30">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
                  <h3 className="min-w-0 flex-1 text-lg leading-snug font-semibold text-restinga">{r.pergunta}</h3>
                  <Plus aria-hidden className="size-6 shrink-0 text-restinga transition-transform duration-200 ease-out group-open:rotate-45 motion-reduce:transition-none" />
                </summary>
                <div className="flex max-w-[62ch] flex-col items-start gap-3 pb-6 leading-relaxed">
                  {r.passos ? (
                    <ol className="flex list-decimal flex-col gap-2 pl-6 marker:font-semibold marker:text-restinga">
                      {r.passos.map((p) => <li key={p} className="pl-1">{p}</li>)}
                    </ol>
                  ) : null}
                  {r.texto?.map((p) => <p key={p}>{p}</p>)}
                  {r.plano ? <Cadeado plano={r.plano} /> : null}
                  {noPainel && r.tela ? (
                    <Link href={r.tela.href} className="inline-flex min-h-11 items-center gap-2 font-semibold text-restinga underline underline-offset-4">
                      {r.tela.nome} <ArrowRight aria-hidden className="size-5" />
                    </Link>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
