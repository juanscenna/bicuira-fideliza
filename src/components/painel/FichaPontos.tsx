"use client";

// Ficha do cliente no modelo de pontos: registrar valor (gera pontos), trocar por prêmio
// (desconta e o resto continua), ajuste à mão com motivo, "Desfazer" e histórico.
import Link from "next/link";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { AlertTriangle, Check, CheckCircle2, Gift, Minus, Pencil, Plus, Trash2, Undo2, X } from "lucide-react";
import { useTermos } from "./Termos";
import { Dialogo } from "./FichaCliente";
import { Botao } from "@/components/ui/Botao";
import { formatarReais, lerReais } from "@/lib/dominio/dinheiro";
import { formatarDiaHora } from "@/lib/dominio/datas";
import { formatarPontos, pontosDaVisita, situacaoPontos, type Premio } from "@/lib/dominio/pontos";
import {
  ajustarPontos,
  desfazerEventoPontos,
  editarVisitaPontos,
  registrarVisitaPontos,
  removerVisitaPontos,
  resgatarPremio,
  trocarPlano,
  type Resultado,
} from "@/app/painel/acoes";

type Plano = "morador" | "turista";
const NOME_PLANO: Record<Plano, string> = { morador: "Morador", turista: "Turista" };

export type ItemHistoricoPontos =
  | {
      tipo: "visita";
      id: string;
      valor_centavos: number;
      descricao: string | null;
      pontos: number;
      criado_em: string;
      editado_em: string | null;
      desfeita_em: string | null;
    }
  | {
      tipo: "evento";
      tipo_evento: string;
      id: string;
      delta: number;
      saldo_apos: number;
      motivo: string | null;
      dados: Record<string, unknown>;
      criado_em: string;
    };

type Cliente = {
  id: string;
  nome: string;
  telefone: string;
  codigo: string;
  plano: Plano;
  saldo: number;
  totalVisitas: number;
  totalGasto: number;
};

export type RegrasPontos = { porReal: number; gastoMinimo: number; valorAlerta: number };

type Aviso = { texto: string; tipo: "ok" | "atencao"; desfazer?: () => Promise<Resultado> };

const TEMPO_DESFAZER_MS = 10_000;

