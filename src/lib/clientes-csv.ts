import "server-only";
import { clientesDoEstabelecimento } from "@/lib/admin/clientes";
import { formatarTelefone } from "@/lib/dominio/telefone";
import { formatarDia } from "@/lib/dominio/datas";
import { celula } from "@/lib/dominio/csv";

const reais = (centavos: number) => (centavos / 100).toFixed(2).replace(".", ",");

/** Planilha (CSV com ponto e vírgula, abre direto no Excel em português). O RLS limita às casas do login. */
export async function csvDosClientes(estab: { id: string; slug: string; modelo: string }) {
  const clientes = await clientesDoEstabelecimento(estab.id);
  const pontos = estab.modelo === "pontos";

  const linhas = [
    ["Nome", "Telefone", "Código", "Plano", "Visitas", "Gasto total (R$)", "Ticket médio (R$)", pontos ? "Pontos atuais" : "Selos atuais", pontos ? "Prêmios trocados" : "Resgates", "Cadastro", "Última visita"],
    ...clientes
      .sort((a, b) => b.gastoCentavos - a.gastoCentavos)
      .map((c) => [
        c.nome,
        c.telefone ? formatarTelefone(c.telefone) : "",
        c.codigo,
        c.plano === "morador" ? "Morador" : "Turista",
        c.visitas,
        reais(c.gastoCentavos),
        c.visitas ? reais(Math.round(c.gastoCentavos / c.visitas)) : "",
        pontos ? c.saldo : c.carimbos,
        c.resgates,
        formatarDia(c.cadastroEm),
        c.ultimaVisitaEm ? formatarDia(c.ultimaVisitaEm) : "",
      ]),
  ];
  const csv = "﻿" + linhas.map((l) => l.map(celula).join(";")).join("\r\n");
  const nome = `clientes-${estab.slug}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nome}"`,
      "Cache-Control": "no-store",
    },
  });
}
