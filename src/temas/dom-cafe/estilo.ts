import { Cabin, Fraunces } from "next/font/google";

// Títulos: serifa macia e artesanal (conversa com o "DOM" da logo); texto: Cabin, humanista e legível.
export const fonteDomTitulo = Fraunces({ subsets: ["latin"], weight: ["600", "700"], variable: "--fonte-dom-titulo" });
export const fonteDom = Cabin({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--fonte-dom" });
export const FONTES_DOM = `${fonteDomTitulo.variable} ${fonteDom.variable}`;

/**
 * Paleta da Dom (manual: lilás #B491A9, creme #F2EAD7, oliva #A4A579, terracota #A0694A).
 * Para texto pequeno e botões, versões escuras das mesmas cores (o creme sobre o oliva ou o
 * terracota original não passa de 4,5:1). Contrastes conferidos:
 *   café #3B2A1E / creme 11,4 · creme / oliva escuro #5C5D33 5,7 · creme / terracota escuro #7E4F35 5,7
 *   café / oliva 5,4 · café / lilás 4,9 · terracota #A0694A / creme 3,8 (só número grande, ≥ 24px)
 */
export const DOM = {
  creme: "#F2EAD7",
  papel: "#FBF7EE", // blocos sobre o creme
  areia: "#E3D6BC", // espaços vazios, linhas
  texto: "#3B2A1E", // café
  suave: "#6B5443",
  oliva: "#A4A579",
  olivaEscuro: "#5C5D33",
  terracota: "#A0694A",
  terracotaEscuro: "#7E4F35",
  lilas: "#B491A9",
};

export const SOMBRA_DOM = "shadow-[0_18px_40px_-26px_rgba(59,42,30,0.45)]";

/** Pasta das imagens do tema (logo, padrão, fotos enviadas pela Dom). */
export const FOTO_DOM = "/temas/dom-cafe";

/**
 * Escada de prêmios enviada pela Dom (Aliane, 15/12/2026). Só para o cartão de demonstração da página
 * de cadastro: o cartão de verdade lê os prêmios do admin. Se mudar no admin, mude aqui também.
 */
export const PREMIOS_DOM = [
  { nome: "1 cappuccino", pontos: 50 },
  { nome: "Combo torta + café", pontos: 100 },
  { nome: "Sanduba caprese + torta + café", pontos: 300 },
  { nome: "Ecobag + um combo", pontos: 1000 },
];
