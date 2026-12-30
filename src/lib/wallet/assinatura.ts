/** Código curto de um texto: muda o endereço da imagem quando o conteúdo muda. */
export function assinatura(texto: string) {
  let h = 0;
  for (const c of texto) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h.toString(36);
}
