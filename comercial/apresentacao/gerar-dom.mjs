// Gera Dom-Cartao-de-Pontos-Guia.html (um arquivo só, imagens e fontes embutidas) a partir de apresentacao-dom.html.
// Uso: node gerar-dom.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const MIME = { '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const dataUri = (f) => `data:${MIME[extname(f)]};base64,${readFileSync(join(dir, f)).toString('base64')}`;

let html = readFileSync(join(dir, 'apresentacao-dom.html'), 'utf8');
const fontes = readFileSync(join(dir, 'fontes/dom.css'), 'utf8').replace(/url\((dom-[\w-]+\.woff2)\)/g, (_, f) => `url(${dataUri('fontes/' + f)})`);
html = html.replace('<link rel="stylesheet" href="fontes/dom.css">', `<style>${fontes}</style>`);
html = html.replace(/url\((img\/[^)]+)\)/g, (_, f) => `url(${dataUri(f)})`);
html = html.replace(/src="(img\/[^"]+)"/g, (_, f) => `src="${dataUri(f)}"`);
writeFileSync(join(dir, 'Dom-Cartao-de-Pontos-Guia.html'), html);
console.log('ok', (html.length / 1e6).toFixed(1) + ' MB');
