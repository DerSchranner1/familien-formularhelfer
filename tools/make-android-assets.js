// Erzeugt Android-Icons (normal, rund, adaptiv) und Startbildschirme aus public/icons/icon.svg.
// Braucht Playwright + Chromium. Aufruf: node tools/make-android-assets.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const res = path.join(root, 'native', 'android', 'app', 'src', 'main', 'res');
const svg = fs.readFileSync(path.join(root, 'public', 'icons', 'icon.svg'), 'utf8');
const glyph = svg.replace(/^[\s\S]*?<rect[^>]*\/>/, '').replace(/<\/svg>\s*$/, ''); // Dokument + Herz ohne Hintergrund
const ACCENT = '#3f7d6e', BG = '#faf7f2';
// Mittelpunkt und Höhe des Motivs im 512er-Raster
const GC = { x: 254, y: 262, h: 300 };
const place = (size, frac) => { const s = (512 * frac) / GC.h; return `translate(${256 - GC.x * s} ${256 - GC.y * s}) scale(${s})`; };

const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const jobs = [];
for (const [d, f] of Object.entries(densities)) {
  const dir = path.join(res, 'mipmap-' + d);
  const L = Math.round(48 * f), F = Math.round(108 * f);
  jobs.push({ file: path.join(dir, 'ic_launcher.png'), w: L, h: L, transparent: true, body: svg });
  jobs.push({ file: path.join(dir, 'ic_launcher_round.png'), w: L, h: L, transparent: true,
    body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="256" fill="${ACCENT}"/><g transform="${place(512, 0.62)}">${glyph}</g></svg>` });
  // adaptives Icon: Motiv innerhalb der sicheren Zone (66 von 108 dp)
  jobs.push({ file: path.join(dir, 'ic_launcher_foreground.png'), w: F, h: F, transparent: true,
    body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><g transform="${place(512, 0.44)}">${glyph}</g></svg>` });
}
// Startbildschirme: heller Hintergrund, Icon mittig
for (const f of fs.readdirSync(res).filter((x) => x.startsWith('drawable'))) {
  const p = path.join(res, f, 'splash.png');
  if (!fs.existsSync(p)) continue;
  jobs.push({ file: p, splash: true });
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const j of jobs) {
    if (j.splash) {
      const buf = fs.readFileSync(j.file); // Größe aus dem vorhandenen PNG-Header lesen
      j.w = buf.readUInt32BE(16); j.h = buf.readUInt32BE(20);
      const icon = Math.round(Math.min(j.w, j.h) * 0.28);
      j.body = `<div style="width:${j.w}px;height:${j.h}px;background:${BG};display:flex;align-items:center;justify-content:center">${svg.replace('<svg ', `<svg width="${icon}" height="${icon}" `)}</div>`;
    } else {
      j.body = j.body.replace('<svg ', `<svg width="${j.w}" height="${j.h}" `);
    }
    await page.setViewportSize({ width: j.w, height: j.h });
    await page.setContent(`<html><body style="margin:0;background:transparent">${j.body}</body></html>`);
    await page.screenshot({ path: j.file, omitBackground: !!j.transparent, clip: { x: 0, y: 0, width: j.w, height: j.h } });
  }
  await browser.close();
  // Hintergrundfarbe des adaptiven Icons
  fs.writeFileSync(path.join(res, 'values', 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${ACCENT}</color>\n</resources>\n`);
  console.log(jobs.length + ' Android-Grafiken erzeugt');
})();
