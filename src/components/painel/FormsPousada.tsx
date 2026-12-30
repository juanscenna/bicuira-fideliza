"use client";

// Formulários do cartão de pousada. Ficam aqui (componentes do navegador) porque o FormAcao recebe
// uma função como children, e uma página do servidor não pode passar funções para o navegador.
import type { EstadoForm } from "@/app/admin/acoes";
import { FormAcao } from "@/components/ui/FormAcao";
import { Campo } from "@/components/ui/Campo";
import { Botao } from "@/components/ui/Botao";

type Acao = (anterior: EstadoForm, form: FormData) => Promise<EstadoForm>;

export function NovaPousada({ acao }: { acao: Acao }) {
  return (
    <FormAcao acao={acao} className="rounded-2xl bg-white p-5">
      {(estado, enviando) => (
        <>
          <Campo id="nome" name="nome" rotulo="Nome da pousada" required maxLength={80} erro={estado.erros?.nome} />
          <Campo
            id="percentual"
            name="percentual"
            rotulo="Cashback (%)"
            inputMode="decimal"
            placeholder="10"
            required
            ajuda="Percentual sobre o gasto dos hóspedes. Ex.: 10 = R$ 100 de cashback a cada R$ 1.000."
            erro={estado.erros?.percentual}
          />
          <Campo id="contato" name="contato" rotulo="Responsável e WhatsApp (opcional)" maxLength={120} ajuda="Só para o café saber com quem falar." />
          <Botao type="submit" disabled={enviando} className="self-start">
            {enviando ? "Criando…" : "Criar cartão da pousada"}
          </Botao>
        </>
      )}
    </FormAcao>
  );
}

export function LancarGasto({ acao, focar = false }: { acao: Acao; focar?: boolean }) {
  return (
    <FormAcao acao={acao} className="rounded-2xl bg-white p-5">
      {(estado, enviando) => (
        <>
          <Campo
            id="valor"
            name="valor"
            rotulo="Valor gasto (R$)"
            inputMode="decimal"
            placeholder="0,00"
            required
            autoComplete="off"
            autoFocus={focar}
            erro={estado.erros?.valor}
          />
          <Campo id="descricao" name="descricao" rotulo="Observação (opcional)" maxLength={200} ajuda="Ex.: nome do hóspede ou quarto." />
          <Botao type="submit" grande disabled={enviando}>
            {enviando ? "Lançando…" : "Lançar gasto"}
          </Botao>
        </>
      )}
    </FormAcao>
  );
}

export function EditarPousada({
  acao,
  inicial,
}: {
  acao: Acao;
  inicial: { nome: string; percentual: string; contato: string; ativo: boolean };
}) {
  return (
    <FormAcao acao={acao} className="rounded-2xl bg-white p-5">
      {(estado, enviando) => (
        <>
          <Campo id="nome" name="nome" rotulo="Nome da pousada" defaultValue={inicial.nome} required maxLength={80} erro={estado.erros?.nome} />
          <Campo
            id="percentual"
            name="percentual"
            rotulo="Cashback (%)"
            inputMode="decimal"
            defaultValue={inicial.percentual}
            required
            ajuda="Vale para os meses ainda não pagos."
            erro={estado.erros?.percentual}
          />
          <Campo id="contato" name="contato" rotulo="Responsável e WhatsApp (opcional)" defaultValue={inicial.contato} maxLength={120} />
          <label className="flex min-h-12 items-center gap-3 font-semibold">
            <input type="checkbox" name="ativo" defaultChecked={inicial.ativo} className="size-6 shrink-0 accent-restinga" />
            <span>
              Pousada ativa
              <span className="block text-sm font-normal text-carvao/80">Desativada, não recebe lançamentos. O histórico continua.</span>
            </span>
          </label>
          <Botao type="submit" variante="secundario" disabled={enviando} className="self-start">
            {enviando ? "Salvando…" : "Salvar"}
          </Botao>
        </>
      )}
    </FormAcao>
  );
}