export function FichaPontos({
  cliente,
  regras,
  premios,
  planos,
  historico,
  focarValor,
}: {
  cliente: Cliente;
  regras: RegrasPontos;
  premios: Premio[];
  planos: Plano[];
  historico: ItemHistoricoPontos[];
  focarValor: boolean;
}) {
  const { t, termos } = useTermos();
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [visitaFeita, setVisitaFeita] = useState<Aviso | null>(null);
  const [pendente, iniciar] = useTransition();
  const primeiroNome = cliente.nome.split(" ")[0];
  const situacao = situacaoPontos(cliente.saldo, premios);

  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(() => setAviso(null), aviso.desfazer ? TEMPO_DESFAZER_MS : 5000);
    return () => clearTimeout(id);
  }, [aviso]);

  function executar(acao: () => Promise<Resultado>, sucesso: (r: Extract<Resultado, { ok: true }>) => void) {
    iniciar(async () => {
      const r = await acao();
      if (r.ok) sucesso(r);
      else setAviso({ texto: r.erro, tipo: "atencao" });
    });
  }

  function desfazerAgora(fn: () => Promise<Resultado>) {
    setAviso(null);
    setVisitaFeita(null);
    executar(fn, (r) => setAviso({ texto: `Desfeito. ${primeiroNome} tem ${formatarPontos(r.estado.saldo ?? 0)}.`, tipo: "ok" }));
  }

  const outroPlano = planos.find((p) => p !== cliente.plano);

  return (
    <div className="flex flex-col gap-6">
      {/* Identificação */}
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl leading-tight break-words text-restinga sm:text-4xl">{cliente.nome}</h1>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
          <span className="font-mono font-semibold tracking-wider">{cliente.codigo}</span>
          <span aria-hidden className="text-carvao/40">·</span>
          <span>{cliente.telefone}</span>
          {termos.mostrarPlanos ? (
            <>
              <span aria-hidden className="text-carvao/40">·</span>
              <span className="font-semibold">{t(NOME_PLANO[cliente.plano])}</span>
              {outroPlano ? (
                <button
                  type="button"
                  disabled={pendente}
                  onClick={() =>
                    executar(() => trocarPlano(cliente.id, outroPlano), () =>
                      setAviso({ texto: `Plano trocado para ${t(NOME_PLANO[outroPlano])}. Os pontos continuam os mesmos.`, tipo: "ok" }),
                    )
                  }
                  className="min-h-11 rounded-lg px-1 text-base font-semibold text-restinga underline underline-offset-4"
                >
                  trocar para {t(NOME_PLANO[outroPlano])}
                </button>
              ) : null}
            </>
          ) : null}
        </p>
        <p className="text-sm text-carvao/80">
          {cliente.totalVisitas} {cliente.totalVisitas === 1 ? t("visita") : t("visitas")} · {formatarReais(cliente.totalGasto)} registrados
        </p>
      </header>

      {/* Saldo e escada */}
      <section aria-label="Pontos" className="flex flex-col gap-4 rounded-2xl bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p className="font-display text-5xl leading-none text-restinga tabular-nums">
            {cliente.saldo.toLocaleString("pt-BR")}
            <span className="text-3xl text-carvao/60"> pontos</span>
          </p>
          <p className="text-right font-semibold">
            {situacao.proximo
              ? `${situacao.proximo.faltam === 1 ? "Falta" : "Faltam"} ${situacao.proximo.faltam.toLocaleString("pt-BR")} para ${situacao.proximo.nome}`
              : premios.length
                ? "Todos os prêmios liberados"
                : "Nenhum prêmio cadastrado"}
          </p>
        </div>
        {situacao.proximo ? (
          <div aria-hidden className="h-3 overflow-hidden rounded-full bg-restinga/10">
            <div className="h-full rounded-full bg-restinga" style={{ width: `${Math.round(situacao.progresso * 100)}%` }} />
          </div>
        ) : null}
        <ul className="flex flex-col gap-2">
          {premios.map((p) => {
            const liberado = cliente.saldo >= p.pontos;
            return (
              <li key={p.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${liberado ? "bg-lima" : "bg-carvao/5"}`}>
                {liberado ? <Check aria-hidden className="size-5 shrink-0" strokeWidth={3} /> : <Gift aria-hidden className="size-5 shrink-0 text-restinga" />}
                <span className="flex-1 font-semibold">{p.nome}</span>
                <span className="tabular-nums">{p.pontos.toLocaleString("pt-BR")} pts</span>
                <span className="sr-only">{liberado ? "(liberado)" : "(ainda não)"}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Trocar por prêmio: só os que o saldo cobre */}
      {situacao.liberados.length ? (
        <TrocarPremio
          nome={cliente.nome}
          saldo={cliente.saldo}
          liberados={situacao.liberados}
          pendente={pendente}
          aoTrocar={(premio) =>
            executar(() => resgatarPremio(cliente.id, premio.id), (r) => {
              setVisitaFeita(null);
              setAviso({
                texto: `Prêmio entregue: ${r.estado.recompensa_entregue}. ${primeiroNome} ficou com ${formatarPontos(r.estado.saldo ?? 0)}.`,
                tipo: "ok",
                desfazer: () => desfazerEventoPontos(r.estado.evento_id!),
              });
            })
          }
        />
      ) : null}

      {/* Registrar visita (ou resultado da última) */}
      {visitaFeita ? (
        <section role="status" className={`flex flex-col gap-4 rounded-2xl p-5 ${visitaFeita.tipo === "ok" ? "bg-lima" : "border-2 border-sol bg-white"}`}>
          <p className="flex items-start gap-3 text-xl font-semibold">
            {visitaFeita.tipo === "ok" ? (
              <CheckCircle2 aria-hidden className="mt-0.5 size-7 shrink-0" />
            ) : (
              <AlertTriangle aria-hidden className="mt-0.5 size-7 shrink-0 text-sol" />
            )}
            {visitaFeita.texto}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/painel" className="inline-flex min-h-14 flex-1 items-center justify-center rounded-xl bg-restinga px-6 text-lg font-semibold text-areia">
              Próximo cliente
            </Link>
            {visitaFeita.desfazer ? (
              <Botao variante="secundario" grande disabled={pendente} onClick={() => desfazerAgora(visitaFeita.desfazer!)}>
                <Undo2 aria-hidden className="size-5" /> Desfazer
              </Botao>
            ) : null}
            <Botao variante="texto" onClick={() => setVisitaFeita(null)}>
              Registrar outra
            </Botao>
          </div>
        </section>
      ) : (
        <RegistrarValor
          saldo={cliente.saldo}
          regras={regras}
          focar={focarValor}
          pendente={pendente}
          aoRegistrar={(valor, descricao) =>
            executar(() => registrarVisitaPontos(cliente.id, valor, descricao), (r) => {
              const e = r.estado;
              const desfazer = () => removerVisitaPontos(e.visita_id!);
              if (e.pontos) {
                setVisitaFeita({
                  tipo: "ok",
                  desfazer,
                  texto:
                    t("Visita registrada") +
                    ` — +${formatarPontos(e.pontos)}. ${primeiroNome} agora tem ${formatarPontos(e.saldo ?? 0)}.` +
                    (e.completou ? ` Liberou: ${e.recompensa}!` : ""),
                });
              } else {
                setVisitaFeita({ tipo: "atencao", desfazer, texto: t(`Abaixo do mínimo de ${formatarReais(regras.gastoMinimo)} — visita registrada sem pontos.`) });
              }
            })
          }
        />
      )}

      {/* Ajuste manual */}
      <AjustePontos
        saldo={cliente.saldo}
        pendente={pendente}
        aoAjustar={(delta, motivo, limpar) =>
          executar(() => ajustarPontos(cliente.id, delta, motivo), (r) => {
            limpar();
            setAviso({
              texto: `${delta > 0 ? "+" : "−"}${formatarPontos(Math.abs(delta))}. ${primeiroNome} tem ${formatarPontos(r.estado.saldo ?? 0)}.`,
              tipo: "ok",
              desfazer: () => desfazerEventoPontos(r.estado.evento_id!),
            });
          })
        }
      />

      <Historico
        historico={historico}
        regras={regras}
        pendente={pendente}
        aoRemover={(visitaId, fechar) =>
          executar(() => removerVisitaPontos(visitaId), (r) => {
            fechar();
            const e = r.estado;
            setAviso({
              tipo: e.aviso ? "atencao" : "ok",
              texto:
                e.aviso === "pontos_usados"
                  ? t("Visita removida. Parte dos pontos já tinha sido trocada: saiu só o que restava.") + ` ${primeiroNome} tem ${formatarPontos(e.saldo ?? 0)}.`
                  : t("Visita removida.") + (e.delta ? ` ${formatarPontos(-e.delta)} retirados.` : ""),
            });
          })
        }
        aoEditar={(visitaId, valor, descricao, fechar) =>
          executar(() => editarVisitaPontos(visitaId, valor, descricao), (r) => {
            fechar();
            const e = r.estado;
            setAviso({
              tipo: e.aviso ? "atencao" : "ok",
              texto:
                e.aviso === "pontos_usados"
                  ? "Valor corrigido. Parte dos pontos já tinha sido trocada: saiu só o que restava."
                  : e.delta
                    ? `Valor corrigido: ${e.delta > 0 ? "+" : "−"}${formatarPontos(Math.abs(e.delta))}. ${primeiroNome} tem ${formatarPontos(e.saldo ?? 0)}.`
                    : t("Visita corrigida."),
            });
          })
        }
      />

      {/* Aviso flutuante com "Desfazer" */}
      {aviso ? (
        <div
          role="status"
          className={`fixed inset-x-3 bottom-[calc(1rem+var(--barra))] z-40 mx-auto flex max-w-lg items-center gap-3 rounded-2xl px-4 py-3 shadow-lg md:bottom-6 ${
            aviso.tipo === "ok" ? "bg-carvao text-areia" : "border-2 border-sol bg-white text-carvao"
          }`}
        >
          <p className="flex-1 font-medium">{aviso.texto}</p>
          {aviso.desfazer ? (
            <button
              type="button"
              disabled={pendente}
              onClick={() => desfazerAgora(aviso.desfazer!)}
              className="min-h-11 rounded-xl px-3 font-semibold text-lima underline underline-offset-4"
            >
              Desfazer
            </button>
          ) : null}
          <button type="button" aria-label="Fechar aviso" onClick={() => setAviso(null)} className="flex size-11 items-center justify-center">
            <X aria-hidden className="size-5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------------- */

function RegistrarValor({
  saldo,
  regras,
  focar,
  pendente,
  aoRegistrar,
}: {
  saldo: number;
  regras: RegrasPontos;
  focar: boolean;
  pendente: boolean;
  aoRegistrar: (valor: string, descricao: string) => void;
}) {
  const { t, termos } = useTermos();
  const [valor, setValor] = useState("");
  const [descricao, setDescricao] = useState("");
  const [comDescricao, setComDescricao] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const centavos = lerReais(valor);
  const pontos = centavos === null ? 0 : pontosDaVisita(centavos, regras);

  let dica: { texto: string; ok: boolean };
  if (centavos === null)
    dica = valor
      ? { texto: "Digite só o valor. Ex.: 42,50", ok: false }
      : { texto: regras.gastoMinimo > 0 ? `Gasto mínimo para pontos: ${formatarReais(regras.gastoMinimo)}` : `R$ 1 = ${formatarPontos(regras.porReal)}`, ok: true };
  else if (pontos === 0) dica = { texto: `Abaixo do mínimo de ${formatarReais(Math.max(regras.gastoMinimo, 100))}: será registrada sem pontos.`, ok: false };
  else dica = { texto: `Gera ${formatarPontos(pontos)} — fica com ${(saldo + pontos).toLocaleString("pt-BR")}.`, ok: true };

  const enviar = () => {
    setConfirmar(false);
    aoRegistrar(valor, comDescricao ? descricao : "");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setTentou(true);
        if (centavos === null) return;
        // um zero a mais sai caro: valores altos pedem confirmação
        if (regras.valorAlerta > 0 && centavos >= regras.valorAlerta) return setConfirmar(true);
        enviar();
      }}
      className="flex flex-col gap-4 rounded-2xl bg-white p-5"
    >
      <h2 className="font-display text-2xl text-restinga">{t("Registrar visita")}</h2>
      <div className="flex flex-col gap-2">
        <label htmlFor="valor" className="font-semibold text-restinga">
          Valor gasto
        </label>
        <div className="flex items-center rounded-2xl border-2 border-restinga/30 bg-white focus-within:border-restinga">
          <span aria-hidden className="pl-5 text-2xl text-carvao/70">R$</span>
          <input
            id="valor"
            value={valor}
            onChange={(e) => setValor(e.target.value.replace(/[^\d.,]/g, ""))}
            inputMode="decimal"
            autoComplete="off"
            autoFocus={focar}
            enterKeyHint="done"
            placeholder="0,00"
            aria-invalid={tentou && centavos === null}
            aria-describedby="dica-valor"
            className="min-h-16 w-full rounded-2xl bg-transparent px-3 text-4xl tabular-nums focus:outline-none"
          />
        </div>
        <p id="dica-valor" aria-live="polite" className="flex items-center gap-2 text-lg font-semibold">
          {dica.ok ? <Check aria-hidden className="size-5 shrink-0 text-restinga" strokeWidth={3} /> : <AlertTriangle aria-hidden className="size-5 shrink-0 text-sol" />}
          {dica.texto}
        </p>
      </div>

      {comDescricao ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="descricao" className="font-semibold text-restinga">
            {termos.descricao} <span className="font-normal text-carvao/80">(opcional)</span>
          </label>
          <input
            id="descricao"
            value={descricao}
            maxLength={200}
            onChange={(e) => setDescricao(e.target.value)}
            className="min-h-12 rounded-xl border-2 border-restinga/30 px-4 text-lg"
          />
        </div>
      ) : (
        <button type="button" onClick={() => setComDescricao(true)} className="min-h-11 self-start font-semibold text-restinga underline underline-offset-4">
          + Adicionar descrição
        </button>
      )}

      <Botao type="submit" grande disabled={pendente}>
        {pendente ? "Registrando…" : t("Registrar visita")}
      </Botao>

      <Dialogo aberto={confirmar} aoFechar={() => setConfirmar(false)} titulo="Confere o valor?">
        <p className="text-lg">
          <strong className="text-2xl tabular-nums">{centavos !== null ? formatarReais(centavos) : ""}</strong>
          <br />
          Gera {formatarPontos(pontos)}. Se for um zero a mais, corrija antes de registrar.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Botao grande className="flex-1" disabled={pendente} onClick={enviar}>
            Sim, está certo
          </Botao>
          <Botao variante="secundario" grande className="flex-1" onClick={() => setConfirmar(false)}>
            Corrigir
          </Botao>
        </div>
      </Dialogo>
    </form>
  );
}

function TrocarPremio({
  nome,
  saldo,
  liberados,
  pendente,
  aoTrocar,
}: {
  nome: string;
  saldo: number;
  liberados: Premio[];
  pendente: boolean;
  aoTrocar: (p: Premio) => void;
}) {
  const [escolhido, setEscolhido] = useState<Premio | null>(null);
  return (
    <section aria-labelledby="titulo-trocar" className="flex flex-col gap-3 rounded-2xl border-4 border-lima bg-white p-5">
      <h2 id="titulo-trocar" className="flex items-center gap-3 font-display text-2xl text-restinga">
        <Gift aria-hidden className="size-8 shrink-0" />
        Trocar pontos por prêmio
      </h2>
      <ul className="flex flex-col gap-2">
        {liberados.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3">
            <span className="flex-1 text-lg">
              <strong>{p.nome}</strong> · {p.pontos.toLocaleString("pt-BR")} pts
            </span>
            <Botao disabled={pendente} onClick={() => setEscolhido(p)}>
              Trocar
            </Botao>
          </li>
        ))}
      </ul>
      <Dialogo aberto={escolhido !== null} aoFechar={() => setEscolhido(null)} titulo="Confirmar troca">
        {escolhido ? (
          <>
            <p className="text-lg">
              Entregou <strong>{escolhido.nome}</strong> para {nome}? Saem {formatarPontos(escolhido.pontos)} e{" "}
              {nome.split(" ")[0]} fica com {formatarPontos(saldo - escolhido.pontos)}.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row-reverse">
              <Botao
                grande
                className="flex-1"
                disabled={pendente}
                onClick={() => {
                  setEscolhido(null);
                  aoTrocar(escolhido);
                }}
              >
                Sim, trocar
              </Botao>
              <Botao variante="secundario" grande className="flex-1" onClick={() => setEscolhido(null)}>
                Cancelar
              </Botao>
            </div>
          </>
        ) : null}
      </Dialogo>
    </section>
  );
}

function AjustePontos({
  saldo,
  pendente,
  aoAjustar,
}: {
  saldo: number;
  pendente: boolean;
  aoAjustar: (delta: number, motivo: string, limpar: () => void) => void;
}) {
  const [quantidade, setQuantidade] = useState("");
  const [motivo, setMotivo] = useState("");
  const n = /^\d{1,6}$/.test(quantidade) ? Number(quantidade) : 0;
  const motivoOk = motivo.trim().length >= 3;
  const limpar = () => {
    setQuantidade("");
    setMotivo("");
  };
  return (
    <section aria-labelledby="titulo-ajuste" className="flex flex-col gap-3 rounded-2xl bg-white p-5">
      <h2 id="titulo-ajuste" className="font-semibold text-restinga">
        Ajustar pontos à mão
      </h2>
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <input
          aria-label="Quantos pontos"
          placeholder="Pontos"
          inputMode="numeric"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value.replace(/\D/g, "").slice(0, 6))}
          className="min-h-12 rounded-xl border-2 border-restinga/30 px-4 tabular-nums"
        />
        <input
          aria-label="Motivo do ajuste (obrigatório)"
          placeholder="Motivo (obrigatório)"
          value={motivo}
          maxLength={200}
          onChange={(e) => setMotivo(e.target.value)}
          className="min-h-12 rounded-xl border-2 border-restinga/30 px-4"
        />
      </div>
      <div className="flex gap-3">
        <Botao
          variante="secundario"
          disabled={pendente || n === 0 || !motivoOk || n > saldo}
          onClick={() => aoAjustar(-n, motivo, limpar)}
          className="flex-1"
        >
          <Minus aria-hidden className="size-5" /> Tirar
        </Botao>
        <Botao variante="secundario" disabled={pendente || n === 0 || !motivoOk} onClick={() => aoAjustar(n, motivo, limpar)} className="flex-1">
          <Plus aria-hidden className="size-5" /> Dar
        </Botao>
      </div>
    </section>
  );
}

function Historico({
  historico,
  regras,
  pendente,
  aoEditar,
  aoRemover,
}: {
  historico: ItemHistoricoPontos[];
  regras: RegrasPontos;
  pendente: boolean;
  aoEditar: (visitaId: string, valor: string, descricao: string, fechar: () => void) => void;
  aoRemover: (visitaId: string, fechar: () => void) => void;
}) {
  const { t } = useTermos();
  const [editando, setEditando] = useState<string | null>(null);
  const [removendo, setRemovendo] = useState<Extract<ItemHistoricoPontos, { tipo: "visita" }> | null>(null);
  const [tudo, setTudo] = useState(false);
  const visiveis = tudo ? historico : historico.slice(0, 15);
  if (historico.length === 0) {
    return <p className="rounded-2xl bg-white p-5 text-carvao/80">{t("Nenhuma visita registrada ainda.")}</p>;
  }
  return (
    <section aria-labelledby="titulo-historico" className="flex flex-col gap-3">
      <h2 id="titulo-historico" className="font-display text-2xl text-restinga">
        Histórico
      </h2>
      <ol className="flex flex-col divide-y divide-carvao/10 rounded-2xl bg-white">
        {visiveis.map((item) => (
          <li key={`${item.tipo}-${item.id}`} className="flex flex-col gap-2 p-4">
            {item.tipo === "visita" ? (
              editando === item.id ? (
                <EditarVisita
                  item={item}
                  regras={regras}
                  pendente={pendente}
                  aoCancelar={() => setEditando(null)}
                  aoSalvar={(v, d) => aoEditar(item.id, v, d, () => setEditando(null))}
                />
              ) : (
                <div className={`flex items-start gap-3 ${item.desfeita_em ? "opacity-60" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className={`text-lg font-semibold tabular-nums ${item.desfeita_em ? "line-through" : ""}`}>
                        {formatarReais(item.valor_centavos)}
                      </span>
                      <span className="text-sm text-carvao/80">{formatarDiaHora(item.criado_em)}</span>
                    </p>
                    {item.descricao ? <p className="text-carvao/90">{item.descricao}</p> : null}
                    <p className="mt-1 flex flex-wrap gap-2 text-sm">
                      {item.desfeita_em ? (
                        <Etiqueta>removida</Etiqueta>
                      ) : item.pontos > 0 ? (
                        <Etiqueta positiva>+{formatarPontos(item.pontos)}</Etiqueta>
                      ) : (
                        <Etiqueta>sem pontos</Etiqueta>
                      )}
                      {item.editado_em ? <Etiqueta>corrigida</Etiqueta> : null}
                    </p>
                  </div>
                  {!item.desfeita_em ? (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => setEditando(item.id)}
                        aria-label={t(`Corrigir visita de ${formatarReais(item.valor_centavos)}`)}
                        className="flex size-11 items-center justify-center rounded-xl text-restinga hover:bg-restinga/10"
                      >
                        <Pencil aria-hidden className="size-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRemovendo(item)}
                        aria-label={t(`Remover visita de ${formatarReais(item.valor_centavos)}`)}
                        className="flex size-11 items-center justify-center rounded-xl text-restinga hover:bg-restinga/10"
                      >
                        <Trash2 aria-hidden className="size-5" />
                      </button>
                    </div>
                  ) : null}
                </div>
              )
            ) : (
              <LinhaEvento item={item} />
            )}
          </li>
        ))}
      </ol>
      <Dialogo aberto={removendo !== null} aoFechar={() => setRemovendo(null)} titulo={t("Remover esta visita?")}>
        {removendo ? (
          <div className="flex flex-col gap-4">
            <p className="text-lg">
              {t("Visita")} de <strong>{formatarReais(removendo.valor_centavos)}</strong> em {formatarDiaHora(removendo.criado_em)}.
            </p>
            <p className="text-carvao/80">
              Ela sai das métricas e fica riscada no histórico.
              {removendo.pontos > 0 ? ` Os ${formatarPontos(removendo.pontos)} dela também saem do saldo.` : ""}
            </p>
            <div className="flex flex-wrap gap-3">
              <Botao disabled={pendente} onClick={() => aoRemover(removendo.id, () => setRemovendo(null))}>
                {t("Remover visita")}
              </Botao>
              <Botao variante="secundario" onClick={() => setRemovendo(null)}>
                Cancelar
              </Botao>
            </div>
          </div>
        ) : null}
      </Dialogo>
      {visiveis.length < historico.length ? (
        <Botao variante="secundario" onClick={() => setTudo(true)}>
          Mostrar histórico completo ({historico.length})
        </Botao>
      ) : null}
    </section>
  );
}

