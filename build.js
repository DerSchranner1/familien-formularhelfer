// Baut die Website nach docs/ (wird von GitHub Pages ausgeliefert):
//   docs/index.html   Startseite mit Erklärung und Download-Links (normale Webseite)
//   docs/app/         die App selbst (installierbar, offline, pdf-lib eingebettet)
//   docs/sw.js        räumt den Offline-Cache der früheren Version (App lag im Hauptordner) auf
// Die Inhalte von docs/app/ werden auch für die Android- und Desktop-Version verwendet.
// Aufruf:  npm install  &&  npm run build
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = __dirname;
const out = path.join(root, 'docs');
const appOut = path.join(out, 'app');
const pub = path.join(root, 'public');

const src = fs.readFileSync(path.join(root, 'src', 'app.html'), 'utf8');
const libPath = require.resolve('pdf-lib/dist/pdf-lib.min.js', { paths: [root] });
const lib = fs.readFileSync(libPath, 'utf8');
if (/<\/script/i.test(lib)) throw new Error('Bibliothek enthält </script>, kann nicht eingebettet werden');
if (!src.includes('/*PDFLIB*/')) throw new Error('Platzhalter /*PDFLIB*/ fehlt');
const html = src.replace('/*PDFLIB*/', () => '/*! pdf-lib 1.17.1 · MIT License · https://github.com/Hopding/pdf-lib */\n' + lib);

// Alte Dateien der früheren Struktur entfernen (App lag direkt in docs/)
for (const f of ['manifest.webmanifest']) fs.rmSync(path.join(out, f), { force: true });
fs.rmSync(path.join(out, 'icons'), { recursive: true, force: true });

fs.mkdirSync(path.join(appOut, 'icons'), { recursive: true });
fs.writeFileSync(path.join(appOut, 'index.html'), html);
for (const f of ['manifest.webmanifest', ...fs.readdirSync(path.join(pub, 'icons')).map((x) => 'icons/' + x)]) {
  fs.copyFileSync(path.join(pub, f), path.join(appOut, f));
}

// Service Worker der App mit Versions-Hash (neue Version => Update-Hinweis in der App)
const hash = crypto.createHash('sha256');
hash.update(html);
for (const f of fs.readdirSync(path.join(pub, 'icons')).sort()) hash.update(fs.readFileSync(path.join(pub, 'icons', f)));
hash.update(fs.readFileSync(path.join(pub, 'manifest.webmanifest')));
const version = hash.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(appOut, 'sw.js'), fs.readFileSync(path.join(pub, 'sw.js'), 'utf8').replace('__VERSION__', version));

// Startseite und Aufräum-Service-Worker
fs.copyFileSync(path.join(root, 'src', 'landing.html'), path.join(out, 'index.html'));
fs.copyFileSync(path.join(pub, 'sw-cleanup.js'), path.join(out, 'sw.js'));
fs.writeFileSync(path.join(out, '.nojekyll'), '');

console.log('fertig: docs/ (App-Version ' + version + ', app/index.html ' + (html.length / 1024).toFixed(0) + ' KB)');
