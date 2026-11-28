// Baut die fertige Web-App nach docs/ (wird von GitHub Pages ausgeliefert).
// pdf-lib wird direkt in index.html eingebettet, damit die App ohne externe Server läuft
// und index.html auch einzeln heruntergeladen und offline geöffnet werden kann.
// Aufruf:  npm install  &&  npm run build
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = __dirname;
const out = path.join(root, 'docs');
const pub = path.join(root, 'public');

const src = fs.readFileSync(path.join(root, 'src', 'app.html'), 'utf8');
const libPath = require.resolve('pdf-lib/dist/pdf-lib.min.js', { paths: [root] });
const lib = fs.readFileSync(libPath, 'utf8');
if (/<\/script/i.test(lib)) throw new Error('Bibliothek enthält </script>, kann nicht eingebettet werden');
if (!src.includes('/*PDFLIB*/')) throw new Error('Platzhalter /*PDFLIB*/ fehlt');
const html = src.replace('/*PDFLIB*/', () => '/*! pdf-lib 1.17.1 · MIT License · https://github.com/Hopding/pdf-lib */\n' + lib);

fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);

// statische Dateien kopieren
for (const f of ['manifest.webmanifest', ...fs.readdirSync(path.join(pub, 'icons')).map((x) => 'icons/' + x)]) {
  fs.copyFileSync(path.join(pub, f), path.join(out, f));
}

// Service Worker mit Versions-Hash über alle ausgelieferten Dateien (neue Version => Update-Hinweis in der App)
const hash = crypto.createHash('sha256');
hash.update(html);
for (const f of fs.readdirSync(path.join(pub, 'icons')).sort()) hash.update(fs.readFileSync(path.join(pub, 'icons', f)));
hash.update(fs.readFileSync(path.join(pub, 'manifest.webmanifest')));
const version = hash.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(out, 'sw.js'), fs.readFileSync(path.join(pub, 'sw.js'), 'utf8').replace('__VERSION__', version));

// GitHub Pages: keine Jekyll-Verarbeitung
fs.writeFileSync(path.join(out, '.nojekyll'), '');

console.log('fertig: docs/ (Version ' + version + ', index.html ' + (html.length / 1024).toFixed(0) + ' KB)');
