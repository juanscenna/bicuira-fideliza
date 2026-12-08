import { describe, expect, it } from "vitest";
import { agruparIpv6, ipDaRequisicao } from "@/lib/dominio/ip";

const h = (o: Record<string, string>) => ({ get: (n: string) => o[n] ?? null });

describe("ipDaRequisicao", () => {
  it("prefere o cabeçalho da plataforma", () => {
    expect(ipDaRequisicao(h({ "x-vercel-forwarded-for": "1.2.3.4", "x-forwarded-for": "9.9.9.9, 1.2.3.4" }))).toBe("1.2.3.4");
  });
  it("sem cabeçalho da plataforma, usa a última entrada do x-forwarded-for (a primeira é forjável)", () => {
    expect(ipDaRequisicao(h({ "x-forwarded-for": "6.6.6.6, 1.2.3.4" }))).toBe("1.2.3.4");
  });
  it("sem nada, null", () => expect(ipDaRequisicao(h({}))).toBeNull());
});

describe("agruparIpv6", () => {
  it("endereços do mesmo /64 viram a mesma chave", () => {
    expect(agruparIpv6("2001:db8:1:2:aaaa::1")).toBe(agruparIpv6("2001:db8:1:2:bbbb:cccc:dddd:eeee"));
  });
  it("/64 diferentes ficam separados", () => {
    expect(agruparIpv6("2001:db8:1:2::1")).not.toBe(agruparIpv6("2001:db8:1:3::1"));
  });
  it("IPv4 e IPv4 mapeado ficam como estão", () => {
    expect(agruparIpv6("1.2.3.4")).toBe("1.2.3.4");
    expect(agruparIpv6("::ffff:1.2.3.4")).toBe("1.2.3.4");
  });
});
