import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { linkWhatsApp } from "@/components/vendas/conteudo";
import { cadastroAberto } from "@/lib/email";
import { VERSAO_TERMOS } from "@/lib/dominio/conta";
import { TelaConta } from "@/components/conta/Tela";

// liga e desliga pelas variáveis, sem ficar presa ao que valia no build
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Termos de uso", robots: { index: false } };

// Rascunho para revisão (docs/AUTOCADASTRO.md). Mudou o texto depois de aberto? Aumente VERSAO_TERMOS.
const PARTES: [string, string[]][] = [
  ["O que é", ["O Bicuíra Fideliza é um cartão fidelidade digital da Bicuíra Digital. Você monta o cartão, registra as visitas e entrega os prêmios da sua casa."]],
  ["Teste e planos", [
    "A conta começa com 30 dias do plano Profissional, sem cartão de crédito.",
    "No fim do teste, sem escolher um plano pago, a conta passa para o Grátis. Nada é cobrado sozinho e nada é apagado.",
    "Os planos pagos são cobrados por mês, no cartão ou no Pix, pelo Mercado Pago. Você cancela no painel quando quiser e usa até o fim do que já pagou.",
    "Sem o pagamento, o plano ainda vale 7 dias depois do vencimento. Depois, a conta passa para o Grátis.",
    "Cada plano tem limites. O que ficar fora do seu plano fica guardado e desligado.",
  ]],
  ["O que é com você", [
    "Entregar os prêmios que prometeu no cartão.",
    "Usar só nome, logo e fotos que são seus ou que você pode usar.",
    "Guardar a sua senha e não passar para terceiros.",
    "Mandar avisos só sobre a sua casa, sem enganar o cliente.",
  ]],
  ["Dados dos seus clientes", [
    "Os clientes são da sua casa: você decide sobre os dados deles (controlador, na LGPD). A Bicuíra só guarda e trata esses dados para o cartão funcionar (operadora).",
    "Não vendemos esses dados nem usamos para falar com os seus clientes por conta própria.",
    "Quando um cliente pedir para ver ou apagar os dados, você atende pelo painel ou ele mesmo faz pelo cartão.",
  ]],
  ["Seus dados", [
    "Guardamos o seu e-mail, o nome e o contato da casa e um registro do que é feito no painel, para dar acesso, proteger a conta e avisar sobre o serviço.",
    "O sistema usa empresas de hospedagem, banco de dados, envio de e-mail e pagamento para funcionar. O número do seu cartão fica só com o Mercado Pago.",
  ]],
  ["Sair ou parar", [
    "Você pode parar quando quiser. Para apagar a conta e os dados, entre no painel e abra a Conta.",
    "Podemos pausar uma conta usada para enganar pessoas ou contra a lei.",
    "Se estes termos mudarem, avisamos antes de valer.",
  ]],
];

export default function Termos() {
  if (!cadastroAberto()) notFound();
  return (
    <TelaConta titulo="Termos de uso" texto={`Versão ${VERSAO_TERMOS}`}>
      <article className="flex flex-col gap-6">
        {PARTES.map(([titulo, itens]) => (
          <section key={titulo} className="flex flex-col gap-2">
            <h2 className="font-display text-2xl text-restinga">{titulo}</h2>
            {itens.map((i) => <p key={i}>{i}</p>)}
          </section>
        ))}
        <a href={linkWhatsApp("Olá! Tenho uma dúvida sobre os termos do Bicuíra Fideliza.")} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center self-start font-semibold text-restinga underline underline-offset-4">Falar com a gente</a>
      </article>
    </TelaConta>
  );
}
