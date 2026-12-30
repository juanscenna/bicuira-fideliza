import { exigirDono } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { csvDosClientes } from "@/lib/clientes-csv";

/** O dono baixa a lista dos próprios clientes (em todos os planos). */
export async function GET() {
  const { estabelecimento, userId } = await exigirDono();
  await registrarAuditoria({ acao: "clientes.exportar", userId, estabelecimentoId: estabelecimento.id });
  return csvDosClientes(estabelecimento);
}
