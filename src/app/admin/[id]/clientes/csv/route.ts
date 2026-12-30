import { exigirSuperAdmin } from "@/lib/auth";
import { carregarEstabelecimento } from "@/lib/admin/dados";
import { csvDosClientes } from "@/lib/clientes-csv";

export async function GET(_req: Request, { params }: RouteContext<"/admin/[id]/clientes/csv">) {
  await exigirSuperAdmin();
  const estab = await carregarEstabelecimento((await params).id);
  return estab ? csvDosClientes(estab) : new Response("Não encontrado", { status: 404 });
}
