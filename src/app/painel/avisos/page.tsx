import Link from "next/link";
import { exigirDono } from "@/lib/auth";
import { automaticaDo, termosDo, traduzir, type Termos } from "@/temas/vocabulario";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { AUTOMATICAS, PUBLICOS, type TipoAutomatica, type TipoPublico } from "@/lib/notificacoes/regras";
import { LIMITE_MENSAGEM } from "@/lib/wallet/conteudo";
import { formatarDiaHora } from "@/lib/dominio/datas";
import { planoDoAviso, temAviso, temMensagens } from "@/lib/dominio/planos";
import type { PlanoSaas } from "@/temas/editavel/visual";
import { Cadeado } from "@/components/editor/pecas";
import { SoNoPlano } from "@/components/painel/Plano";
import { NovaMensagem } from "@/components/painel/NovaMensagem";
import { BotaoCancelarCampanha, InterruptorAutomacao } from "@/components/painel/AvisosControles";

const ABAS = { nova: "Nova mensagem", historico: "Histórico", automaticas: "Automáticas" } as const;
/** rótulo curto no celular, para as três abas caberem numa linha */
const CURTO: Partial<Record<keyof typeof ABAS, string>> = { nova: "Nova" };
type Aba = keyof typeof ABAS;

const STATUS: Record<string, string> = { agendada: "Agendada", enviando: "Enviando", enviada: "Enviada", cancelada: "Cancelada" };

export default async function Avisos({ searchParams }: PageProps<"/painel/avisos">) {
  const { estabelecimento } = await exigirDono();
  const { plano } = estabelecimento;
  const termos = termosDo(estabelecimento);
  const pontos = estabelecimento.modelo === "pontos";
  const publicos = Object.fromEntries(
    Object.entries(PUBLICOS)
      .filter(([k]) => termos.mostrarPlanos || (k !== "moradores" && k !== "turistas"))
      // pontos: "perto da recompensa" é conta de selos; não se aplica
      .filter(([k]) => !pontos || k !== "perto")
      .map(([k, v]) => [k, traduzir(pontos && k === "recompensa" ? "Com pontos para trocar" : v, termos)]),
  ) as typeof PUBLICOS;
  const sp = await searchParams;
  const aba: Aba = typeof sp.aba === "string" && Object.hasOwn(ABAS, sp.aba) ? (sp.aba as Aba) : temMensagens(plano) ? "nova" : "automaticas";
  const supabase = await supabaseServidor();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-4xl text-restinga">Avisos</h1>
        <p className="mt-1 text-carvao/80">Mensagens aparecem no cartão do cliente (Wallet e cartão no navegador).</p>
      </div>

      <nav aria-label="Seções de avisos" className="flex rounded-2xl bg-white p-1">
        {(Object.keys(ABAS) as Aba[]).map((a) => (
          <Link
            key={a}
            href={`/painel/avisos?aba=${a}`}
            aria-current={aba === a ? "page" : undefined}
            className={`flex min-h-12 flex-1 items-center justify-center rounded-xl px-2 text-center text-sm font-semibold whitespace-nowrap sm:text-base ${
              aba === a ? "bg-restinga text-areia" : "text-restinga"
            }`}
          >
            {CURTO[a] ? (
              <>
                <span aria-hidden className="sm:hidden">{CURTO[a]}</span>
                <span className="sr-only sm:not-sr-only">{ABAS[a]}</span>
              </>
            ) : (
              ABAS[a]
            )}
          </Link>
        ))}
      </nav>

      {aba === "nova" ? temMensagens(plano) ? <NovaMensagem limite={LIMITE_MENSAGEM} publicos={publicos} /> : <SoNoPlano plano="profissional" titulo="Mensagens próprias" texto="Escreva para todos ou só para um grupo, na hora ou com data marcada." /> : null}
      {aba === "historico" ? <Historico supabase={supabase} termos={termos} modelo={estabelecimento.modelo} /> : null}
      {aba === "automaticas" ? <Automaticas supabase={supabase} estabelecimentoId={estabelecimento.id} termos={termos} modelo={estabelecimento.modelo} plano={plano} /> : null}
    </div>
  );
}

type Supa = Awaited<ReturnType<typeof supabaseServidor>>;

