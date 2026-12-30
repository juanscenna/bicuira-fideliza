import { Check } from "lucide-react";
import { COMECAR_ABERTO, CRIACAO, perguntasAbertas } from "@/components/vendas/aberto";
import { CartaoExemplo } from "@/components/vendas/CartaoExemplo";
import { COMECAR, PASSOS, PERGUNTAS_COMO_FUNCIONA, SEGMENTOS, VOCE_MANDA, VOCE_RECEBE } from "@/components/vendas/conteudo";
import {
  AvisoComecar,
  BotaoComecar,
  BotaoWhatsApp,
  Cabecalho,
  Comparacao,
  DadosEstruturados,
  LARGURA,
  MesGratis,
  ORGANIZACAO,
  Passos,
  Perguntas,
  perguntasEstruturadas,
  Rodape,
  TITULO,
  trilha,
} from "@/components/vendas/Pecas";
import { cadastroAberto } from "@/lib/email";
import { PRECO_MENSAL } from "@/lib/dominio/planos";
import { metadadosDeVenda } from "@/components/vendas/seo";

export const metadata = metadadosDeVenda(
  "Como funciona o cartão fidelidade digital | Bicuíra Fideliza",
  "O cliente lê o QR Code, junta pontos ou selos e troca por prêmios. Veja o passo a passo do cartão fidelidade digital, para ele e para o seu negócio.",
  "/como-funciona",
);

export default function ComoFunciona() {
  const aberto = cadastroAberto();
  const perguntas = aberto ? perguntasAbertas(PERGUNTAS_COMO_FUNCIONA) : PERGUNTAS_COMO_FUNCIONA;
  return (
    <>
      <DadosEstruturados
        itens={[ORGANIZACAO, trilha("Como funciona", "/como-funciona"), perguntasEstruturadas(perguntas)]}
      />
      <Cabecalho atual="/como-funciona" />
      <main id="conteudo">
        <section className="bg-lima text-carvao">
          <div className={`${LARGURA} grid gap-10 py-8 sm:py-16 lg:py-12 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-16`}>
            <div>
              <h1 className="font-titulo text-[clamp(2rem,9vw,3.9rem)] leading-[1.03] text-balance lg:text-[3.1rem] text-restinga">
                Como funciona o cartão fidelidade digital
              </h1>
              <p className="mt-5 mb-7 max-w-lg text-lg leading-relaxed lg:mt-4 lg:mb-6 lg:text-base lg:leading-relaxed">
                Seu cliente lê um QR Code e junta pontos ou selos no celular. {aberto ? "Você monta" : "A gente monta tudo"} com a sua marca, e o
                primeiro mês é grátis.
              </p>
              <BotaoComecar mensagem="Olá! Vi como o Bicuíra Fideliza funciona e quero testar no meu negócio.">
                Quero testar no meu negócio
              </BotaoComecar>
              <AvisoComecar />
            </div>
            <div className="mx-auto w-full max-w-md">
              <CartaoExemplo segmento={SEGMENTOS[0]} modelo="pontos" valor={SEGMENTOS[0].pontos.saldo} />
            </div>
          </div>
        </section>

        <section className={`${LARGURA} py-16 sm:py-24 lg:py-14`}>
          <h2 className={`${TITULO} text-restinga`}>Para o seu cliente: do QR Code ao prêmio</h2>
          <Passos itens={PASSOS} />
        </section>

        <Comparacao />

        <section className={`${LARGURA} py-16 sm:py-24 lg:py-14`}>
          <h2 className={`${TITULO} text-restinga`}>{aberto ? "Para você: da conta ao cartão no ar" : "Para você: da conversa ao cartão no ar"}</h2>
          <Passos itens={aberto ? COMECAR_ABERTO : COMECAR} />
        </section>

        <section className="bg-restinga text-areia">
          <div className={`${LARGURA} py-16 sm:py-24 lg:py-14`}>
            <h2 className={`${TITULO} max-w-3xl`}>{aberto ? "Sem tempo de montar? A Bicuíra cria para você." : "Você manda pouco. A gente entrega pronto."}</h2>
            {aberto ? (
              <p className="mt-4 max-w-2xl leading-relaxed">
                A criação faz parte do Profissional, {PRECO_MENSAL.profissional.replace(" ", "\u00a0")} por mês. Ela começa depois do primeiro pagamento e fica pronta em até 10 dias úteis.
              </p>
            ) : null}
            <div className="mt-10 grid lg:mt-7 gap-5 md:grid-cols-[1fr_1.4fr] md:gap-8">
              <div className="rounded-3xl border-2 border-areia/40 p-6 sm:p-8 lg:px-7 lg:py-5">
                <h3 className="text-xl font-semibold">Você manda</h3>
                <Lista itens={VOCE_MANDA} linha="border-areia/25" />
              </div>
              <div className="rounded-3xl bg-lima p-6 text-carvao sm:p-8 lg:px-7 lg:py-5">
                <h3 className="font-titulo text-xl text-restinga">Você recebe</h3>
                <Lista itens={aberto ? CRIACAO : VOCE_RECEBE} linha="border-restinga/30 font-semibold" />
              </div>
            </div>
            <div className="mt-10 lg:mt-7">
              <BotaoWhatsApp tom="lima" mensagem={aberto ? "Olá! Quero que a Bicuíra crie o cartão do meu negócio." : "Olá! Quero montar o cartão fidelidade do meu negócio e testar o mês grátis."}>
                {aberto ? "Falar no WhatsApp" : "Montar o meu cartão"}
              </BotaoWhatsApp>
            </div>
          </div>
        </section>

        <Perguntas titulo="Perguntas antes de começar" perguntas={perguntas} />
        <MesGratis />
      </main>
      <Rodape />
    </>
  );
}

function Lista({ itens, linha }: { itens: string[]; linha: string }) {
  return (
    <ul className="mt-4">
      {itens.map((t) => (
        <li key={t} className={`flex gap-3 border-t py-3.5 lg:py-2.5 ${linha}`}>
          <Check aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={3} />
          {t}
        </li>
      ))}
    </ul>
  );
}
