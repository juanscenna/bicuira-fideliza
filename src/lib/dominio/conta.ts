// Regras da conta do dono, usadas na tela e no servidor.
export const SENHA_MINIMA = 8;
export const VERSAO_TERMOS = 1;

/** E-mail em minúsculas, ou `null` se o formato não serve. */
export function lerEmail(v: unknown): string | null {
  const e = String(v ?? "").trim().toLowerCase();
  return e.length <= 254 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(e) ? e : null;
}

/** Só os números do código: quem cola "123 456" também entra. */
export function lerCodigo(v: unknown): string | null {
  const c = String(v ?? "").replace(/\D/g, "");
  return c.length >= 6 && c.length <= 10 ? c : null;
}

/** Nome da casa em uma linha, sem caracteres invisíveis. */
export const lerNomeCasa = (v: unknown) => String(v ?? "").normalize("NFC").replace(/[\p{C}\s]+/gu, " ").trim();
