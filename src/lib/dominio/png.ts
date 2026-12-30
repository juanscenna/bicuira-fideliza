/** Largura e altura de um PNG (cabeçalho IHDR). `null` se o arquivo não for um PNG. */
export function tamanhoPng(b: Buffer) {
  if (b.length < 24 || b.toString("hex", 0, 8) !== "89504e470d0a1a0a" || b.readUInt32BE(12) !== 0x49484452) return null;
  return { largura: b.readUInt32BE(16), altura: b.readUInt32BE(20) };
}