async function Historico({ supabase, termos, modelo }: { supabase: Supa; termos: Termos; modelo: "selos" | "pontos" }) {
  const [{ data: campanhas }, { data: automaticas }] = await Promise.all([
    supabase.from("campanhas").select("id, texto, publico, agendada_para, status, total_alvo, total_enviados, total_pulados").order("agendada_para", { ascending: false }).limit(30),
    supabase.from("envios").select("id, texto, automacao_tipo, status, criado_em, clientes (nome)").eq("origem", "automatica").order("criado_em", { ascending: false }).limit(20),
  ]);
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl text-restinga">Mensagens personalizadas</h2>
        {(campanhas ?? []).length === 0 ? (
          <p className="rounded-2xl bg-white p-5">Nenhuma mensagem ainda.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {(campanhas ?? []).map((c) => (
              <li key={c.id} className="flex flex-col gap-2 rounded-2xl bg-white p-4">
                <p className="text-lg">“{c.texto}”</p>
                <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-carvao/80">
                  <span className={`rounded-full px-2.5 py-0.5 font-semibold text-carvao ${c.status === "enviada" ? "bg-lima" : "bg-carvao/10"}`}>
                    {STATUS[c.status]}
                  </span>
                  <span>{formatarDiaHora(c.agendada_para)}</span>
                  <span>{traduzir(modelo === "pontos" && (c.publico as { tipo: TipoPublico }).tipo === "recompensa" ? "Com pontos para trocar" : (PUBLICOS[(c.publico as { tipo: TipoPublico }).tipo] ?? ""), termos)}</span>
                  {c.status === "enviada" ? (
                    <span>
                      {c.total_enviados} enviados{c.total_pulados ? ` · ${c.total_pulados} pulados (limite)` : ""}
                    </span>
                  ) : null}
                </p>
                {c.status === "agendada" ? <BotaoCancelarCampanha id={c.id} /> : null}
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-carvao/80">
          “Enviado” quer dizer que a mensagem foi colocada no cartão. A entrega da notificação depende do celular do cliente e não é
          garantida.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl text-restinga">Últimas automáticas</h2>
        {(automaticas ?? []).length === 0 ? (
          <p className="rounded-2xl bg-white p-5">Nenhuma automática enviada ainda.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-carvao/10 rounded-2xl bg-white">
            {(automaticas ?? []).map((e) => (
              <li key={e.id} className="p-4">
                <p className="font-semibold">
                  {AUTOMATICAS[e.automacao_tipo as TipoAutomatica] ? automaticaDo(e.automacao_tipo as TipoAutomatica, termos, modelo).titulo : null} · {(e.clientes as unknown as { nome: string } | null)?.nome}
                </p>
                <p className="text-sm text-carvao/80">
                  {formatarDiaHora(e.criado_em)} · {e.status === "enviado" ? "enviado" : "pulado"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

async function Automaticas({ supabase, estabelecimentoId, termos, modelo, plano }: { supabase: Supa; estabelecimentoId: string; termos: Termos; modelo: "selos" | "pontos"; plano: PlanoSaas | null }) {
  const [{ data: automacoes }, { data: planos }] = await Promise.all([
    supabase.from("automacoes").select("tipo, ativa_morador, ativa_turista").eq("estabelecimento_id", estabelecimentoId),
    supabase.from("planos").select("tipo").eq("ativo", true),
  ]);
  const tipos = new Set((planos ?? []).map((p) => p.tipo));
  return (
    <ul className="flex flex-col gap-3">
      {(Object.keys(AUTOMATICAS) as TipoAutomatica[]).filter((tipo) => modelo !== "pontos" || tipo !== "falta_pouco").map((tipo) => {
        const a = automacoes?.find((x) => x.tipo === tipo);
        return (
          <li key={tipo} className="flex flex-col gap-3 rounded-2xl bg-white p-5">
            <div>
              <p className="text-lg font-semibold text-restinga">{automaticaDo(tipo, termos, modelo).titulo}</p>
              <p className="text-carvao/80">{automaticaDo(tipo, termos, modelo).quando}</p>
            </div>
            {temAviso(plano, tipo) ? <div className="flex flex-wrap gap-3">
              {tipos.has("morador") ? <InterruptorAutomacao tipo={tipo} plano="morador" ativa={Boolean(a?.ativa_morador)} /> : null}
              {tipos.has("turista") ? <InterruptorAutomacao tipo={tipo} plano="turista" ativa={Boolean(a?.ativa_turista)} /> : null}
            </div> : <Link href="/painel/plano" className="inline-flex min-h-11 items-center self-start font-semibold underline underline-offset-4"><Cadeado plano={planoDoAviso(tipo)} /></Link>}
          </li>
        );
      })}
    </ul>
  );
}
