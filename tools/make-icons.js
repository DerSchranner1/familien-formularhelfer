// Erzeugt die PNG-Icons aus public/icons/icon.svg (braucht Playwright + Chromium).
// Aufruf: node tools/make-icons.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const dir = path.join(__dirname, '..', 'public', 'icons');
const svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');
const inner = svg.replace(/^[\s\S]*?<rect[^>]*\/>/, '').replace(/<\/svg>\s*$/, '');

// "any": abgerundetes Icon; "full": randlos (iOS rundet selbst ab, Android maskiert mit Sicherheitszone)
const variants = [
  { file: 'icon-192.png', size: 192, full: false, scale: 1 },
  { file: 'icon-512.png', size: 512, full: false, scale: 1 },
  { file: 'maskable-512.png', size: 512, full: true, scale: 0.8 },
  { file: 'apple-touch-icon.png', size: 180, full: true, scale: 0.9 },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const v of variants) {
    const off = (512 * (1 - v.scale)) / 2;
    const body = v.full
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${v.size}" height="${v.size}"><rect width="512" height="512" fill="#3f7d6e"/><g transform="translate(${off} ${off}) scale(${v.scale})">${inner}</g></svg>`
      : svg.replace('<svg ', `<svg width="${v.size}" height="${v.size}" `);
    await page.setViewportSize({ width: v.size, height: v.size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${body}</body></html>`);
    await page.locator('svg').screenshot({ path: path.join(dir, v.file), omitBackground: !v.full });
    console.log('geschrieben', v.file);
  }
  await browser.close();
})();
