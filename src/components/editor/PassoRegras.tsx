import { useState } from "react";
import { Check, Lock, Minus, Plus, Trash2 } from "lucide-react";
import { Botao } from "@/components/ui/Botao";
import { Campo } from "@/components/ui/Campo";
import { linkWhatsApp } from "@/components/vendas/conteudo";
import { formatarReais, lerReais } from "@/lib/dominio/dinheiro";
import { selaPorEstadia } from "@/lib/dominio/negocio";
import { META_MAX, PREMIOS_POR_PLANO, type ErrosRegras, type PremioRegra, type RegraSelos, type Regras } from "@/lib/dominio/regras";
import type { PlanoSaas } from "@/temas/editavel/visual";
import { Cadeado, OPCAO, TITULO } from "./pecas";

const MODOS = [
  { id: "selos", nome: "Selos", descricao: "Cada visita é um selo. Completou, ganhou." },
  { id: "pontos", nome: "Pontos", descricao: "Cada real vira ponto. O cliente troca por prêmios." },
] as const;

/** Passo 3: como o cliente junta e o que ele ganha. */
export function PassoRegras({ regras: r, plano, casa, trava, avisoRegraAntiga, erros, mudar }: {
  regras: Regras;
  plano: PlanoSaas | null;
  casa: string;
  /** modelo que não pode mais mudar por aqui (já tem clientes); null = livre */
  trava: Regras["modelo"] | null;
  avisoRegraAntiga: boolean;
  erros: ErrosRegras;
  mudar: (parte: Partial<Regras>) => void;
}) {
  const porEstadia = selaPorEstadia(r.tipo_negocio);
  const pontos = r.modelo === "pontos";
  const separarPreso = plano === "gratis" || plano === "essencial";
  return (
    <>
      <fieldset>
        <legend className={`mb-3 ${TITULO}`}>Como o cliente junta</legend>
        <div className="grid grid-cols-2 gap-3">
          {MODOS.map((m) => {
            const preso = trava !== null && trava !== m.id;
            return (
              <label key={m.id} className={`${OPCAO} flex-col p-3 ${preso ? "!cursor-not-allowed bg-white/60" : ""}`}>
                <input
                  type="radio"
                  name="modo"
                  className="sr-only"
                  checked={r.modelo === m.id}
                  disabled={preso}
                  onChange={() => mudar({ modelo: m.id, ...(m.id === "pontos" && !r.premios.length ? { premios: [{ nome: r.geral.recompensa, pontos: 100 }] } : {}) })}
                />
                <span className="flex items-center justify-between font-semibold text-restinga">
                  {m.nome}
                  {preso ? <Lock aria-hidden className="size-4" /> : r.modelo === m.id ? <Check aria-hidden className="size-5" strokeWidth={3} /> : null}
                </span>
                <span className="text-sm leading-snug text-carvao/80">{m.descricao}</span>
              </label>
            );
          })}
        </div>
        {trava ? (
          <p className="mt-2 text-sm text-carvao/80">
            Seu cartão já tem clientes. Para trocar entre selos e pontos,{" "}
            <a href={linkWhatsApp(`Olá! Quero trocar entre selos e pontos no cartão da ${casa}.`)} target="_blank" rel="noreferrer" className="font-semibold text-restinga underline underline-offset-4">
              fale com a gente
            </a>
            .
          </p>
        ) : null}
      </fieldset>

      {pontos ? (
        <Pontos r={r} plano={plano} erros={erros} mudar={mudar} />
      ) : (
        <>
          <Selos titulo={r.separado ? "Morador" : "O prêmio"} id="geral" regra={r.geral} erros={{ meta: erros.meta, recompensa: erros.recompensa }} mudar={(geral) => mudar({ geral })} />
          {r.separado ? (
            <Selos titulo="Turista" id="turista" regra={r.turista} erros={{ meta: erros.turista_meta, recompensa: erros.turista_recompensa }} mudar={(turista) => mudar({ turista })} />
          ) : null}
        </>
      )}

      {porEstadia ? (
        <p className="rounded-2xl bg-white p-4">Na pousada, cada hospedagem conta como uma visita. Não precisa de gasto mínimo.</p>
      ) : (
        <Reais
          rotulo={pontos ? "Gasto mínimo para ganhar pontos" : "Gasto mínimo para ganhar 1 selo"}
          ajuda="Deixe 0 para valer em toda visita. Uma mudança aqui vale para todos, na hora."
          centavos={r.gasto_minimo_centavos}
          erro={erros.gasto_minimo}
          mudar={(gasto_minimo_centavos) => mudar({ gasto_minimo_centavos })}
        />
      )}

      {porEstadia ? null : (
        <div>
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5 size-6 shrink-0 accent-restinga"
              checked={r.separado}
              // ao separar, o turista começa com a regra que já valia para todos
              onChange={(e) => mudar({ separado: e.target.checked, ...(e.target.checked ? { turista: r.geral } : {}) })}
            />
            <span>
              <span className="block font-semibold text-restinga">Separar morador e turista</span>
              <span className="block text-sm text-carvao/80">
                {pontos ? "O cliente responde no cadastro. Os prêmios são os mesmos; os avisos podem ser diferentes." : "O cliente responde no cadastro e cada um tem a sua meta e o seu prêmio."}
              </span>
            </span>
          </label>
          {separarPreso ? <Cadeado plano="profissional" /> : null}
        </div>
      )}

      {avisoRegraAntiga ? (
        <p className="rounded-2xl border-2 border-restinga/20 bg-white p-4">
          {pontos
            ? "Prêmio novo ou mais barato vale na hora. Prêmio mais caro ou retirado só muda 30 dias depois, com aviso no cartão."
            : "Quem já tem selos termina o cartão na regra antiga. A nova vale no próximo cartão de cada cliente."}
        </p>
      ) : null}
    </>
  );
}

