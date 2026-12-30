import type { ComponentType } from "react";
import type { IdTema } from "./config";
import type { PropsCartao } from "./tipos";
import { CartaoEditavel } from "./editavel/Cartao";
import { CartaoBasico } from "./basico/Cartao";
import { CartaoRosaNorte } from "./rosa-norte/Cartao";
import { CartaoSonhosDoRosa } from "./sonhos-do-rosa/Cartao";
import { CartaoDom } from "./dom-cafe/Cartao";

/** Usado também no navegador (cartão em tempo real): só componentes sem código de servidor. */
export const CARTOES: Record<IdTema, ComponentType<PropsCartao>> = {
  basico: CartaoBasico,
  editavel: CartaoEditavel,
  "rosa-norte": CartaoRosaNorte,
  "sonhos-do-rosa": CartaoSonhosDoRosa,
  "dom-cafe": CartaoDom,
};
