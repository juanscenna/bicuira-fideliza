import type { IdTema } from "./config";

/**
 * Classes das peças prontas (avisos, novidades, "já tenho cartão"…) dentro das páginas próprias de cada tema.
 * Sem entrada, ficam com as da Rosa Norte (o primeiro tema), como sempre foi.
 */
export type ClassesPagina = {
  jaTenho: { link: string; campo: string; botao: string; erro: string };
  abrirSalvo: string;
  mensagem: string;
  aviso: string;
  caixa: string;
  caixaNeutra: string;
  texto: string;
  botao: string;
  perigo: string;
};

const ROSA_NORTE: ClassesPagina = {
  jaTenho: { link: "text-[#C40E4C]", campo: "border-[#0A0A0A]/30 bg-white text-[#0A0A0A]", botao: "bg-[#0A0A0A] text-[#F3EEE5]", erro: "text-[#C40E4C]" },
  abrirSalvo: "bg-[#0A0A0A] text-[#F3EEE5] font-[family-name:var(--fonte-rosa)] uppercase",
  mensagem: "border-2 border-[#E8115A] bg-[#151515] text-[#F3EEE5]",
  aviso: "border-4 border-[#0A0A0A] bg-[#F2B315] uppercase text-[#0A0A0A] shadow-[0_8px_0_#E8115A]",
  caixa: "border-2 border-[#E8115A] bg-[#151515] text-[#F3EEE5]",
  caixaNeutra: "border-2 border-[#F3EEE5]/15 bg-[#151515] text-[#F3EEE5]",
  texto: "text-[#F3EEE5]/80",
  botao: "bg-[#F2B315] uppercase text-[#0A0A0A]",
  perigo: "bg-[#E8115A] text-white",
};

// Dom: blocos papel com borda areia, texto café, ações em oliva escuro (creme por cima, 5,7:1)
const DOM: ClassesPagina = {
  jaTenho: { link: "text-[#7E4F35]", campo: "border-[#3B2A1E]/30 bg-white text-[#3B2A1E]", botao: "bg-[#5C5D33] text-[#F2EAD7]", erro: "text-[#9B2C1F]" },
  abrirSalvo: "bg-[#5C5D33] text-[#F2EAD7]",
  mensagem: "border border-[#E3D6BC] bg-[#FBF7EE] text-[#3B2A1E]",
  aviso: "border-2 border-[#7E4F35] bg-[#F2EAD7] text-[#3B2A1E] shadow-[0_8px_0_#B491A9]",
  caixa: "border border-[#E3D6BC] bg-[#FBF7EE] text-[#3B2A1E]",
  caixaNeutra: "border border-[#E3D6BC] bg-[#FBF7EE] text-[#3B2A1E]",
  texto: "text-[#6B5443]",
  botao: "bg-[#5C5D33] text-[#F2EAD7]",
  perigo: "bg-[#9B2C1F] text-white",
};

const POR_TEMA: Partial<Record<IdTema, ClassesPagina>> = { "dom-cafe": DOM };

export function classesPagina(tema: IdTema): ClassesPagina {
  return POR_TEMA[tema] ?? ROSA_NORTE;
}
