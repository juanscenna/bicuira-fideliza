"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Share } from "lucide-react";
import { base64ParaBytes } from "@/lib/push-navegador";

type Estado = "carregando" | "sem_suporte" | "iphone_fora_da_tela_inicial" | "bloqueado" | "desligado" | "ligado" | "erro";


function ehIphone() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

function abertoComoApp() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

/**
 * Faixa "Receber avisos", logo abaixo do cartão: notificações do restaurante direto no celular (web push).
 * Desligado: pergunta com o ganho + um botão. Ligado: uma linha discreta.
 * Android: funciona no navegador. iPhone: só com o cartão salvo na tela inicial (iOS 16.4+), com os 3 passos na própria faixa.
 */
export function AtivarAvisos({
  token,
  slug,
  chavePublica,
  classes,
  titulo = "Quer saber quando ganhar seu prêmio?",
}: {
  token: string;
  slug: string;
  chavePublica: string;
  /** pergunta com o ganho para o cliente (o que ele vai ficar sabendo) */
  titulo?: string;
  classes?: { caixa?: string; botao?: string; texto?: string };
}) {
  const [estado, setEstado] = useState<Estado>("carregando");
  const api = `/api/push/${token}?e=${encodeURIComponent(slug)}`;

  useEffect(() => {
    let ativo = true;
    (async () => {
      const suporta = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      let novo: Estado;
      if (!suporta) novo = ehIphone() && !abertoComoApp() ? "iphone_fora_da_tela_inicial" : "sem_suporte";
      else if (Notification.permission === "denied") novo = "bloqueado";
      else {
        const reg = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
        reg.update().catch(() => {}); // busca a versão mais nova do service worker
        const inscricao = await reg.pushManager.getSubscription();
        novo = inscricao && Notification.permission === "granted" ? "ligado" : "desligado";
        // garante que o servidor tem a inscrição atual deste aparelho
        if (inscricao && novo === "ligado") fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(inscricao) });
      }
      if (ativo) setEstado(novo);
    })().catch(() => ativo && setEstado("erro"));
    return () => {
      ativo = false;
    };
  }, [api]);

  async function ligar() {
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") return setEstado(permissao === "denied" ? "bloqueado" : "desligado");
      const reg = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
      await navigator.serviceWorker.ready;
      const inscricao =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ParaBytes(chavePublica) }));
      const r = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(inscricao) });
      setEstado(r.ok ? "ligado" : "erro");
    } catch {
      setEstado("erro");
    }
  }

  async function testar() {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    const inscricao = await reg?.pushManager.getSubscription();
    if (!inscricao) return setEstado("desligado");
    await fetch(`${api}&teste=1`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(inscricao) });
  }

  async function desligar() {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    const inscricao = await reg?.pushManager.getSubscription();
    if (inscricao) {
      await fetch(api, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: inscricao.endpoint }) });
      await inscricao.unsubscribe();
    }
    setEstado("desligado");
  }

  if (estado === "carregando" || estado === "sem_suporte") return null;

  const caixa = `flex flex-col gap-3 rounded-2xl p-4 ${classes?.caixa ?? "border-2 border-neutral-900 bg-white"}`;
  const botao = `flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 text-lg font-bold ${classes?.botao ?? "bg-black text-white"}`;
  const texto = `text-sm ${classes?.texto ?? "text-neutral-700"}`;
  const link = "min-h-11 text-sm font-semibold underline underline-offset-2";

  // Ligado: uma linha discreta, sem ocupar espaço perto do cartão
  if (estado === "ligado") {
    return (
      <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-2 ${classes?.caixa ?? "border-2 border-neutral-900 bg-white"}`}>
        <p className="flex flex-1 items-center gap-2 font-semibold">
          <BellRing aria-hidden className="size-5 shrink-0" /> Avisos ligados neste celular
        </p>
        <button type="button" onClick={testar} className={link}>
          Testar
        </button>
        <button type="button" onClick={desligar} className={link}>
          Desligar
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="titulo-avisos" className={caixa}>
      <h2 id="titulo-avisos" className="flex items-start gap-2 text-lg leading-snug font-bold">
        <Bell aria-hidden className="mt-0.5 size-5 shrink-0" /> {titulo}
      </h2>
      {estado === "desligado" || estado === "erro" ? (
        <>
          <p className={texto}>
            {estado === "erro" ? "Não deu certo agora. Tente de novo em instantes." : "A gente avisa direto na tela do celular. Dá para desligar quando quiser."}
          </p>
          <button type="button" onClick={ligar} className={botao}>
            Receber avisos
          </button>
        </>
      ) : estado === "bloqueado" ? (
        <p className={`flex items-start gap-2 ${texto}`}>
          <BellOff aria-hidden className="mt-0.5 size-4 shrink-0" /> As notificações deste site estão bloqueadas no navegador. Para receber, toque no cadeado ao lado do endereço do site e libere as notificações.
        </p>
      ) : (
        // iPhone no Safari: a Apple só manda notificação para o cartão aberto pela tela inicial
        <ol className={`flex list-decimal flex-col gap-1 pl-5 ${texto}`}>
          <li>
            Toque em Compartilhar <Share aria-hidden className="inline size-4 align-text-bottom" /> (o quadrado com a seta para cima).
          </li>
          <li>Escolha “Adicionar à Tela de Início”.</li>
          <li>Abra o cartão pelo ícone novo e toque em “Receber avisos”.</li>
        </ol>
      )}
    </section>
  );
}
