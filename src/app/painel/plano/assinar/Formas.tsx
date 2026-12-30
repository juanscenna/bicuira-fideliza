"use client";

import { useState } from "react";
import { CreditCard, QrCode } from "lucide-react";
import { Botao } from "@/components/ui/Botao";
import { Campo } from "@/components/ui/Campo";
import { FormAcao } from "@/components/ui/FormAcao";
import type { PlanoPago } from "@/lib/dominio/planos";
import { assinar } from "../acoes";

const CAIXA = "flex flex-col gap-4 rounded-2xl bg-white p-5";
const TITULO = "flex items-center gap-3 font-display text-2xl text-restinga";

export function FormaDePagar({ plano, email, cobraEm, soCartao }: { plano: PlanoPago; email: string; cobraEm: string | null; soCartao: boolean }) {
  const [pagador, setPagador] = useState(email);
  return (
    <>
      <section className={CAIXA}>
        <h2 className={TITULO}><CreditCard aria-hidden className="size-7 shrink-0" /> Cartão</h2>
        <p>{cobraEm ? `Cobra sozinho todo mês, a partir de ${cobraEm}. Hoje você não paga nada.` : "Cobra sozinho todo mês, a partir de hoje."}</p>
        <FormAcao acao={assinar.bind(null, plano, "cartao")}>
          {(estado, enviando) => (
            <>
              <Campo id="email" name="email" type="email" inputMode="email" autoComplete="email" required rotulo="E-mail no Mercado Pago" ajuda="Use este mesmo e-mail na hora de pagar. Com outro, o pagamento é recusado." value={pagador} onChange={(e) => setPagador(e.target.value)} erro={estado.erros?.email} />
              <Botao type="submit" grande disabled={enviando}>{enviando ? "Abrindo o Mercado Pago…" : "Usar cartão"}</Botao>
            </>
          )}
        </FormAcao>
      </section>
      {soCartao ? null : (
        <section className={CAIXA}>
          <h2 className={TITULO}><QrCode aria-hidden className="size-7 shrink-0" /> Pix</h2>
          <p>{cobraEm ? `Você paga um mês agora, e ele começa a contar em ${cobraEm}.` : "Você paga um mês agora."} Todo mês avisamos antes de vencer, e você paga o novo código.</p>
          <FormAcao acao={assinar.bind(null, plano, "pix")}>
            {(_, enviando) => <Botao type="submit" grande variante="secundario" disabled={enviando}>{enviando ? "Criando o Pix…" : "Pagar com Pix"}</Botao>}
          </FormAcao>
        </section>
      )}
    </>
  );
}