function LinhaEvento({ item }: { item: Extract<ItemHistoricoPontos, { tipo: "evento" }> }) {
  const { t } = useTermos();
  const d = item.dados ?? {};
  const sinal = (n: number) => `${n > 0 ? "+" : "−"}${formatarPontos(Math.abs(n))}`;
  let texto: string;
  switch (item.tipo_evento) {
    case "manual":
      texto = `${sinal(item.delta)} à mão`;
      break;
    case "resgate":
      texto = `Prêmio trocado: ${String(d.premio ?? "")} (${sinal(item.delta)})`;
      break;
    case "ajuste_edicao":
      texto = t("Visita corrigida") + `: ${formatarReais(Number(d.valor_antigo))} → ${formatarReais(Number(d.valor_novo))}`;
      if (item.delta) texto += ` (${sinal(item.delta)})`;
      if (d.aviso === "pontos_usados") texto += " · parte dos pontos já tinha sido trocada";
      break;
    case "desfazer":
      texto =
        item.motivo === "visita removida"
          ? t("Pontos retirados (visita removida)") + ` (${sinal(item.delta)})`
          : d.tipo_desfeito === "resgate"
            ? `Troca desfeita: ${String(d.premio ?? "")} (${sinal(item.delta)})`
            : `Ajuste desfeito (${sinal(item.delta)})`;
      break;
    default:
      texto = item.tipo_evento;
  }
  return (
    <div className="min-w-0">
      <p className={`font-semibold ${item.tipo_evento === "resgate" ? "text-restinga" : ""}`}>{texto}</p>
      <p className="text-sm text-carvao/80">
        {formatarDiaHora(item.criado_em)} · ficou com {item.saldo_apos.toLocaleString("pt-BR")}
        {item.motivo && item.motivo !== "visita removida" ? ` · ${item.motivo}` : ""}
      </p>
    </div>
  );
}

