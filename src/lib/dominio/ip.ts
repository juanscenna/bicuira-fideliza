/**
 * IP do visitante para limites e auditoria.
 * Prefere o cabeçalho que a plataforma define (o visitante não consegue forjar); o `x-forwarded-for`
 * só entra como último recurso e usando a ÚLTIMA entrada (a primeira é escrita pelo próprio visitante).
 * IPv6 é agrupado pelos 64 bits iniciais: uma pessoa recebe um bloco inteiro, não um endereço só.
 */
export function ipDaRequisicao(h: { get(nome: string): string | null }): string | null {
  const bruto =
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    null;
  return bruto ? agruparIpv6(bruto.slice(0, 64)) : null;
}

export function agruparIpv6(ip: string): string {
  if (!ip.includes(":")) return ip;
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (v4) return v4[1];
  const [esquerda, direita = ""] = ip.split("::");
  const ini = esquerda ? esquerda.split(":") : [];
  const fim = direita ? direita.split(":") : [];
  const todos = ip.includes("::") ? [...ini, ...Array(Math.max(0, 8 - ini.length - fim.length)).fill("0"), ...fim] : ini;
  return todos
    .slice(0, 4)
    .map((g) => (g || "0").toLowerCase().replace(/^0+(?=.)/, ""))
    .join(":") + "::/64";
}
