import { Lock } from "lucide-react";
import { NOME_PLANO, type PlanoSaas } from "@/temas/editavel/visual";

export const TITULO = "font-display text-2xl text-restinga";
/** Cartão de opção (rádio): moldura e foco iguais em todos os passos. */
export const OPCAO =
  "relative flex cursor-pointer rounded-2xl border-2 border-restinga/20 bg-white has-checked:border-restinga has-focus-visible:outline-3 has-focus-visible:outline-restinga";

/** Opção de um plano maior: dá para ver no cartão, só não publica. */
export function Cadeado({ plano }: { plano: PlanoSaas }) {
  return (
    <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-restinga">
      <Lock aria-hidden className="size-4" /> Plano {NOME_PLANO[plano]}
    </span>
  );
}
