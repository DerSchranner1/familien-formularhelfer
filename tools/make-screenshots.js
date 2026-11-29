// Erzeugt die Bildschirmfotos für README und Startseite (Demo-Modus „Familie Muster“).
// Aufruf: npm run build && node tools/make-screenshots.js
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium, devices } = require('playwright');

const ROOT = path.join(__dirname, '..', 'docs');
const OUT = path.join(ROOT, 'screenshots');
const BASE = '/familien-formularhelfer/';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (!p.startsWith(BASE)) { res.statusCode = 404; return res.end(); }
  p = p.slice(BASE.length - 1); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
}).listen(0);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const URL = `http://localhost:${srv.address().port}${BASE}`;
  const browser = await chromium.launch();
  const phone = { ...devices['iPhone 14'], deviceScaleFactor: 2, serviceWorkers: 'block' };

  const shots = [
    { file: 'liste.png', tab: 'liste' },
    { file: 'fristen.png', tab: 'fristen' },
    { file: 'tipps.png', tab: 'tipps', prep: async (p) => { await p.click('#tips details.tip >> nth=0 >> summary'); } },
    { file: 'brief.png', tab: 'antraege', prep: async (p) => { await p.click('#proc-ez-mutter summary'); await p.evaluate(() => { const t = document.querySelector('#proc-ez-mutter textarea'); t.style.minHeight = '560px'; t.scrollIntoView({ block: 'start' }); window.scrollBy(0, -50); }); } },
  ];
  for (const s of shots) {
    const ctx = await browser.newContext(phone);
    const p = await ctx.newPage();
    await p.goto(URL + 'app/?demo=muster');
    await p.waitForSelector('#banner .banner.demo');
    await p.evaluate(() => { document.querySelector('#banner').hidden = true; document.querySelector('#toast').hidden = true; });
    await p.click(`nav button[data-tab=${s.tab}]`);
    if (s.prep) await s.prep(p);
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, s.file) });
    await ctx.close();
    console.log('geschrieben', s.file);
  }
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  const p = await ctx.newPage();
  await p.goto(URL);
  await p.screenshot({ path: path.join(OUT, 'startseite.png') });
  console.log('geschrieben startseite.png');
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
