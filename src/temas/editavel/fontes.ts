import { Anton, Fraunces } from "next/font/google";

// Só o Escuro e o Café têm letra própria; Limpo usa Sora e Praia usa Baloo 2 (já carregadas no site).
const anton = Anton({ variable: "--fonte-escuro", weight: "400", subsets: ["latin"], preload: false });
const fraunces = Fraunces({ variable: "--fonte-cafe", weight: "700", subsets: ["latin"], preload: false });

export const FONTES_EDITAVEL = `${anton.variable} ${fraunces.variable}`;
