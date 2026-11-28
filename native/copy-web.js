// Kopiert die gebaute App (../docs/app) nach www/, ohne Service Worker (in der App nicht nötig).
const fs = require('fs');
const path = require('path');
const from = path.join(__dirname, '..', 'docs', 'app');
const to = path.join(__dirname, 'www');
fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
fs.rmSync(path.join(to, 'sw.js'), { force: true });
console.log('Web-Inhalte kopiert nach', to);
