import {
  BedDouble, Beer, CakeSlice, Coffee, Croissant, Fish, Hamburger, Heart, IceCreamCone, Leaf, Martini, Pizza,
  Scissors, Star, Sun, TreePalm, Utensils, Waves, type LucideIcon,
} from "lucide-react";
import type { IconeSelo } from "./visual";

export const DESENHO_SELO: Record<IconeSelo, { nome: string; Icone: LucideIcon }> = {
  estrela: { nome: "Estrela", Icone: Star },
  cafe: { nome: "Xícara", Icone: Coffee },
  prato: { nome: "Talheres", Icone: Utensils },
  pizza: { nome: "Pizza", Icone: Pizza },
  hamburguer: { nome: "Hambúrguer", Icone: Hamburger },
  peixe: { nome: "Peixe", Icone: Fish },
  cerveja: { nome: "Cerveja", Icone: Beer },
  drinque: { nome: "Drinque", Icone: Martini },
  sorvete: { nome: "Sorvete", Icone: IceCreamCone },
  pao: { nome: "Croissant", Icone: Croissant },
  bolo: { nome: "Bolo", Icone: CakeSlice },
  onda: { nome: "Ondas", Icone: Waves },
  sol: { nome: "Sol", Icone: Sun },
  palmeira: { nome: "Palmeira", Icone: TreePalm },
  cama: { nome: "Cama", Icone: BedDouble },
  folha: { nome: "Folha", Icone: Leaf },
  coracao: { nome: "Coração", Icone: Heart },
  tesoura: { nome: "Tesoura", Icone: Scissors },
};
