"use client";

import { startTransition, useActionState, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { Botao } from "@/components/ui/Botao";
import { Campo } from "@/components/ui/Campo";
import { formatarPercentual } from "@/lib/dominio/dinheiro";
import { gerarSlug, MODELOS, type DadosEstabelecimento, type Modelo, type PremioForm } from "@/lib/dominio/estabelecimento";
import { PADRAO_POR_NEGOCIO, selaPorEstadia, TIPOS_NEGOCIO, type TipoNegocio } from "@/lib/dominio/negocio";
import type { EstadoForm } from "@/app/admin/acoes";

type Props = {
  acao: (anterior: EstadoForm, form: FormData) => Promise<EstadoForm>;
  inicial: DadosEstabelecimento;
  novo: boolean;
  urlBase: string;
};

function centavosParaTexto(c: number) {
  return (c / 100).toFixed(2).replace(".", ",");
}

export function FormEstabelecimento({ acao, inicial, novo, urlBase }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const erros = estado.erros ?? {};

  const [nome, setNome] = useState(inicial.nome);
  const [slug, setSlug] = useState(inicial.slug);
  const [slugEditado, setSlugEditado] = useState(!novo);
  const [morador, setMorador] = useState(inicial.morador);
  const [turista, setTurista] = useState(inicial.turista);
  const [semLimite, setSemLimite] = useState(inicial.dias_inatividade === null);
  const [tipo, setTipo] = useState<TipoNegocio>(inicial.tipo_negocio);
  // ao criar, cada tipo já vem com uma configuração básica (dá para ajustar tudo)
  const [padrao, setPadrao] = useState({ gasto: inicial.gasto_minimo_centavos, dias: inicial.dias_inatividade });
  const porEstadia = selaPorEstadia(tipo);
  const [modelo, setModelo] = useState<Modelo>(inicial.modelo);
  const [premios, setPremios] = useState<PremioForm[]>(
    inicial.premios.length ? inicial.premios : [{ nome: "", pontos: 100, ativo: true }],
  );
  const pontos = modelo === "pontos";

  function escolherTipo(novoTipo: TipoNegocio) {
    setTipo(novoTipo);
    if (!novo) return;
    const p = PADRAO_POR_NEGOCIO[novoTipo];
    setMorador(p.morador);
    setTurista(p.turista);
    setSemLimite(p.dias_inatividade === null);
    setPadrao({ gasto: p.gasto_minimo_centavos, dias: p.dias_inatividade });
  }

  return (
    <form
      // envio manual: evita que o React limpe os campos quando a validação devolve erros
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => enviar(dados));
      }}
      className="flex max-w-3xl flex-col gap-8"
    >
      <div className="flex flex-col gap-8">
        <Secao titulo="Informações básicas" descricao="O visual do cartão é montado em “Montar o cartão”, fora deste formulário.">
          <Campo
            id="nome"
            name="nome"
            rotulo="Nome do estabelecimento"
            required
            value={nome}
            erro={erros.nome}
            onChange={(e) => {
              setNome(e.target.value);
              if (!slugEditado) setSlug(gerarSlug(e.target.value));
            }}
          />
          <Campo
            id="slug"
            name="slug"
            rotulo="Endereço da página"
            required
            value={slug}
            erro={erros.slug}
            ajuda={`${urlBase}/${slug || "…"}${novo ? "" : " · Mudar o endereço invalida os QR Codes já impressos."}`}
            onChange={(e) => {
              setSlugEditado(true);
              setSlug(e.target.value.toLowerCase());
            }}
            autoCapitalize="off"
            spellCheck={false}
          />
        </Secao>

        <Secao
          titulo="Tipo de negócio"
          descricao={novo ? "Define a configuração inicial e a linguagem do painel do dono." : "Define a linguagem do painel do dono. Mudar aqui não altera as regras abaixo."}
        >
          {erros.tipo_negocio ? <Aviso>{erros.tipo_negocio}</Aviso> : null}
          <div role="radiogroup" aria-label="Tipo de negócio" className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(TIPOS_NEGOCIO) as TipoNegocio[]).map((t) => (
              <label
                key={t}
                className={`flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border-2 bg-white px-4 py-2 ${tipo === t ? "border-restinga" : "border-restinga/20"}`}
              >
                <span className="flex items-center gap-3 text-lg font-semibold">
                  <input type="radio" name="tipo_negocio" value={t} checked={tipo === t} onChange={() => escolherTipo(t)} className="size-5 accent-restinga" />
                  {TIPOS_NEGOCIO[t]}
                </span>
                <span className="pl-8 text-sm text-carvao/80">{selaPorEstadia(t) ? "1 selo por estadia" : "Selo por gasto mínimo"}</span>
              </label>
            ))}
          </div>
        </Secao>

        <Secao
          titulo="Modelo de fidelidade"
          descricao="Um modelo por estabelecimento. Selos: cartão com N selos e uma recompensa. Pontos: cada real vira ponto e o cliente troca por prêmios de uma escada."
        >
          {erros.modelo ? <Aviso>{erros.modelo}</Aviso> : null}
          <div role="radiogroup" aria-label="Modelo de fidelidade" className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(MODELOS) as Modelo[]).map((m) => (
              <label
                key={m}
                className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 bg-white px-4 py-2 text-lg font-semibold ${modelo === m ? "border-restinga" : "border-restinga/20"}`}
              >
                <input type="radio" name="modelo" value={m} checked={modelo === m} onChange={() => setModelo(m)} className="size-5 accent-restinga" />
                {MODELOS[m]}
              </label>
            ))}
          </div>
          {!novo && modelo !== inicial.modelo ? (
            <Aviso>
              Trocar o modelo com clientes cadastrados: o cartão de todos passa a mostrar o novo modelo. {modelo === "pontos" ? "Os selos atuais ficam guardados, mas param de aparecer; os pontos começam do zero." : "Os pontos ficam guardados, mas param de aparecer."}
            </Aviso>
          ) : null}
          {pontos ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  id="pontos_por_real"
                  name="pontos_por_real"
                  rotulo="Pontos por R$ 1"
                  inputMode="numeric"
                  defaultValue={inicial.pontos_por_real}
                  ajuda="Centavos são arredondados para baixo: R$ 42,90 = 42 pontos (com 1 por real)."
                  erro={erros.pontos_por_real}
                />
                <Campo
                  id="valor_alerta"
                  name="valor_alerta"
                  rotulo="Confirmar no caixa a partir de (R$)"
                  inputMode="decimal"
                  defaultValue={centavosParaTexto(inicial.valor_alerta_centavos)}
                  ajuda="Evita um zero a mais (R$ 420 em vez de R$ 42)."
                  erro={erros.valor_alerta}
                />
                <Campo
                  id="percentual_consumo"
                  name="percentual_consumo"
                  rotulo="Percentual da Bicuíra sobre o consumo (%)"
                  inputMode="decimal"
                  defaultValue={formatarPercentual(inicial.percentual_consumo).replace("%", "")}
                  ajuda="Ex.: 1,5. O dono vê o consumo do mês e este percentual em Métricas."
                  erro={erros.percentual_consumo}
                />
              </div>
              <EditorPremios premios={premios} onChange={setPremios} erro={erros.premios} />
            </>
          ) : null}
        </Secao>

        <Secao titulo="Planos e regras" descricao="Meta ou recompensa nova vale no próximo cartão: quem já está juntando termina na antiga.">
          {erros.planos ? <Aviso>{erros.planos}</Aviso> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <EditorPlano tipo="morador" titulo="Moradores" plano={morador} onChange={setMorador} erros={erros} soAtivo={pontos} />
            <EditorPlano tipo="turista" titulo={porEstadia ? "Hóspedes" : "Turistas"} plano={turista} onChange={setTurista} erros={erros} soAtivo={pontos} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {porEstadia ? (
              <p className="self-end rounded-xl bg-white px-4 py-3 text-sm">
                <strong>1 selo por estadia</strong>, sem gasto mínimo. O valor é opcional e serve para as métricas.
              </p>
            ) : (
              <Campo
                key={`gasto-${padrao.gasto}`}
                id="gasto_minimo"
                name="gasto_minimo"
                rotulo={pontos ? "Gasto mínimo para ganhar pontos (R$)" : "Gasto mínimo por visita (R$)"}
                inputMode="decimal"
                defaultValue={centavosParaTexto(padrao.gasto)}
                erro={erros.gasto_minimo}
              />
            )}
            <div className="flex flex-col gap-2">
              <Campo
                id="dias_inatividade"
                name="dias_inatividade"
                rotulo="Inativo após (dias)"
                inputMode="numeric"
                key={`dias-${padrao.dias}`}
                defaultValue={padrao.dias ?? ""}
                disabled={semLimite}
                ajuda={semLimite ? "Ninguém vira inativo e o aviso “Sentimos sua falta” não sai." : `Os ${pontos ? "pontos" : "selos"} nunca vencem; isto só marca o cliente como inativo.`}
                erro={erros.dias_inatividade}
              />
              <label className="flex min-h-11 items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  name="inatividade_sem_limite"
                  checked={semLimite}
                  onChange={(e) => setSemLimite(e.target.checked)}
                  className="size-5 accent-restinga"
                />
                Sem limite
              </label>
            </div>
            <Campo
              id="max_personalizadas_semana"
              name="max_personalizadas_semana"
              rotulo="Mensagens por cliente/semana"
              inputMode="numeric"
              defaultValue={inicial.max_personalizadas_semana}
              erro={erros.max_personalizadas_semana}
            />
          </div>
        </Secao>

        <Secao
          titulo="Cartões de pousada"
          descricao="Pousadas parceiras recebem cashback sobre o que os hóspedes gastam aqui. O próprio dono cria os cartões em Painel → Pousadas. Ligado por padrão; desligue se não fizer sentido para este estabelecimento."
        >
          <label className="flex min-h-12 items-center gap-3 rounded-xl bg-white px-4 font-semibold">
            <input type="checkbox" name="parceiros_ativo" defaultChecked={inicial.parceiros_ativo} className="size-5 accent-restinga" />
            Ligar cartões de pousada
          </label>
        </Secao>

        <Secao titulo="Privacidade (LGPD)">
          <Campo
            id="contato_privacidade"
            name="contato_privacidade"
            rotulo="Contato para pedidos sobre dados pessoais (obrigatório)"
            ajuda="E-mail ou telefone do estabelecimento. Aparece na política de privacidade."
            defaultValue={inicial.contato_privacidade ?? ""}
            erro={erros.contato_privacidade}
          />
        </Secao>

        <Secao titulo="Status e cobrança" descricao="A cobrança acontece fora do sistema; estes campos são só para controle.">
          <label className="flex min-h-12 items-center gap-3 rounded-xl bg-white px-4 font-semibold">
            <input type="checkbox" name="ativo" defaultChecked={inicial.ativo} className="size-5 accent-restinga" />
            Estabelecimento ativo (desligado: a página pública mostra um aviso e o painel fica pausado)
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo id="cobranca_plano" name="cobranca_plano" rotulo="Plano contratado" defaultValue={inicial.cobranca_plano ?? ""} />
            <Campo id="cobranca_status" name="cobranca_status" rotulo="Status do pagamento" defaultValue={inicial.cobranca_status ?? ""} />
            <Campo id="cobranca_vencimento" name="cobranca_vencimento" type="date" rotulo="Vencimento" defaultValue={inicial.cobranca_vencimento ?? ""} />
          </div>
        </Secao>

        <div className="sticky bottom-[var(--barra)] z-10 flex flex-col gap-3 rounded-2xl bg-areia/95 py-3 md:bottom-0">
          {estado.mensagem ? (
            <p role="status" className={`flex items-center gap-2 rounded-xl px-4 py-3 font-medium ${estado.ok ? "bg-lima" : "border-2 border-sol bg-white"}`}>
              {estado.ok ? <CheckCircle2 aria-hidden className="size-5 shrink-0" /> : <AlertTriangle aria-hidden className="size-5 shrink-0 text-sol" />}
              {estado.mensagem}
            </p>
          ) : null}
          <Botao type="submit" grande disabled={enviando}>
            {enviando ? "Salvando…" : novo ? "Criar estabelecimento" : "Salvar alterações"}
          </Botao>
        </div>
      </div>

    </form>
  );
}

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-1 font-display text-2xl text-restinga">{titulo}</legend>
      {descricao ? <p className="-mt-2 text-carvao/80">{descricao}</p> : null}
      {children}
    </fieldset>
  );
}

function Aviso({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-xl border-2 border-sol bg-white px-4 py-3 text-sm font-medium">
      <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-sol" />
      {children}
    </p>
  );
}

function EditorPlano({
  tipo,
  titulo,
  plano,
  onChange,
  erros,
  soAtivo = false,
}: {
  tipo: "morador" | "turista";
  titulo: string;
  plano: DadosEstabelecimento["morador"];
  onChange: (p: DadosEstabelecimento["morador"]) => void;
  erros: Partial<Record<string, string>>;
  /** modelo pontos: só liga/desliga o plano (carimbos e recompensa ficam guardados para o modelo selos) */
  soAtivo?: boolean;
}) {
  if (soAtivo)
    return (
      <div className={`flex flex-col gap-1 rounded-2xl bg-white p-4 ${plano.ativo ? "" : "opacity-70"}`}>
        <label className="flex min-h-11 items-center gap-3 text-lg font-semibold">
          <input
            type="checkbox"
            name={`${tipo}_ativo`}
            checked={plano.ativo}
            onChange={(e) => onChange({ ...plano, ativo: e.target.checked })}
            className="size-5 accent-restinga"
          />
          {titulo}
        </label>
        <p className="text-sm text-carvao/80">Mesma escada de prêmios para todos.</p>
        <input type="hidden" name={`${tipo}_meta`} value={Number.isNaN(plano.carimbos_meta) ? "" : String(plano.carimbos_meta)} />
        <input type="hidden" name={`${tipo}_recompensa`} value={plano.recompensa_texto} />
      </div>
    );
  return (
    <div className={`flex flex-col gap-3 rounded-2xl bg-white p-4 ${plano.ativo ? "" : "opacity-70"}`}>
      <label className="flex min-h-11 items-center gap-3 text-lg font-semibold">
        <input
          type="checkbox"
          name={`${tipo}_ativo`}
          checked={plano.ativo}
          onChange={(e) => onChange({ ...plano, ativo: e.target.checked })}
          className="size-5 accent-restinga"
        />
        {titulo}
      </label>
      <Campo
        id={`${tipo}_meta`}
        name={`${tipo}_meta`}
        rotulo="Selos para a recompensa"
        inputMode="numeric"
        value={Number.isNaN(plano.carimbos_meta) ? "" : String(plano.carimbos_meta)}
        onChange={(e) => onChange({ ...plano, carimbos_meta: e.target.value === "" ? NaN : Number(e.target.value.replace(/\D/g, "")) })}
        erro={erros[`${tipo}_meta`]}
      />
      <Campo
        id={`${tipo}_recompensa`}
        name={`${tipo}_recompensa`}
        rotulo="Recompensa"
        value={plano.recompensa_texto}
        maxLength={60}
        onChange={(e) => onChange({ ...plano, recompensa_texto: e.target.value })}
        erro={erros[`${tipo}_recompensa`]}
      />
    </div>
  );
}

/** Escada de prêmios: nome + custo em pontos. Vai para o servidor como JSON. */
function EditorPremios({ premios, onChange, erro }: { premios: PremioForm[]; onChange: (p: PremioForm[]) => void; erro?: string }) {
  const mudar = (i: number, p: Partial<PremioForm>) => onChange(premios.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-4">
      <input type="hidden" name="premios" value={JSON.stringify(premios)} />
      <p className="text-lg font-semibold">Escada de prêmios</p>
      <p className="-mt-2 text-sm text-carvao/80">
        Cada degrau vale mais que o anterior e o prêmio grande precisa compensar a espera. Conta para o dono: custo do prêmio ÷ pontos
        (alvo de 3% a 5%).
      </p>
      {erro ? <Aviso>{erro}</Aviso> : null}
      <ol className="flex flex-col gap-3">
        {premios.map((p, i) => (
          <li key={p.id ?? `novo-${i}`} className={`grid gap-2 sm:grid-cols-[1fr_9rem_auto_auto] sm:items-end ${p.ativo ? "" : "opacity-70"}`}>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Prêmio</span>
              <input
                value={p.nome}
                maxLength={60}
                placeholder="Ex.: 1 refrigerante"
                onChange={(e) => mudar(i, { nome: e.target.value })}
                className="min-h-12 rounded-xl border-2 border-restinga/30 px-3"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Pontos</span>
              <input
                value={Number.isNaN(p.pontos) ? "" : String(p.pontos)}
                inputMode="numeric"
                onChange={(e) => mudar(i, { pontos: e.target.value === "" ? NaN : Number(e.target.value.replace(/\D/g, "")) })}
                className="min-h-12 rounded-xl border-2 border-restinga/30 px-3 tabular-nums"
              />
            </label>
            <label className="flex min-h-12 items-center gap-2 font-semibold">
              <input type="checkbox" checked={p.ativo} onChange={(e) => mudar(i, { ativo: e.target.checked })} className="size-5 accent-restinga" />
              Ativo
            </label>
            <button
              type="button"
              onClick={() => onChange(premios.filter((_, j) => j !== i))}
              aria-label={`Remover ${p.nome || "prêmio"}`}
              className="flex size-12 items-center justify-center rounded-xl text-restinga hover:bg-restinga/10"
            >
              <Trash2 aria-hidden className="size-5" />
            </button>
          </li>
        ))}
      </ol>
      <Botao
        type="button"
        variante="secundario"
        className="self-start"
        onClick={() => onChange([...premios, { nome: "", pontos: (premios.at(-1)?.pontos || 0) + 100, ativo: true }])}
      >
        <Plus aria-hidden className="size-5" /> Adicionar prêmio
      </Botao>
    </div>
  );
}
