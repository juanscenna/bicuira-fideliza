// Tipo de negócio: define a configuração inicial e o vocabulário do painel.
// Todos dão selo por visita, com gasto mínimo opcional; pousada dá selo por estadia (valor opcional).
import type { DadosEstabelecimento } from "./estabelecimento";

export type TipoNegocio = "restaurante" | "cafe" | "bar" | "pousada" | "sorveteria" | "beleza" | "loja";

export const TIPOS_NEGOCIO: Record<TipoNegocio, string> = {
  restaurante: "Restaurante",
  cafe: "Café ou padaria",
  bar: "Bar",
  pousada: "Pousada",
  sorveteria: "Sorveteria ou açaí",
  beleza: "Salão ou barbearia",
  loja: "Loja ou outro",
};

export const ehTipoNegocio = (v: unknown): v is TipoNegocio => typeof v === "string" && Object.hasOwn(TIPOS_NEGOCIO, v);

/** Pousada: 1 selo por estadia, sem gasto mínimo (o valor é opcional, só para métricas). */
export const selaPorEstadia = (tipo: TipoNegocio) => tipo === "pousada";

type Padrao = Pick<DadosEstabelecimento, "gasto_minimo_centavos" | "dias_inatividade" | "morador" | "turista">;

/** Configuração inicial ao criar um estabelecimento de cada tipo (tudo pode ser ajustado depois). */
export const PADRAO_POR_NEGOCIO: Record<TipoNegocio, Padrao> = {
  restaurante: {
    gasto_minimo_centavos: 1500,
    dias_inatividade: 30,
    morador: { ativo: true, carimbos_meta: 10, recompensa_texto: "1 prato" },
    turista: { ativo: true, carimbos_meta: 5, recompensa_texto: "1 sobremesa" },
  },
  // café: conta pequena e cliente frequente; o gasto mínimo evita selo em cafezinho avulso (ajustável)
  cafe: {
    gasto_minimo_centavos: 1000,
    dias_inatividade: 30,
    morador: { ativo: true, carimbos_meta: 10, recompensa_texto: "1 café" },
    turista: { ativo: true, carimbos_meta: 5, recompensa_texto: "1 café" },
  },
  bar: {
    gasto_minimo_centavos: 2000,
    dias_inatividade: 30,
    morador: { ativo: true, carimbos_meta: 10, recompensa_texto: "1 porção" },
    turista: { ativo: true, carimbos_meta: 5, recompensa_texto: "1 drink" },
  },
  pousada: {
    gasto_minimo_centavos: 0,
    dias_inatividade: null,
    morador: { ativo: false, carimbos_meta: 3, recompensa_texto: "1 café da manhã" },
    turista: { ativo: true, carimbos_meta: 3, recompensa_texto: "1 café da manhã" },
  },
  sorveteria: {
    gasto_minimo_centavos: 1000,
    dias_inatividade: 30,
    morador: { ativo: true, carimbos_meta: 10, recompensa_texto: "1 casquinha" },
    turista: { ativo: true, carimbos_meta: 5, recompensa_texto: "1 casquinha" },
  },
  // cada atendimento conta: sem gasto mínimo
  beleza: {
    gasto_minimo_centavos: 0,
    dias_inatividade: 60,
    morador: { ativo: true, carimbos_meta: 10, recompensa_texto: "1 corte" },
    turista: { ativo: true, carimbos_meta: 5, recompensa_texto: "1 corte" },
  },
  loja: {
    gasto_minimo_centavos: 5000,
    dias_inatividade: 60,
    morador: { ativo: true, carimbos_meta: 10, recompensa_texto: "1 brinde" },
    turista: { ativo: true, carimbos_meta: 5, recompensa_texto: "1 brinde" },
  },
};
