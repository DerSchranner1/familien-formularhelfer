// Desktop-App (Windows, macOS, Linux) des Familien-Formularhelfers.
// Zeigt die App aus ./app (Kopie von docs/app) in einem eigenen Fenster an.
// Datenschutz: Die App darf keine Verbindungen ins Internet aufbauen (wie in der Website per CSP).
const { app, BrowserWindow, shell, session, dialog } = require('electron');
const path = require('path');

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.setAppUserModelId('io.github.derschranner1.formularhelfer');

const ALLOWED = /^(file|blob|data|devtools|chrome-extension|chrome):/;
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//; // nur für die optionale lokale KI (Ollama)

function openExternal(url) {
  if (/^https?:\/\//.test(url) && !LOCAL.test(url)) shell.openExternal(url);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200, height: 860, minWidth: 360, minHeight: 520,
    title: 'Familien-Formularhelfer',
    backgroundColor: '#faf7f2',
    icon: path.join(__dirname, 'app', 'icons', 'icon-512.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true, plugins: true },
  });
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  // Ausgefüllte PDFs als Vorschau in eigenem Fenster, alle Web-Links im normalen Browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('blob:')) {
      return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, webPreferences: { plugins: true, contextIsolation: true, nodeIntegration: false, sandbox: true } } };
    }
    openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); openExternal(url); }
  });

  // Ungesicherte Daten bei ausgeschaltetem Speichern: nachfragen statt still nicht zu schließen
  win.webContents.on('will-prevent-unload', (e) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'warning', buttons: ['Trotzdem schließen', 'Abbrechen'], defaultId: 1, cancelId: 1,
      title: 'Daten nicht gesichert',
      message: 'Deine Eingaben sind nicht gespeichert.',
      detail: 'Das Speichern ist ausgeschaltet und es gibt keine aktuelle Sicherung. Wenn du jetzt schließt, sind die Eingaben weg.',
    });
    if (choice === 0) e.preventDefault();
  });
}

app.whenReady().then(() => {
  const ses = session.defaultSession;
  // Keine Netzwerkzugriffe nach außen
  ses.webRequest.onBeforeRequest((details, cb) => {
    cb({ cancel: !(ALLOWED.test(details.url) || LOCAL.test(details.url)) });
  });
  // Nur Zwischenablage erlauben (Kopier-Knöpfe), keine Kamera, kein Mikrofon, kein Standort usw.
  ses.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'clipboard-sanitized-write'));
  // Downloads: immer mit „Speichern unter“-Dialog im Downloads-Ordner beginnen
  ses.on('will-download', (event, item) => {
    item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), item.getFilename()) });
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('second-instance', () => {
  const w = BrowserWindow.getAllWindows()[0];
  if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
