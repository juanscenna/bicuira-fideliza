import { describe, expect, it } from "vitest";
import { linkWhatsApp, PERGUNTAS, SEGMENTOS } from "@/components/vendas/conteudo";
import { validarSlug } from "@/lib/dominio/estabelecimento";

describe("páginas de vendas", () => {
  it("nenhum estabelecimento pode ocupar o endereço das páginas", () => {
    expect(validarSlug("cartao-fidelidade")).toMatch(/reservado/);
  });
  it("títulos e descrições são únicos e cabem no resultado do Google", () => {
    expect(new Set(SEGMENTOS.map((s) => s.seo.titulo)).size).toBe(SEGMENTOS.length);
    for (const s of SEGMENTOS) {
      expect(s.seo.titulo.length, s.id).toBeLessThanOrEqual(62);
      expect(s.seo.descricao.length, s.id).toBeLessThanOrEqual(160);
    }
  });
  it("não cita preço do serviço nem recurso que não existe", () => {
    const tudo = JSON.stringify([SEGMENTOS, PERGUNTAS]);
    expect(tudo).not.toMatch(/cashback|39,90|299,90|1,5%/i);
  });
  it("a mensagem do WhatsApp diz o tipo de negócio", () => {
    expect(decodeURIComponent(linkWhatsApp(SEGMENTOS.find((s) => s.id === "barbearia")))).toContain("na minha barbearia");
  });
});
