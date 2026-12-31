// Liminal Simulator som program (Electron): bygget i dist/ i et eget vindu under app://liminal/
// (desktop/files.mjs). Starter i simulatoren med startmenyen (src/app/start-menu.js); lenker ut
// åpnes i nettleseren, og tilbakemeldinger går til nettstedet. Starter i fullskjerm; F11 (og View →
// Fullscreen) bytter, og valget huskes (window-state.mjs). Ctrl+Q og Quit i menyene avslutter.
// Bygging og Steam: docs/desktop.md.
// --check (npm run desktop:check): åpner programmet usynlig, sjekker 3D, lagring, font, modeller,
// startmenyen og tilbakemeldingene, og avslutter med PASS/FAIL.
import { app, BrowserWindow, protocol, net, shell, ipcMain, dialog, screen } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SCHEME, START, FEEDBACK, fileFor, isFeedback, isExternal, insteadOfFrontPage } from './files.mjs';
import { loadWindowState, saveWindowState } from './window-state.mjs';
import { loadAllSaves, readSave, writeSave, writeSaveAsync } from './save-store.mjs';
import { initSteam } from './steam.mjs';
import { appendCrashLog, logFile } from './crash-log.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', 'dist');
const check = process.argv.includes('--check');
// --check --fullscreen: synlig, i fullskjerm, og gåmodus inn og ut (blir vinduet i fullskjerm?).
const checkFullscreen = check && process.argv.includes('--fullscreen');
// Datamappen (rom, utkast, innstillinger): fast navn, også i den urørte exe-en (som ikke har produktnavnet
// i seg, se docs/desktop.md). Selvsjekken bruker en egen: rører ikke rommene, og stanses ikke av et åpent vindu.
app.setPath('userData', check ? path.join(app.getPath('temp'), 'liminal-desktop-check') : path.join(app.getPath('appData'), 'Liminal Simulator'));

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } },
]);
// Bærbare med to skjermkort: bruk det kraftige.
app.commandLine.appendSwitch('force_high_performance_gpu');
// 2D-lerretene (skilt, skjermer, kartet) tegnes på CPU-en. På skjermkortet deler de tråd med spillet, og trenger de et program der,
// venter tråden bak alle skyggeleggerne til neste nivå: bildet sto i opptil 2,7 s ved skjøtene i Noclip (docs/performance.md).
app.commandLine.appendSwitch('disable-accelerated-2d-canvas');

const notFound = () => new Response('Not found', { status: 404 });

