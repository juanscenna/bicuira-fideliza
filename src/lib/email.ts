import "server-only";

/** E-mails do sistema saem pela Resend. Sem as duas variáveis, o que depende de e-mail fica desligado. */
export const emailAtivo = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_REMETENTE);

/** Autocadastro aberto: só com e-mail funcionando e com a chave ligada de propósito. */
export const cadastroAberto = () => process.env.CADASTRO_ABERTO === "true" && emailAtivo();

const escapar = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Texto simples, com um código em destaque opcional. Devolve false se não saiu (o motivo fica no log). */
export async function enviarEmail(e: { para: string; assunto: string; codigo?: string; linhas: string[] }): Promise<boolean> {
  if (!emailAtivo()) return false;
  const texto = [...(e.codigo ? [e.codigo] : []), ...e.linhas, "Bicuíra Fideliza"].join("\n\n");
  const paragrafo = (t: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.5">${escapar(t)}</p>`;
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;padding:24px;background:#F2EBDD;color:#292A29;font-family:Arial,sans-serif"><div style="max-width:440px;margin:0 auto;padding:28px;background:#ffffff;border-radius:16px">${
    e.codigo ? `<p style="margin:0 0 16px;font-size:34px;font-weight:bold;letter-spacing:6px;color:#25433D">${escapar(e.codigo)}</p>` : ""
  }${e.linhas.map(paragrafo).join("")}<p style="margin:0;font-size:14px;font-weight:bold;color:#25433D">Bicuíra Fideliza</p></div></body></html>`;
  try {
    const r = await fetch(process.env.EMAIL_API_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_REMETENTE, to: [e.para], subject: e.assunto, text: texto, html, ...(process.env.EMAIL_RESPOSTA ? { reply_to: process.env.EMAIL_RESPOSTA } : {}) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) console.error("[email]", r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (erro) {
    console.error("[email]", erro instanceof Error ? erro.message : erro);
    return false;
  }
}