function Selos({ titulo, id, regra, erros, mudar }: { titulo: string; id: string; regra: RegraSelos; erros: { meta?: string; recompensa?: string }; mudar: (r: RegraSelos) => void }) {
  const meta = regra.meta ?? 10;
  const passo = (n: number) => mudar({ ...regra, meta: Math.min(Math.max(meta + n, 2), META_MAX) });
  const botao = "grid size-12 cursor-pointer place-items-center rounded-xl border-2 border-restinga text-restinga toque disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <section className="flex flex-col gap-4" aria-labelledby={`titulo-${id}`}>
      <h2 id={`titulo-${id}`} className={TITULO}>{titulo}</h2>
      <div role="group" aria-label="Selos para ganhar o prêmio">
        <p className="mb-1.5 font-semibold text-restinga">Selos para ganhar</p>
        <div className="flex items-center gap-4">
          <button type="button" aria-label="Um selo a menos" disabled={meta <= 2} onClick={() => passo(-1)} className={botao}>
            <Minus aria-hidden className="size-5" />
          </button>
          <output aria-live="polite" className="min-w-12 text-center font-display text-4xl leading-none tabular-nums text-restinga">{meta}</output>
          <button type="button" aria-label="Um selo a mais" disabled={meta >= META_MAX} onClick={() => passo(1)} className={botao}>
            <Plus aria-hidden className="size-5" />
          </button>
        </div>
        {erros.meta ? <p role="alert" className="mt-1 text-sm font-medium">{erros.meta}</p> : null}
      </div>
      <Campo
        id={`recompensa-${id}`}
        rotulo="O que o cliente ganha"
        ajuda="Aparece no cartão. Ex.: 1 sobremesa."
        maxLength={60}
        value={regra.recompensa}
        erro={erros.recompensa}
        onChange={(e) => mudar({ ...regra, recompensa: e.target.value })}
      />
    </section>
  );
}

