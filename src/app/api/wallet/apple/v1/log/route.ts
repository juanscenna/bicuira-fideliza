// Web service da Apple: o iPhone envia aqui mensagens de erro sobre os passes (ficam no log do servidor).
export async function POST(req: Request) {
  const corpo = (await req.json().catch(() => ({}))) as { logs?: unknown } | null;
  const linhas = Array.isArray(corpo?.logs) ? corpo.logs : [];
  // sem quebras de linha: o texto vem de fora e não pode imitar outras linhas do log
  for (const linha of linhas.slice(0, 20)) console.warn("[wallet:apple:log]", String(linha).slice(0, 500).replace(/[\r\n]+/g, " "));
  return new Response(null, { status: 200 });
}
