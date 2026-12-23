import { BedDouble, Beer, Coffee, Scissors, Sparkles, Utensils, type LucideIcon } from "lucide-react";

/** ícone de cada tipo de negócio, pelo id de SEGMENTOS */
export const ICONES: Record<string, LucideIcon> = {
  restaurante: Utensils,
  bar: Beer,
  cafeteria: Coffee,
  pousada: BedDouble,
  barbearia: Scissors,
  "salao-de-beleza": Sparkles,
};
