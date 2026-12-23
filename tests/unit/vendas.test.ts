import { describe, expect, it } from "vitest";
import { FUNCIONALIDADES, linkWhatsApp, noMeuNegocio, PERGUNTAS, PERGUNTAS_FUNCIONALIDADES, PERGUNTAS_COMO_FUNCIONA, PERGUNTAS_INICIO, SEGMENTOS } from "@/components/vendas/conteudo";
import { validarSlug } from "@/lib/dominio/estabelecimento";

describe("páginas de vendas", () => {
  it("nenhum estabelecimento pode ocupar o endereço das páginas", () => {
    expect(validarSlug("cartao-fidelidade")).toMatch(/reservado/);
    expect(validarSlug("funcionalidades")).toMatch(/reservado/);
    expect(validarSlug("como-funciona")).toMatch(/reservado/);
  });
  it("o botão da prévia fala do negócio escolhido", () => {
    for (const s of SEGMENTOS) expect(noMeuNegocio(s)).toMatch(/^(no meu|na minha) \p{L}+$/u);
  });
  it("não cita preço do serviço nem recurso que não existe", () => {
    const tudo = JSON.stringify([SEGMENTOS, PERGUNTAS, FUNCIONALIDADES, PERGUNTAS_FUNCIONALIDADES, PERGUNTAS_COMO_FUNCIONA]);
    expect(tudo).not.toMatch(/cashback|39,90|299,90|1,5%/i);
  });
  it("toda pergunta geral aparece em alguma página", () => {
    const respostas = [...PERGUNTAS_INICIO, ...PERGUNTAS_COMO_FUNCIONA].map((p) => p.resposta);
    for (const p of PERGUNTAS) expect(respostas, p.pergunta).toContain(p.resposta);
  });
  it("o botão do WhatsApp abre com a mensagem pronta", () => {
    expect(linkWhatsApp()).toMatch(/^https:\/\/wa\.me\/55\d{10,11}\?text=/);
  });
  it("todo tipo de negócio tem exemplo de pontos e de selos, ainda por completar", () => {
    for (const s of SEGMENTOS) {
      const metas = s.pontos.premios.map((p) => p.pontos);
      expect(metas, s.id).toEqual([...metas].sort((a, b) => a - b));
      expect(s.pontos.saldo, s.id).toBeLessThan(metas[metas.length - 1]);
      expect(s.selos.feitos, s.id).toBeLessThan(s.selos.total);
    }
  });
});
