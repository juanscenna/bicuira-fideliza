import {
  DEFINICAO,
  FUNCIONALIDADES,
  linkWhatsApp,
  PERGUNTAS,
  PERGUNTAS_FUNCIONALIDADES,
  PERGUNTAS_COMO_FUNCIONA,
  SEGMENTOS,
} from "@/components/vendas/conteudo";
import { SITE_URL } from "@/lib/env";

// Resumo do Fideliza em texto para assistentes de IA (ChatGPT, Claude, Perplexity). Sai do mesmo conteúdo das páginas.
export const dynamic = "force-static";

export function GET() {
  const texto = `# Bicuíra Fideliza

> ${DEFINICAO}

Feito pela Bicuíra Digital, de Garopaba, Santa Catarina.

## Funcionalidades
${FUNCIONALIDADES.map((f) => `- ${f.titulo}: ${f.texto}`).join("\n")}

## Para quem
${SEGMENTOS.map((s) => `- ${s.rotulo}: ${s.resumo}`).join("\n")}

## Perguntas frequentes
${[...PERGUNTAS, ...PERGUNTAS_FUNCIONALIDADES, ...PERGUNTAS_COMO_FUNCIONA.filter((p) => !PERGUNTAS.includes(p))].map((p) => `### ${p.pergunta}\n${p.resposta}`).join("\n\n")}

## Páginas
- [Início](${SITE_URL}): o que é, como funciona e perguntas frequentes.
- [Funcionalidades](${SITE_URL}/funcionalidades): cada recurso em detalhe.
- [Como funciona](${SITE_URL}/como-funciona): o passo a passo do cliente e do dono, e como testar por um mês.

## Contato
- WhatsApp: ${linkWhatsApp().split("?")[0]}
`;
  return new Response(texto, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
