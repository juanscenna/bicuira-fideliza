import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { exigirSuperAdmin } from "@/lib/auth";
import { classesBotao } from "@/components/ui/Botao";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { formatarReais } from "@/lib/dominio/dinheiro";
import { NOME_PLANO, planoAtual } from "@/temas/editavel/visual";
import { termosDo, traduzir } from "@/temas/vocabulario";
import { TIPOS_NEGOCIO, type TipoNegocio } from "@/lib/dominio/negocio";

export default async function AdminInicio() {
  await exigirSuperAdmin();
  const supabase = await supabaseServidor();
  const { data: estabelecimentos, error: erroLista } = await supabase
    .from("estabelecimentos")
    .select("id, nome, slug, ativo, modelo, tipo_negocio, plano, teste_ate")
    .order("nome");
  if (erroLista) console.error("[admin] lista de estabelecimentos:", erroLista.message);
  // resumo de cada um (desde o início): visitas e gasto registrado
  const resumos = new Map(
    await Promise.all(
      (estabelecimentos ?? []).map(async (e) => {
        const pontos = e.modelo === "pontos";
        const [{ data }, { data: porMes }, { count: totalClientes }] = await Promise.all([
          supabase.rpc("metricas", { p_desde: null, p_plano: null, p_estab: e.id }),
          // cobrança: selos dados (modelo selos) ou consumo registrado (modelo pontos)
          supabase.rpc(pontos ? "consumo_por_mes" : "selos_por_mes", { p_estab: e.id, p_meses: 2 }),
          // contagem separada (o "clientes(count)" embutido não combina com a leitura por coluna)
          supabase.from("clientes").select("id", { count: "exact", head: true }).eq("estabelecimento_id", e.id),
        ]);
        const m = data as { total_visitas: number; gasto_total_centavos: number } | null;
        const [mesAtual, mesPassado] = (porMes ?? []) as { selos?: number; gasto_centavos?: number | string }[];
        const valor = (x?: { selos?: number; gasto_centavos?: number | string }) => (pontos ? Number(x?.gasto_centavos ?? 0) : (x?.selos ?? 0));
        return [e.id, { ...(m ?? {}), totalClientes: totalClientes ?? 0, mes: valor(mesAtual), mesPassado: valor(mesPassado) }] as const;
      }),
    ),
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl text-restinga">Estabelecimentos</h1>
        <Link href="/admin/novo" className={classesBotao("principal")}>
          <Plus aria-hidden className="size-5" /> Novo estabelecimento
        </Link>
      </div>
      {erroLista ? (
        <p role="alert" className="rounded-2xl bg-white p-5 text-carvao">
          Não foi possível carregar a lista: <code className="break-all">{erroLista.message}</code>
        </p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {(estabelecimentos ?? []).map((e) => {
          const total = resumos.get(e.id)?.totalClientes ?? 0;
          return (
            <li key={e.id}>
              <Link
                href={`/admin/${e.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 hover:ring-2 hover:ring-restinga/30"
              >
              <div>
                <p className="text-lg font-semibold">{e.nome}</p>
                <p className="text-sm text-carvao/80">/{e.slug}</p>
                <p className="text-sm text-carvao/80">
                  {TIPOS_NEGOCIO[e.tipo_negocio as TipoNegocio] ?? "Restaurante"} · cartão de {e.modelo === "pontos" ? "pontos" : "selos"}
                  {e.plano ? ` · ${NOME_PLANO[planoAtual(e)!]}${planoAtual(e) !== e.plano ? " (teste)" : ""}` : ""}
                </p>
                {/* cobrança: selos dados no mês (selos) ou consumo registrado no cartão (pontos) */}
                {e.plano ? null : e.modelo === "pontos" ? (
                  <p className="mt-1 text-sm">
                    Consumo no cartão: <strong className="tabular-nums">{formatarReais(resumos.get(e.id)?.mes ?? 0)}</strong> este mês ·{" "}
                    <span className="tabular-nums">{formatarReais(resumos.get(e.id)?.mesPassado ?? 0)}</span> no mês passado
                  </p>
                ) : (
                  <p className="mt-1 text-sm">
                    Selos dados: <strong className="tabular-nums">{resumos.get(e.id)?.mes ?? 0}</strong> este mês ·{" "}
                    <span className="tabular-nums">{resumos.get(e.id)?.mesPassado ?? 0}</span> no mês passado
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm">
                  {total} {total === 1 ? "cliente" : "clientes"} · {resumos.get(e.id)?.total_visitas ?? 0} {traduzir("visitas", termosDo({ slug: e.slug, tipo_negocio: e.tipo_negocio as TipoNegocio }))} ·{" "}
                  <strong>{formatarReais(resumos.get(e.id)?.gasto_total_centavos ?? 0)}</strong>
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-semibold ${
                    e.ativo ? "bg-lima text-carvao" : "bg-carvao/10 text-carvao"
                  }`}
                >
                  {e.ativo ? "Ativo" : "Inativo"}
                </span>
                <ChevronRight aria-hidden className="size-5 text-restinga" />
              </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
