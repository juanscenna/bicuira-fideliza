// Notificações do cartão no navegador (web push), lado do cliente. Usado pelo cadastro e pelo "Ativar avisos".

export function base64ParaBytes(base64: string) {
  const b = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
}

/** O navegador aceita notificações? (iPhone só com o cartão salvo na tela inicial) */
export function suportaAvisos() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

const esperar = <T,>(ms: number, valor: T) => new Promise<T>((r) => setTimeout(() => r(valor), ms));

/**
 * Pede a permissão de notificações e inscreve o aparelho. Precisa ser chamada direto no toque do botão
 * (o navegador só mostra o pedido logo depois de um toque). Devolve a inscrição pronta para o servidor
 * ou null (sem suporte, recusou, ignorou o pedido ou demorou demais). Nunca lança erro.
 */
export async function pedirAvisos(chavePublica: string, limiteMs = 15000): Promise<PushSubscriptionJSON | null> {
  if (!suportaAvisos() || Notification.permission === "denied") return null;
  try {
    // a chamada acontece ainda dentro do toque; só a resposta é esperada
    const pedido = Notification.permission === "granted" ? Promise.resolve("granted" as NotificationPermission) : Notification.requestPermission();
    const inscrever = (async () => {
      if ((await pedido) !== "granted") return null;
      const reg = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
      await navigator.serviceWorker.ready;
      const inscricao =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ParaBytes(chavePublica) }));
      return inscricao.toJSON();
    })().catch(() => null);
    // pedido discreto (Chrome às vezes só mostra um sino na barra) ou cliente que não responde: segue sem avisos
    return await Promise.race([inscrever, esperar(limiteMs, null)]);
  } catch {
    return null;
  }
}
