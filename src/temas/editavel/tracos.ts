// Traço dos ícones de selo (lucide, licença ISC) para as imagens do Wallet, onde componentes React não funcionam.
// Mesmos desenhos de icones.ts: ao acrescentar um lá, acrescente aqui (tests/unit/visual.test.ts confere).
import type { IconeSelo } from "./visual";

const TRACOS: Record<IconeSelo, string> = {
  estrela: "<path d='M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'></path>",
  cafe: "<path d='M10 2v2'></path><path d='M14 2v2'></path><path d='M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1'></path><path d='M6 2v2'></path>",
  prato: "<path d='M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2'></path><path d='M7 2v20'></path><path d='M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7'></path>",
  pizza: "<path d='m12 14-1 1'></path><path d='m13.75 18.25-1.25 1.42'></path><path d='M17.775 5.654a15.68 15.68 0 0 0-12.121 12.12'></path><path d='M18.8 9.3a1 1 0 0 0 2.1 7.7'></path><path d='M21.964 20.732a1 1 0 0 1-1.232 1.232l-18-5a1 1 0 0 1-.695-1.232A19.68 19.68 0 0 1 15.732 2.037a1 1 0 0 1 1.232.695z'></path>",
  hamburguer: "<path d='M12 16H4a2 2 0 1 1 0-4h16a2 2 0 1 1 0 4h-4.25'></path><path d='M5 12a2 2 0 0 1-2-2 9 7 0 0 1 18 0 2 2 0 0 1-2 2'></path><path d='M5 16a2 2 0 0 0-2 2 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 2 2 0 0 0-2-2q0 0 0 0'></path><path d='m6.67 12 6.13 4.6a2 2 0 0 0 2.8-.4l3.15-4.2'></path>",
  peixe: "<path d='M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z'></path><path d='M18 12v.5'></path><path d='M16 17.93a9.77 9.77 0 0 1 0-11.86'></path><path d='M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33'></path><path d='M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4'></path><path d='m16.01 17.93-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98'></path>",
  cerveja: "<path d='M17 11h1a3 3 0 0 1 0 6h-1'></path><path d='M9 12v6'></path><path d='M13 12v6'></path><path d='M14 7.5c-1 0-1.44.5-3 .5s-2-.5-3-.5-1.72.5-2.5.5a2.5 2.5 0 0 1 0-5c.78 0 1.57.5 2.5.5S9.44 2 11 2s2 1.5 3 1.5 1.72-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.78 0-1.5-.5-2.5-.5Z'></path><path d='M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8'></path>",
  drinque: "<path d='M12 12 4.207 4.207A.707.707 0 0 1 4.707 3h14.586a.707.707 0 0 1 .5 1.207z'></path><path d='M12 12v10'></path><path d='M7 22h10'></path>",
  sorvete: "<path d='m7 11 4.08 10.35a1 1 0 0 0 1.84 0L17 11'></path><path d='M17 7A5 5 0 0 0 7 7'></path><path d='M17 7a2 2 0 0 1 0 4H7a2 2 0 0 1 0-4'></path>",
  pao: "<path d='M10.2 18H4.774a1.5 1.5 0 0 1-1.352-.97 11 11 0 0 1 .132-6.487'></path><path d='M18 10.2V4.774a1.5 1.5 0 0 0-.97-1.352 11 11 0 0 0-6.486.132'></path><path d='M18 5a4 3 0 0 1 4 3 2 2 0 0 1-2 2 10 10 0 0 0-5.139 1.42'></path><path d='M5 18a3 4 0 0 0 3 4 2 2 0 0 0 2-2 10 10 0 0 1 1.42-5.14'></path><path d='M8.709 2.554a10 10 0 0 0-6.155 6.155 1.5 1.5 0 0 0 .676 1.626l9.807 5.42a2 2 0 0 0 2.718-2.718l-5.42-9.807a1.5 1.5 0 0 0-1.626-.676'></path>",
  bolo: "<path d='M16 13H3'></path><path d='M16 17H3'></path><path d='m7.2 7.9-3.388 2.5A2 2 0 0 0 3 12.01V20a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-8.654c0-2-2.44-6.026-6.44-8.026a1 1 0 0 0-1.082.057L10.4 5.6'></path><circle cx='9' cy='7' r='2'></circle>",
  onda: "<path d='M2 12q2.5 2 5 0t5 0 5 0 5 0'></path><path d='M2 19q2.5 2 5 0t5 0 5 0 5 0'></path><path d='M2 5q2.5 2 5 0t5 0 5 0 5 0'></path>",
  sol: "<circle cx='12' cy='12' r='4'></circle><path d='M12 2v2'></path><path d='M12 20v2'></path><path d='m4.93 4.93 1.41 1.41'></path><path d='m17.66 17.66 1.41 1.41'></path><path d='M2 12h2'></path><path d='M20 12h2'></path><path d='m6.34 17.66-1.41 1.41'></path><path d='m19.07 4.93-1.41 1.41'></path>",
  palmeira: "<path d='M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4'></path><path d='M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3'></path><path d='M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35'></path><path d='M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14'></path>",
  cama: "<path d='M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8'></path><path d='M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4'></path><path d='M12 4v6'></path><path d='M2 18h20'></path>",
  folha: "<path d='M11 20a10 10 0 0010-10 25.9 25.9 0 00-1.04-7.281 1 1 0 00-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0011 20'></path><path d='M2 21a5 5 0 012.911-4.544C7.613 15.212 8.351 15.24 11 13'></path>",
  coracao: "<path d='M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5'></path>",
  tesoura: "<circle cx='6' cy='6' r='3'></circle><path d='M8.12 8.12 12 12'></path><path d='M20 4 8.12 15.88'></path><circle cx='6' cy='18' r='3'></circle><path d='M14.8 14.8 20 20'></path>",
};

/** Ícone em data URI, na cor pedida. */
export function iconeSvg(icone: IconeSelo, cor: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${TRACOS[icone]}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
