import type { Metadata, Viewport } from "next";
import { exigirDono } from "@/lib/auth";
import { Moldura } from "@/components/painel/Moldura";
import type { ItemMenu } from "@/components/painel/Navegacao";
import { iconesDo, temaDo } from "@/temas/config";
import { PAINEIS } from "@/temas/paineis";
import { termosDo } from "@/temas/vocabulario";
import { ProvedorTermos } from "@/components/painel/Termos";

export async function generateMetadata(): Promise<Metadata> {
  const { estabelecimento } = await exigirDono();
  return { title: "Painel", icons: iconesDo(estabelecimento.slug) };
}

// o menu de baixo desconta a barra do iPhone (env(safe-area-inset-bottom) só vale com "cover")
export const viewport: Viewport = { viewportFit: "cover" };

const MENU: ItemMenu[] = [
  { href: "/painel", rotulo: "Início", icone: "inicio" },
  { href: "/painel/clientes", rotulo: "Clientes", icone: "clientes" },
  { href: "/painel/metricas", rotulo: "Métricas", icone: "metricas" },
  { href: "/painel/avisos", rotulo: "Avisos", icone: "avisos" },
];
const CARTAO: ItemMenu = { href: "/painel/cartao", rotulo: "Cartão", icone: "cartao" };
const POUSADAS: ItemMenu = { href: "/painel/pousadas", rotulo: "Pousadas", icone: "pousadas" };

export default async function PainelLayout({ children }: LayoutProps<"/painel">) {
  const sessao = await exigirDono();
  const { estabelecimento } = sessao;
  const tema = temaDo(estabelecimento.slug);
  // casas com tema feito no código não usam o editor
  const itens = [...MENU, ...(tema === "basico" ? [CARTAO] : []), ...(estabelecimento.parceiros_ativo ? [POUSADAS] : [])];

  // barra do celular: até 5 itens. Com Pousadas ligada, o Cartão sai dela e fica como atalho no Início
  const itensCelular = itens.length > 5 ? itens.filter((i) => i !== CARTAO) : itens;

  return (
    <Moldura titulo={estabelecimento.nome} subtitulo="Painel do estabelecimento" itens={itens} itensCelular={itensCelular} raiz="/painel" conta="/painel/conta" tema={PAINEIS[tema]}>
      {estabelecimento.ativo ? (
        <ProvedorTermos termos={termosDo(estabelecimento)}>{children}</ProvedorTermos>
      ) : (
        <section className="rounded-2xl border-2 border-sol bg-white p-6">
          <h1 className="font-display text-3xl text-restinga">Estabelecimento desativado</h1>
          <p className="mt-2 text-lg">
            O programa de fidelidade está pausado. Fale com a equipe Bicuíra para reativar.
          </p>
        </section>
      )}
    </Moldura>
  );
}
