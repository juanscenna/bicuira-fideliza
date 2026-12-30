import Link from "next/link";
import { ChevronRight, CircleHelp, Gift, Palette } from "lucide-react";
import { exigirDono } from "@/lib/auth";
import { termosDo, traduzir } from "@/temas/vocabulario";
import { temaDo } from "@/temas/config";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { formatarReais } from "@/lib/dominio/dinheiro";
import { inicioDoDia } from "@/lib/dominio/datas";
import { classesBotao } from "@/components/ui/Botao";
import { AvisoPlano } from "@/components/painel/Plano";
import { BuscaCodigo } from "@/components/painel/BuscaCodigo";

export default async function PainelInicio() {
  const { estabelecimento } = await exigirDono();
  const t = (texto: string) => traduzir(texto, termosDo(estabelecimento));
  const supabase = await supabaseServidor();
  const hoje = inicioDoDia();
  const pontos = estabelecimento.modelo === "pontos";

  // O RLS limita tudo ao estabelecimento do login.
  const [visitas, carimbos, resgates, novos, disponiveis, conta, total] = await Promise.all([
    supabase.from("visitas").select("valor_centavos").gte("criado_em", hoje).is("desfeita_em", null),
    pontos
      ? supabase.from("eventos_saldo").select("delta").gte("criado_em", hoje).in("tipo", ["visita", "manual", "ajuste_edicao"])
      : supabase.from("eventos_carimbo").select("delta").gte("criado_em", hoje).in("tipo", ["visita", "manual_mais", "manual_menos", "desfazer", "ajuste_edicao"]),
    supabase.from(pontos ? "eventos_saldo" : "eventos_carimbo").select("id", { count: "exact", head: true }).gte("criado_em", hoje).eq("tipo", "resgate"),
    supabase.from("clientes").select("id", { count: "exact", head: true }).gte("criado_em", hoje),
    supabase.from("clientes_resumo").select("id", { count: "exact", head: true }).eq("recompensa_disponivel", true),
    supabase.from("estabelecimentos").select("termos_aceitos_em, visual").eq("id", estabelecimento.id).maybeSingle(),
    supabase.from("clientes").select("id", { count: "exact", head: true }),
  ]);

  const totalVisitas = visitas.data?.length ?? 0;
  const gasto = (visitas.data ?? []).reduce((s, v) => s + v.valor_centavos, 0);
  const carimbosHoje = (carimbos.data ?? []).reduce((s, e) => s + e.delta, 0);
  const cartaoForaDaBarra = estabelecimento.parceiros_ativo && temaDo(estabelecimento.slug) === "basico"; // ver layout.tsx
  const contaNova = Boolean(conta.data?.termos_aceitos_em) && total.count === 0;
  const comRecompensa = disponiveis.count ?? 0;

  return (
    <div className="flex flex-col gap-8">
      {contaNova ? <PrimeirosPassos publicado={Boolean(conta.data?.visual)} qr={`/admin/${estabelecimento.id}/qr/pdf`} /> : null}
      <AvisoPlano casaId={estabelecimento.id} />

      <section className="flex flex-col gap-4">
        <h1 className="font-display text-4xl text-restinga">{t("Registrar visita")}</h1>
        <BuscaCodigo />
      </section>

      <section aria-labelledby="titulo-hoje" className="flex flex-col gap-3">
        <h2 id="titulo-hoje" className="font-display text-2xl text-restinga">
          Hoje
        </h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Numero rotulo={t("Visitas")} valor={String(totalVisitas)} />
          <Numero rotulo="Gasto registrado" valor={formatarReais(gasto)} />
          <Numero rotulo={pontos ? "Pontos dados" : "Selos dados"} valor={Math.max(carimbosHoje, 0).toLocaleString("pt-BR")} />
          <Numero rotulo="Novos clientes" valor={String(novos.count ?? 0)} />
        </dl>
        <p className="text-sm text-carvao/80">
          {pontos ? "Prêmios trocados hoje:" : "Recompensas resgatadas hoje:"} <strong>{resgates.count ?? 0}</strong>
        </p>
        {comRecompensa > 0 ? (
          <Link
            href="/painel/clientes?filtro=recompensa"
            className="toque flex min-h-14 items-center gap-3 rounded-2xl border-2 border-restinga bg-white px-4 py-2 font-semibold text-restinga"
          >
            <Gift aria-hidden className="size-6 shrink-0" />
            <span className="flex-1">
            {pontos
              ? comRecompensa === 1 ? "1 cliente com pontos para trocar" : `${comRecompensa} clientes com pontos para trocar`
              : comRecompensa === 1 ? "1 cliente com recompensa disponível" : `${comRecompensa} clientes com recompensa disponível`}
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </Link>
        ) : null}
        {cartaoForaDaBarra ? (
          <Link href="/painel/cartao" className="toque flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 font-semibold text-restinga md:hidden">
            <Palette aria-hidden className="size-6 shrink-0" />
            <span className="flex-1">Mudar o visual do cartão</span>
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </Link>
        ) : null}
      </section>

      <Link href="/ajuda" className="toque flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 font-semibold text-restinga">
        <CircleHelp aria-hidden className="size-6 shrink-0" />
        <span className="flex-1">Ajuda</span>
        <ChevronRight aria-hidden className="size-5 shrink-0" />
      </Link>
    </div>
  );
}

/** Conta nova, sem nenhum cliente: o que fazer, na ordem. */
function PrimeirosPassos({ publicado, qr }: { publicado: boolean; qr: string }) {
  return (
    <section aria-labelledby="titulo-passos" className="flex flex-col gap-4 rounded-2xl bg-restinga p-5 text-areia">
      <h2 id="titulo-passos" className="font-display text-3xl">{publicado ? "Cartão publicado" : "Falta publicar o cartão"}</h2>
      <p>{publicado ? "Imprima o QR Code e faça o primeiro cadastro com o seu celular, para testar." : "Os clientes só entram depois que você publicar."}</p>
      {publicado ? (
        <a href={qr} download className={classesBotao("principal", true)}>Baixar o QR Code</a>
      ) : (
        <Link href="/painel/cartao" className={classesBotao("principal", true)}>Montar o cartão</Link>
      )}
    </section>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-2xl bg-white p-4">
      <dt className="text-sm text-carvao/80">{rotulo}</dt>
      <dd className="mt-1 text-xl font-semibold whitespace-nowrap tabular-nums sm:text-2xl">{valor}</dd>
    </div>
  );
}
