import Link from "next/link";
import { classesBotao } from "@/components/ui/Botao";
import { Cadeado } from "@/components/editor/pecas";
import { formatarDia } from "@/lib/dominio/datas";
import { DIAS_DE_FOLGA, situacaoDoLimite } from "@/lib/dominio/planos";
import { fimDaTolerancia } from "@/lib/dominio/cobranca";
import { clientesAtivos } from "@/lib/plano";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { NOME_PLANO, planoAtual, type PlanoSaas } from "@/temas/editavel/visual";

/** Recurso de um plano maior: diz o que é e onde ver os planos. */
export function SoNoPlano({ plano, titulo, texto }: { plano: PlanoSaas; titulo: string; texto: string }) {
  return (
    <section className="flex flex-col items-start gap-2 rounded-2xl bg-white p-5">
      <h2 className="font-display text-2xl text-restinga">{titulo}</h2>
      <p>{texto}</p>
      <Cadeado plano={plano} />
      <Link href="/painel/plano" className={`${classesBotao("secundario")} mt-2`}>Ver os planos</Link>
    </section>
  );
}

const DIAS_AVISANDO_FIM = 30;

/** Início: teste correndo, teste que acabou e limite de clientes. Nada disso = não aparece. */
export async function AvisoPlano({ casaId }: { casaId: string }) {
  const supabase = await supabaseServidor();
  const [{ data: e }, { data: a }, { data: pix }] = await Promise.all([
    supabase.from("estabelecimentos").select("plano, teste_ate, limite_passou_em").eq("id", casaId).maybeSingle(),
    supabase.from("assinaturas").select("forma, pago_ate").eq("estabelecimento_id", casaId).eq("status", "ativa").maybeSingle(),
    supabase.from("cobrancas").select("id").eq("estabelecimento_id", casaId).eq("status", "aberta").not("pix_codigo", "is", null).maybeSingle(),
  ]);
  if (!e?.plano) return null;
  const plano = planoAtual(e)!;
  const agora = new Date().getTime();
  const fim = e.teste_ate ? Date.parse(e.teste_ate) : null;
  const limite = situacaoDoLimite(plano, await clientesAtivos(casaId), e.limite_passou_em, agora);
  const depois = NOME_PLANO[e.plano as PlanoSaas];

  const vence = a ? Date.parse(a.pago_ate) : null;
  if (a && vence && (vence < agora || (pix && a.forma === "pix"))) {
    const atrasado = vence < agora;
    return (
      <section role="status" className={`flex flex-col items-start gap-3 rounded-2xl border-2 bg-white p-5 ${atrasado ? "border-sol" : "border-restinga"}`}>
        <h2 className="text-lg font-semibold">{!atrasado ? `O Pix do plano vence em ${formatarDia(a.pago_ate)}` : a.forma === "pix" ? "O Pix do plano está atrasado" : "O cartão do plano não passou"}</h2>
        {atrasado ? <p>Sem o pagamento, a conta passa para o Grátis em {formatarDia(fimDaTolerancia(a.pago_ate))}.</p> : null}
        <Link href={pix ? "/painel/plano/pix" : "/painel/plano"} className={classesBotao("principal")}>{pix ? "Pagar com Pix" : "Resolver o pagamento"}</Link>
      </section>
    );
  }
  if (limite) {
    return (
      <section role="status" className="flex flex-col items-start gap-3 rounded-2xl border-2 border-sol bg-white p-5">
        <h2 className="text-lg font-semibold">{limite.parou ? "Novos cadastros parados" : "Você passou do limite do plano"}</h2>
        <p>
          O plano {NOME_PLANO[plano]} vai até {limite.limite.toLocaleString("pt-BR")} clientes ativos.{" "}
          {limite.parou
            ? "Quem já tem cartão continua usando."
            : `Novos cadastros param ${limite.para ? `em ${formatarDia(limite.para)}` : `em ${DIAS_DE_FOLGA} dias`}. Quem já tem cartão continua usando.`}
        </p>
        <Link href="/painel/plano" className={classesBotao("principal")}>Ver os planos</Link>
      </section>
    );
  }
  if (!fim || (fim < agora && (e.plano !== "gratis" || agora - fim > DIAS_AVISANDO_FIM * 86_400_000))) return null;
  return (
    <p className="rounded-xl bg-white px-4 py-3">
      {fim > agora ? (
        <>Teste do plano Profissional até <strong>{formatarDia(e.teste_ate!)}</strong>. {e.plano === "profissional" ? "Depois, o plano continua." : `Depois, a conta passa para o ${depois}.`}</>
      ) : (
        <>O teste acabou e a conta está no Grátis. O que você montou está guardado.</>
      )}{" "}
      <Link href="/painel/plano" className="inline-flex min-h-11 items-center font-semibold text-restinga underline underline-offset-4">Ver os planos</Link>
    </p>
  );
}
