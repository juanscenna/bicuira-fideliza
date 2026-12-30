"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, LoaderCircle } from "lucide-react";
import { Botao } from "@/components/ui/Botao";
import { desistirDoPix, pixEntrou } from "../acoes";

export function CopiarPix({ codigo }: { codigo: string }) {
  const [estado, setEstado] = useState<"" | "copiado" | "falhou">("");
  return (
    <div className="flex flex-col gap-3">
      <Botao
        type="button"
        grande
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(codigo);
            setEstado("copiado");
            setTimeout(() => setEstado(""), 3000);
          } catch {
            setEstado("falhou");
          }
        }}
      >
        {estado === "copiado" ? <Check aria-hidden className="size-6" /> : <Copy aria-hidden className="size-6" />}
        <span aria-live="polite">{estado === "copiado" ? "Código copiado" : "Copiar o código Pix"}</span>
      </Botao>
      {estado === "falhou" ? (
        <label className="flex flex-col gap-1.5 font-semibold text-restinga">
          Selecione e copie
          <textarea readOnly rows={4} value={codigo} onFocus={(e) => e.target.select()} className="rounded-xl border-2 border-restinga/25 bg-white p-3 font-normal break-all text-carvao" />
        </label>
      ) : null}
    </div>
  );
}

/** Pergunta a cada 5 segundos, só com a tela aberta; ao voltar do banco, pergunta na hora. */
export function EsperarPix({ id }: { id: string }) {
  const router = useRouter();
  const [acabou, setAcabou] = useState(false);
  useEffect(() => {
    let vivo = true;
    let ocupado = false;
    const olhar = async () => {
      if (document.hidden || ocupado) return;
      ocupado = true;
      const r = await pixEntrou(id).catch(() => "aberta" as const);
      ocupado = false;
      if (!vivo) return;
      if (r === "paga") router.replace("/painel/plano?volta=pix");
      if (r === "acabou") setAcabou(true);
    };
    const relogio = setInterval(olhar, 5000);
    document.addEventListener("visibilitychange", olhar);
    return () => { vivo = false; clearInterval(relogio); document.removeEventListener("visibilitychange", olhar); };
  }, [id, router]);
  return (
    <div className="flex flex-col items-start gap-2">
      <p role="status" className="flex items-center gap-2 font-semibold text-restinga">
        {acabou ? "Este código venceu." : <><LoaderCircle aria-hidden className="size-5 shrink-0 animate-spin motion-reduce:animate-none" /> Esperando o pagamento. Esta tela muda sozinha.</>}
      </p>
      <form action={desistirDoPix}><Botao type="submit" variante="texto" className="px-0! underline">{acabou ? "Criar outro código" : "Pagar de outra forma"}</Botao></form>
    </div>
  );
}