function Pontos({ r, plano, erros, mudar }: { r: Regras; plano: PlanoSaas | null; erros: ErrosRegras; mudar: (parte: Partial<Regras>) => void }) {
  const limite = plano ? PREMIOS_POR_PLANO[plano] : 30;
  const mudarPremio = (i: number, parte: Partial<PremioRegra>) => mudar({ premios: r.premios.map((p, j) => (j === i ? { ...p, ...parte } : p)) });
  const maior = Math.max(0, ...r.premios.map((p) => p.pontos ?? 0));
  return (
    <>
      <Campo
        id="pontos-por-real"
        rotulo="Pontos a cada R$ 1"
        inputMode="numeric"
        maxLength={3}
        ajuda={`Uma conta de R$ 50 dá ${(50 * (r.pontos_por_real ?? 0)).toLocaleString("pt-BR")} pontos.`}
        value={r.pontos_por_real ?? ""}
        erro={erros.pontos_por_real}
        onChange={(e) => mudar({ pontos_por_real: inteiro(e.target.value) })}
      />
      <section className="flex flex-col gap-3" aria-labelledby="titulo-premios">
        <h2 id="titulo-premios" className={TITULO}>Prêmios</h2>
        <ol className="flex flex-col gap-3">
          {r.premios.map((p, i) => (
            <li key={p.id ?? `novo-${i}`} className="flex flex-col gap-3 rounded-2xl bg-white p-3">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Campo id={`premio-${i}`} rotulo={`Prêmio ${i + 1}`} className="w-full" maxLength={60} value={p.nome} placeholder="Ex.: 1 refrigerante" onChange={(e) => mudarPremio(i, { nome: e.target.value })} />
                </div>
                {r.premios.length > 1 ? (
                  <button type="button" aria-label={`Tirar ${p.nome || `prêmio ${i + 1}`}`} onClick={() => mudar({ premios: r.premios.filter((_, j) => j !== i) })} className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl text-restinga">
                    <Trash2 aria-hidden className="size-5" />
                  </button>
                ) : null}
              </div>
              <Campo
                id={`premio-pontos-${i}`}
                rotulo="Quantos pontos"
                inputMode="numeric"
                maxLength={7}
                value={p.pontos ?? ""}
                ajuda={p.pontos && r.pontos_por_real ? `O cliente chega aqui com ${formatarReais(Math.ceil(p.pontos / r.pontos_por_real) * 100)} em compras.` : undefined}
                onChange={(e) => mudarPremio(i, { pontos: inteiro(e.target.value) })}
              />
              {i >= limite ? <Cadeado plano={i < PREMIOS_POR_PLANO.essencial ? "essencial" : "profissional"} /> : null}
            </li>
          ))}
        </ol>
        {erros.premios ? <p role="alert" className="font-medium">{erros.premios}</p> : null}
        {r.premios.length < 30 ? (
          <Botao type="button" variante="secundario" className="self-start" onClick={() => mudar({ premios: [...r.premios, { nome: "", pontos: maior + 100 }] })}>
            <Plus aria-hidden className="size-5" /> Outro prêmio
          </Botao>
        ) : null}
        {r.premios.length >= limite && plano && plano !== "profissional" ? <Cadeado plano={limite < PREMIOS_POR_PLANO.essencial ? "essencial" : "profissional"} /> : null}
      </section>
    </>
  );
}

/** Valor em reais: guarda o texto enquanto a pessoa digita. */
function Reais({ rotulo, ajuda, centavos, erro, mudar }: { rotulo: string; ajuda: string; centavos: number | null; erro?: string; mudar: (centavos: number | null) => void }) {
  const [texto, setTexto] = useState(centavos === null ? "" : (centavos / 100).toFixed(2).replace(".", ","));
  return (
    <Campo
      id="gasto-minimo"
      rotulo={`${rotulo} (R$)`}
      inputMode="decimal"
      ajuda={ajuda}
      value={texto}
      erro={erro}
      onChange={(e) => {
        setTexto(e.target.value);
        mudar(lerReais(e.target.value));
      }}
    />
  );
}

const inteiro = (texto: string) => {
  const n = texto.replace(/\D/g, "");
  return n ? Number(n) : null;
};
