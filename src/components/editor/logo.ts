// Preparo da logo no navegador: reduz, converte em PNG (fotos do celular vêm com vários MB) e sugere cores.

const LADO_MAX = 800;

export async function prepararLogo(arquivo: File): Promise<{ png: Blob; cores: string[] }> {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO_MAX / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(imagem.width * escala));
  tela.height = Math.max(1, Math.round(imagem.height * escala));
  const ctx = tela.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close();
  const cores = coresPrincipais(ctx.getImageData(0, 0, tela.width, tela.height).data);
  const png = await new Promise<Blob | null>((r) => tela.toBlob(r, "image/png"));
  if (!png) throw new Error("conversão falhou");
  return { png, cores };
}

/** Até 4 cores marcantes da imagem, sem branco, preto e cinza. */
export function coresPrincipais(px: Uint8ClampedArray): string[] {
  const grupos = new Map<number, { n: number; r: number; g: number; b: number }>();
  const passo = 4 * Math.max(1, Math.floor(px.length / 4 / 20000));
  for (let i = 0; i < px.length; i += passo) {
    const [r, g, b, a] = [px[i], px[i + 1], px[i + 2], px[i + 3]];
    const max = Math.max(r, g, b);
    if (a < 200 || max < 40 || max - Math.min(r, g, b) < max * 0.2) continue;
    const chave = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const x = grupos.get(chave) ?? { n: 0, r: 0, g: 0, b: 0 };
    grupos.set(chave, { n: x.n + 1, r: x.r + r, g: x.g + g, b: x.b + b });
  }
  const escolhidas: number[][] = [];
  const total = [...grupos.values()].reduce((s, x) => s + x.n, 0);
  for (const x of [...grupos.values()].sort((a, b) => b.n - a.n)) {
    const c = [x.r / x.n, x.g / x.n, x.b / x.n];
    // cores parecidas contam como uma só; respingos (menos de 3%) ficam de fora
    if (x.n < total * 0.03 || escolhidas.some((e) => Math.hypot(...e.map((v, i) => v - c[i])) < 70)) continue;
    escolhidas.push(c);
    if (escolhidas.length === 4) break;
  }
  return escolhidas.map((c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase());
}
