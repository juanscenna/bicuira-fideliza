import {
  DEFINICAO,
  enderecoDo,
  FUNCIONALIDADES,
  linkWhatsApp,
  PERGUNTAS,
  PERGUNTAS_FUNCIONALIDADES,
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

## Perguntas frequentes
${[...PERGUNTAS, ...PERGUNTAS_FUNCIONALIDADES].map((p) => `### ${p.pergunta}\n${p.resposta}`).join("\n\n")}

## Páginas
- [Início](${SITE_URL}): o que é, como funciona e perguntas frequentes.
- [Funcionalidades](${SITE_URL}/funcionalidades): cada recurso em detalhe.
${SEGMENTOS.map((s) => `- [${s.h1}](${SITE_URL}${enderecoDo(s)}): ${s.resumo}`).join("\n")}

## Contato
- WhatsApp: ${linkWhatsApp().split("?")[0]}
`;
  return new Response(texto, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
