import type { ComponentType } from "react";
import type { IdTema } from "./config";
import type { PropsMoldura } from "./tipos";
import { MolduraEditavel } from "./editavel/Moldura";
import { MolduraBasico } from "./basico/Moldura";
import { MolduraRosaNorte } from "./rosa-norte/Moldura";
import { MolduraSonhosDoRosa } from "./sonhos-do-rosa/Moldura";
import { MolduraDom } from "./dom-cafe/Moldura";

export const MOLDURAS: Record<IdTema, ComponentType<PropsMoldura>> = {
  basico: MolduraBasico,
  editavel: MolduraEditavel,
  "rosa-norte": MolduraRosaNorte,
  "sonhos-do-rosa": MolduraSonhosDoRosa,
  "dom-cafe": MolduraDom,
};