function Etiqueta({ children, positiva }: { children: ReactNode; positiva?: boolean }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 font-semibold ${positiva ? "bg-lima text-carvao" : "bg-carvao/10 text-carvao"}`}>
      {children}
    </span>
  );
}

function EditarVisita({
  item,
  regras,
  pendente,
  aoCancelar,
  aoSalvar,
}: {
  item: Extract<ItemHistoricoPontos, { tipo: "visita" }>;
  regras: RegrasPontos;
  pendente: boolean;
  aoCancelar: () => void;
  aoSalvar: (valor: string, descricao: string) => void;
}) {
  const { t } = useTermos();
  const [valor, setValor] = useState((item.valor_centavos / 100).toFixed(2).replace(".", ","));
  const [descricao, setDescricao] = useState(item.descricao ?? "");
  const centavos = lerReais(valor);
  const novos = centavos === null ? null : pontosDaVisita(centavos, regras);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (centavos !== null) aoSalvar(valor, descricao);
      }}
      className="flex flex-col gap-3"
    >
      <p className="font-semibold text-restinga">
        {t("Corrigir visita de")} {formatarDiaHora(item.criado_em)}
      </p>
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Valor (R$)</span>
          <input
            value={valor}
            onChange={(e) => setValor(e.target.value.replace(/[^\d.,]/g, ""))}
            inputMode="decimal"
            autoFocus
            className="min-h-12 rounded-xl border-2 border-restinga/30 px-3 text-lg tabular-nums"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Descrição</span>
          <input value={descricao} maxLength={200} onChange={(e) => setDescricao(e.target.value)} className="min-h-12 rounded-xl border-2 border-restinga/30 px-3" />
        </label>
      </div>
      {novos !== null && novos !== item.pontos ? (
        <p className="flex items-center gap-2 text-sm font-medium">
          <AlertTriangle aria-hidden className="size-4 text-sol" />
          Passa de {formatarPontos(item.pontos)} para {formatarPontos(novos)}.
        </p>
      ) : null}
      <div className="flex gap-3">
        <Botao type="submit" disabled={pendente || centavos === null}>
          Salvar correção
        </Botao>
        <Botao type="button" variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Botao>
      </div>
    </form>
  );
}
