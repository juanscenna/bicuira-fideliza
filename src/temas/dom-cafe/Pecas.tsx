import type { CSSProperties, ReactNode } from "react";
import { FOTO_DOM } from "./estilo";

/** Padrão da Dom (a xícara da logo repetida), em terracota sobre creme. Decorativo. */
export function Padrao({ className = "", opacidade = 1 }: { className?: string; opacidade?: number }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none ${className}`}
      style={{ backgroundImage: `url(${FOTO_DOM}/padrao.webp)`, backgroundSize: "270px auto", opacity: opacidade } as CSSProperties}
    />
  );
}

/** Etiqueta inclinada, como um bilhete preso no balcão. */
export function Etiqueta({ children, className, giro }: { children: ReactNode; className: string; giro: string }) {
  return (
    <span
      style={{ "--giro": giro } as CSSProperties}
      className={`absolute z-10 inline-flex items-center justify-center rounded-full font-semibold leading-none shadow-[0_14px_30px_-18px_rgba(59,42,30,0.7)] [transform:rotate(var(--giro))] ${className}`}
    >
      {children}
    </span>
  );
}

/** Faixa de padrão entre seções (parada: nada correndo na tela). */
export function FaixaPadrao() {
  return (
    <div className="relative h-24 overflow-hidden border-y border-[#E3D6BC] bg-[#F2EAD7]" aria-hidden>
      <Padrao className="absolute inset-0" />
    </div>
  );
}
