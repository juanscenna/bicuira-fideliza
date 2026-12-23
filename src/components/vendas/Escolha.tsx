"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { CartaoExemplo } from "./CartaoExemplo";
import { linkWhatsApp, tipoDoEndereco, TIPOS, type Tipo } from "./conteudo";

const Contexto = createContext<{ tipo: Tipo; escolher: (t: Tipo) => void } | null>(null);

function useEscolha() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("Use dentro de <Escolha>");
  return valor;
}

/** Guarda o tipo de negócio escolhido: muda o cartão de exemplo e a mensagem de todos os botões. */
export function Escolha({ inicial, children }: { inicial: string; children: ReactNode }) {
  const [tipo, escolher] = useState(() => tipoDoEndereco(inicial));
  return <Contexto value={{ tipo, escolher }}>{children}</Contexto>;
}

export function SeletorDeTipo() {
  const { tipo, escolher } = useEscolha();
  return (
    <div>
      {/* key: troca de tipo refaz a animação do cartão */}
      <CartaoExemplo key={tipo.id} tipo={tipo} />
      <p className="mt-2 text-sm">Exemplo ilustrativo. O seu leva a sua logo, as suas cores e os seus prêmios.</p>
      <fieldset className="mt-5">
        <legend className="font-semibold">Veja no seu tipo de negócio</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {TIPOS.map((t) => (
            <label
              key={t.id}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-full border-2 border-restinga px-4 text-sm font-semibold text-restinga transition has-checked:bg-restinga has-checked:text-areia has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-restinga"
            >
              <input
                type="radio"
                name="tipo"
                value={t.id}
                checked={t.id === tipo.id}
                onChange={() => escolher(t)}
                className="sr-only"
              />
              {t.rotulo}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function BotaoWhatsApp({ className = "", children }: { className?: string; children: ReactNode }) {
  const { tipo } = useEscolha();
  return (
    <a
      href={linkWhatsApp(tipo)}
      target="_blank"
      rel="noopener"
      className={`inline-flex items-center justify-center rounded-xl text-center font-semibold transition ${className}`}
    >
      {children}
    </a>
  );
}
