import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ListaAjuda } from "@/components/ajuda/Lista";
import { TEMAS_AJUDA } from "@/components/ajuda/conteudo";
import { classesBotao } from "@/components/ui/Botao";
import { linkWhatsApp } from "@/components/vendas/conteudo";
import { obterSessao } from "@/lib/auth";
import { cadastroAberto } from "@/lib/email";
import { temaDo } from "@/temas/config";

export function generateMetadata(): Metadata {
  return {
    title: "Ajuda",
    description: "Como registrar visitas, entregar prêmios, imprimir o QR Code e cuidar da sua conta no Bicuíra Fideliza.",
    // enquanto o cadastro está fechado, a página é só para quem já usa
    robots: cadastroAberto() ? undefined : { index: false },
  };
}

export default async function Ajuda() {
  const sessao = await obterSessao();
  const casa = sessao?.papel === "dono" ? sessao.estabelecimento : null;
  // cada um vê o que existe para ele: casa com visual feito por nós não tem editor; acordo antigo não tem plano
  const tem = {
    editor: casa ? temaDo(casa.slug) === "basico" : Boolean(sessao) || cadastroAberto(),
    planos: casa ? casa.plano !== null : Boolean(sessao) || cadastroAberto(),
  };
  const temas = TEMAS_AJUDA.filter((t) => !t.so || tem[t.so] || (t.id === "pousadas" && casa?.parceiros_ativo)).map((t) => ({
    ...t,
    perguntas: t.perguntas
      // no acordo antigo, quem liga as pousadas é a Bicuíra
      .filter((r) => r.id !== "como-pousadas" || tem.planos)
      // o cadeado só para quem não tem o recurso (ou ainda não entrou)
      .map((r) => (casa && (casa.plano === null || casa.plano === "profissional") ? { ...r, plano: undefined } : r)),
  }));

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col gap-8 px-5 pt-6 pb-16">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="inline-flex min-h-11 items-center">
          <Image src="/bicuira/logo-digital.png" alt="Bicuíra Digital: página inicial do Fideliza" width={1914} height={462} priority className="h-8 w-auto sm:h-10" />
        </Link>
        <Link href={sessao ? (casa ? "/painel" : "/admin") : "/entrar"} className="inline-flex min-h-11 items-center font-semibold whitespace-nowrap text-restinga underline underline-offset-4">
          {sessao ? "Ir ao painel" : "Entrar"}
        </Link>
      </div>
      <h1 className="font-display text-5xl leading-none text-restinga sm:text-6xl">Ajuda</h1>

      <ListaAjuda temas={temas} noPainel={Boolean(casa)} />

      <section aria-labelledby="titulo-falta" className="flex flex-col items-start gap-3 rounded-2xl bg-restinga p-6 text-areia">
        <h2 id="titulo-falta" className="font-display text-3xl leading-tight">Não achou?</h2>
        {casa?.plano === "gratis" ? (
          <>
            <p>No Grátis, a ajuda é por esta página. Nos planos pagos, você fala com a gente pelo WhatsApp.</p>
            <Link href="/painel/plano" className={classesBotao("principal")}>Ver os planos</Link>
          </>
        ) : casa ? (
          <>
            <p>Mande a sua dúvida pelo WhatsApp.</p>
            <a href={linkWhatsApp(`Olá! Preciso de ajuda com o Fideliza da ${casa.nome}.`)} target="_blank" rel="noopener" className={classesBotao("principal")}>Falar com a gente</a>
          </>
        ) : (
          <>
            <p>Entre no painel para ver a ajuda da sua casa e como falar com a gente.</p>
            <Link href="/entrar" className={classesBotao("principal")}>Entrar</Link>
            <a href={linkWhatsApp("Olá! Não consigo entrar no painel do Bicuíra Fideliza.")} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Não consigo entrar</a>
          </>
        )}
      </section>
    </main>
  );
}
