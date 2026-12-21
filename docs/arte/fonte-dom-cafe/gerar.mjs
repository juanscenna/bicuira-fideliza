// Gera a placa 10x15 cm (PDF + PNG) da Dom - Casa da arte e café.
// Uso: node gerar.mjs  (precisa de playwright ou playwright-core, e qrcode)
import { createRequire } from 'node:module';
import QRCode from 'qrcode';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright-core')); } catch { ({ chromium } = require('playwright')); }
// Trocar pelo domínio definitivo (fideliza.bicuira.com.br) quando ele estiver na Vercel, ANTES de imprimir de novo.
const URL = 'https://bicuira-fideliza.vercel.app/domcafe';
const pub = '../../../public/temas/dom-cafe/';
const img = f => 'data:image/png;base64,' + readFileSync(pub + f).toString('base64');
const qr = await QRCode.toString(URL, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#3B2A1E', light: '#FFFFFF' } });
const html = readFileSync('placa.html', 'utf8')
  .replaceAll('{{LOGO}}', img('logo-cafe.png'))
  .replace('{{QR}}', qr.replace('<svg', '<svg class="qr"'));
writeFileSync('placa.build.html', html);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }).catch(() => chromium.launch());
const p = await b.newPage({ viewport: { width: 378, height: 567 }, deviceScaleFactor: 6.25 });
await p.setContent(html, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: '../placa-dom-cafe-10x15.png' });
// PDF a partir da imagem (600 dpi): fica idêntico em qualquer leitor de PDF, sem depender de fonte.
const png = await p.screenshot({ type: 'png' });
const p2 = await b.newPage();
await p2.setContent(`<style>@page{size:10cm 15cm;margin:0}html,body{margin:0}img{display:block;width:10cm;height:15cm}</style><img src="data:image/png;base64,${png.toString('base64')}">`);
await p2.pdf({ path: '../placa-dom-cafe-10x15.pdf', width: '10cm', height: '15cm', printBackground: true, pageRanges: '1' });
await b.close();