async function serve(request) {
  if (isFeedback(request.url)) {
    // Skjemaet godtar bare sitt eget nettsted som opprinnelse (feedback-lib.php); grensen per
    // IP-adresse gjelder som før. Node sin fetch, siden nettleseren ikke lar oss sette Origin.
    const body = request.method === 'POST' ? await request.text() : undefined;
    const res = await fetch(FEEDBACK, {
      method: request.method,
      headers: { 'Content-Type': request.headers.get('content-type') ?? 'application/json', Origin: new URL(FEEDBACK).origin },
      body,
    }).catch(() => null);
    return res ?? new Response(JSON.stringify({ message: 'No connection. Please try again later.' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
  const file = fileFor(request.url, root);
  return file ? net.fetch(pathToFileURL(file).toString()).catch(notFound) : notFound();
}

function createWindow() {
  const state = loadWindowState(app.getPath('userData'));
  const win = new BrowserWindow({
    fullscreen: checkFullscreen || (!check && state.fullscreen), // selvsjekken ellers usynlig, i et vindu
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    title: 'Liminal Simulator',
    backgroundColor: '#1b1810',
    autoHideMenuBar: true,
    show: !check || checkFullscreen,
    icon: path.join(here, 'icon.png'),
    webPreferences: { preload: path.join(here, 'preload.cjs'), contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  win.removeMenu();
  const { webContents } = win;
  webContents.setWindowOpenHandler(({ url }) => {
    // Lenker ut åpnes i nettleseren; egne sider (About fra dialogen, target=_blank) i samme vindu.
    if (isExternal(url)) shell.openExternal(url);
    else if (fileFor(url, root)) win.loadURL(insteadOfFrontPage(url) ?? url);
    return { action: 'deny' };
  });
  webContents.on('will-navigate', (e, url) => {
    const simulator = insteadOfFrontPage(url); // ingen hjemmeside i programmet: rett til simulatoren
    if (!isExternal(url) && !simulator) return;
    e.preventDefault();
    if (simulator) win.loadURL(simulator);
    else shell.openExternal(url);
  });
  webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') toggleFullscreen(win);
    else if ((input.control || input.meta) && input.key.toLowerCase() === 'q') app.quit();
    else return;
    e.preventDefault();
  });
  // Fotomodus (P): rett i Pictures/Liminal Simulator uten dialog. Annet (eksporterte rom) spør som vanlig.
  webContents.session.on('will-download', (_e, item) => {
    if (!/^liminal-.+.(png|jpe?g)$/i.test(item.getFilename())) return;
    const dir = path.join(app.getPath('pictures'), 'Liminal Simulator');
    fs.mkdirSync(dir, { recursive: true });
    item.setSavePath(path.join(dir, item.getFilename()));
  });
  webContents.on('render-process-gone', (_e, details) => {
    const userData = app.getPath('userData');
    appendCrashLog(userData, 'render-process-gone', `${details.reason} (exitCode=${details.exitCode})`);
    if (check || details.reason === 'clean-exit') return;
    const choice = dialog.showMessageBoxSync(win, {
      type: 'error',
      title: 'Liminal Simulator',
      message: 'The graphics process stopped unexpectedly.',
      detail: `Reason: ${details.reason}\nA log was written to ${logFile(userData)}`,
      buttons: ['Reload', 'Quit'],
      defaultId: 0,
    });
    if (choice === 0) win.loadURL(START);
    else app.quit();
  });
  win.loadURL(START);
  return win;
}

/**
 * Fullskjerm av/på (F11, View-menyen), og husk valget til neste oppstart. Gåmodusens egen fullskjerm
 * (requestFullscreen i siden) endrer ikke valget.
 */
function toggleFullscreen(win) {
  const on = !win.isFullScreen();
  win.setFullScreen(on);
  if (!check) saveWindowState(app.getPath('userData'), { fullscreen: on });
}

/** --check: venter på 3D-verdenen og sjekker resten (se øverst). */
async function selfCheck(win) {
  const js = (code) => win.webContents.executeJavaScript(code);
  const until = Date.now() + 60000;
  while (Date.now() < until && !(await js('Boolean(window.liminal?.viewer?.world)').catch(() => false))) {
    await new Promise((r) => setTimeout(r, 250));
  }
  const result = await js(`(async () => {
    localStorage.setItem('liminal.desktop-check', '1');
    window.liminalDesktop?.store?.setItem('liminal.progress.v1', JSON.stringify({ deepest: 2, tapes: 4 }));
    const fileSaved = JSON.parse(window.liminalDesktop?.store?.getItem('liminal.progress.v1') ?? 'null')?.deepest === 2;
    const faces = await document.fonts.load('20px VT323'); // fonten pakket med, hentet fra app://
    const v = liminal.viewer;
    await v.world.objects?.ready;
    // Skjemaet når nettstedet og godtas som derfra: tekst i stedet for JSON gir 415 etter
    // opprinnelsessjekken (403 = avvist), før noe sendes eller telles. 503 = uten nett.
    const feedback = (await fetch('../api/feedback.php', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'check' }).catch(() => null))?.status ?? 0;
    // Ved oppstart: først advarselen om blinkende lys (ui/photosensitivity.js), så hovedmenyen etter en tast (eller av seg selv etter
    // 15 s, om lastingen tok så lang tid) – hovedmenyen skal være der etterpå uansett. Advarselen selv sjekkes i check-start-menu.mjs.
    await new Promise((r) => setTimeout(r, 500));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await new Promise((r) => setTimeout(r, 200));
    return {
      origin: location.origin, world: Boolean(v.world), webgl: Boolean(v.renderer?.getContext()),
      storage: localStorage.getItem('liminal.desktop-check') === '1', fileSaved, desktop: Boolean(window.liminalDesktop),
      font: faces.some((f) => f.family.replace(/"/g, '') === 'VT323' && f.status === 'loaded'), models: v.world.group.children.length > 0,
      feedback, startMenu: Boolean(document.querySelector('.start-screen')),
    };
  })()`).catch((e) => ({ error: String(e) }));
  if (checkFullscreen) {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const before = win.isFullScreen();
    await js("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))"); // lukk startmenyen
    await win.webContents.executeJavaScript('liminal.walk()', true); // som et klikk
    await wait(1500);
    const walking = await js('liminal.viewer.mode');
    await win.webContents.executeJavaScript('liminal.viewer.exitWalk(false)', true);
    await wait(1500);
    result.fullscreen = { before, walking, after: win.isFullScreen() };
  }
  await flushSavesAsync();
  const diskFile = JSON.parse(readSave(app.getPath('userData'), 'liminal.progress.v1') ?? 'null')?.deepest === 2;
  result.diskFile = diskFile;
  const ok = (!checkFullscreen || (result.fullscreen.before && result.fullscreen.walking === 'walk' && result.fullscreen.after)) && result.world && result.webgl && result.storage && result.fileSaved && diskFile && result.desktop && result.font && result.startMenu && [415, 503].includes(result.feedback);
  console.log(`${ok ? 'PASS' : 'FAIL'} desktop: ${JSON.stringify(result)}`);
  app.exit(ok ? 0 : 1);
}

const pendingSaves = new Map();
let saveDrain = Promise.resolve();
let saveUserData = null;

function enqueueSave(key, value) {
  pendingSaves.set(key, String(value));
  saveDrain = saveDrain.then(async () => {
    while (pendingSaves.size && saveUserData) {
      const [k, v] = pendingSaves.entries().next().value;
      pendingSaves.delete(k);
      await writeSaveAsync(saveUserData, k, v);
    }
  });
}

function flushSavesSync() {
  if (!saveUserData) return;
  for (const [k, v] of pendingSaves) writeSave(saveUserData, k, v);
  pendingSaves.clear();
}

function flushSavesAsync() {
  return saveDrain;
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.on('before-quit', flushSavesSync);
  app.whenReady().then(async () => {
    const userData = (saveUserData = app.getPath('userData'));
    process.on('uncaughtException', (err) => appendCrashLog(userData, 'uncaughtException', err));
    process.on('unhandledRejection', (err) => appendCrashLog(userData, 'unhandledRejection', err));
    app.on('child-process-gone', (_e, details) => appendCrashLog(userData, 'child-process-gone', `${details.type}:${details.reason} (${details.exitCode})`));
    const steam = await initSteam(userData, { enabled: !check });
    protocol.handle(SCHEME, serve);
    ipcMain.on('liminal:quit', () => app.quit());
    ipcMain.on('liminal:fullscreen', (e) => {
      const win = BrowserWindow.fromWebContents(e.sender);
      if (win) toggleFullscreen(win);
    });
    ipcMain.on('liminal:windowSize', (e, w, h) => {
      const win = BrowserWindow.fromWebContents(e.sender);
      if (!win) return;
      const apply = () => {
        if (win.isDestroyed()) return;
        if (win.isMaximized()) win.unmaximize();
        const area = screen.getDisplayMatching(win.getBounds()).workAreaSize;
        // Behold formatet (f.eks. 16:9) også hvis skjermen er 1080 px høy med oppgavelinje.
        const scale = Math.min(1, area.width / w, Math.max(200, area.height - 40) / h);
        win.setContentSize(Math.round(w * scale), Math.round(h * scale));
        win.center();
      };
      if (win.isFullScreen()) {
        win.once('leave-full-screen', apply);
        toggleFullscreen(win);
      } else {
        apply();
      }
    });
    ipcMain.on('liminal:store:loadAll', (e) => {
      e.returnValue = loadAllSaves(userData);
    });
    ipcMain.on('liminal:store:set', (e, key, value) => {
      pendingSaves.delete(key);
      e.returnValue = writeSave(userData, key, value);
    });
    ipcMain.on('liminal:store:setAsync', (_e, key, value) => {
      enqueueSave(key, value);
    });
    ipcMain.on('liminal:achievement', (_e, id) => {
      steam.unlock(id);
    });
    ipcMain.on('liminal:logError', (_e, detail) => {
      appendCrashLog(userData, 'renderer', detail);
    });
    const win = createWindow();
    if (check) win.webContents.once('did-finish-load', () => selfCheck(win));
  });
  app.on('window-all-closed', () => app.quit());
}
