"use client";

import { useState, useTransition } from "react";
import { Check, Copy } from "lucide-react";
import { Botao } from "@/components/ui/Botao";

type Acao = () => Promise<{ erro: string | null }>;

/** Botão que confirma antes, chama a ação e mostra o erro (se houver) logo abaixo. */
export function BotaoConfirmar({
  acao,
  rotulo,
  pergunta,
  variante = "secundario",
}: {
  acao: Acao;
  rotulo: string;
  pergunta: string;
  variante?: "principal" | "secundario" | "texto";
}) {
  const [enviando, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-1">
      <Botao
        type="button"
        variante={variante}
        disabled={enviando}
        onClick={() => {
          if (!window.confirm(pergunta)) return;
          setErro(null);
          iniciar(async () => {
            const r = await acao();
            setErro(r.erro);
          });
        }}
      >
        {enviando ? "Aguarde…" : rotulo}
      </Botao>
      {erro ? (
        <p role="alert" className="text-sm font-medium">
          <span aria-hidden className="mr-1 text-sol">●</span>
          {erro}
        </p>
      ) : null}
    </div>
  );
}

/** Copia o link do cartão da pousada para mandar ao dono dela. */
export function CopiarLink({ url }: { url: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <Botao
      type="button"
      variante="secundario"
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2500);
      }}
    >
      {copiado ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}
      {copiado ? "Link copiado" : "Copiar link"}
    </Botao>
  );
}
