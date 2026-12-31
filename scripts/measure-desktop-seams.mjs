// Måler hakk mellom nivåene i Noclip i selve programmet (Electron, dist/), med en egen datamappe som beholdes mellom kjøringene: der
// ligger skyggeleggerne som er kompilert før, som hos en spiller. Vinduet står utenfor skjermkanten (et skjult vindu får bare ett bilde i sekundet). Kjør `npx vite build` først.
//   node scripts/desktop.mjs scripts/measure-desktop-seams.mjs [fra=1] [skjøter=5] [vent=6000] [størrelse=5120x1440] [grafikk=ultra] [fresh] [gpucanvas]
// gpucanvas: 2D-lerretene på skjermkortet, som før desember 2026 (desktop/main.mjs).
// fresh: tøm mellomlageret for skyggeleggere først (første gang man spiller). Tallene gjelder bare maskinen den kjøres på.
import { app, BrowserWindow, protocol, net } from 'electron';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SCHEME, fileFor } from '../desktop/files.mjs';
import { FAKE_POINTER_LOCK } from './browser-driver.mjs';
import { presetPatch } from '../src/core/graphics.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = { fra: '1', skjøter: '5', vent: '6000', størrelse: '5120x1440', grafikk: 'ultra' };
for (const a of process.argv.slice(2)) { const [k, v] = a.split('='); if (v !== undefined && k in opt) opt[k] = v; }
const data = path.join(root, 'node_modules', '.cache', 'measure-desktop');
if (process.argv.includes('fresh')) for (const d of ['GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'Code Cache', 'ShaderCache']) rmSync(path.join(data, d), { recursive: true, force: true });
app.setPath('userData', data);
protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion'); // vinduet står utenfor skjermen, men skal tegne for fullt
app.commandLine.appendSwitch('force_high_performance_gpu');
if (!process.argv.includes('gpucanvas')) app.commandLine.appendSwitch('disable-accelerated-2d-canvas'); // som desktop/main.mjs
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  protocol.handle(SCHEME, (request) => {
    const file = fileFor(request.url, path.join(root, 'dist'));
    return file ? net.fetch(pathToFileURL(file).toString()) : new Response('', { status: 404 });
  });
  const win = new BrowserWindow({ show: false, x: -20000, y: 0, width: 1440, height: 900, skipTaskbar: true, focusable: false, webPreferences: { backgroundThrottling: false } });
  win.showInactive();
  win.setPosition(-20000, 0);
  const js = (code) => win.webContents.executeJavaScript(code);
  const until = async (code, label, ms = 90000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await js(code).catch(() => false)) return;
    throw new Error(`Timed out: ${label} ${await js('JSON.stringify({ paused: liminal.viewer.walk.paused, mode: liminal.viewer.mode, x: liminal.viewer.walk.walker.x, w: liminal.viewer.explorer.noclip.zones.zone?.level.w, c: liminal.viewer.explorer.noclip.zones.c, frames: window.__p?.f.length, vis: document.visibilityState, focus: document.hasFocus(), locked: !!document.pointerLockElement, dialog: document.querySelector(".modal")?.textContent.slice(0, 80) })')}`);
  };
  const [width, height] = opt.størrelse.split('x').map(Number);
  const settings = JSON.stringify({ sound: false, music: false, photosensitivity: true, ...presetPatch(opt.grafikk) });
  await win.loadURL(`${SCHEME}://liminal/app/index.html`);
  await js(`localStorage.setItem('liminal.settings.v1', ${JSON.stringify(settings)})`);
  win.webContents.debugger.attach('1.3');
  await win.webContents.debugger.sendCommand('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await win.webContents.debugger.sendCommand('Page.enable');
  await win.webContents.debugger.sendCommand('Page.addScriptToEvaluateOnNewDocument', { source: FAKE_POINTER_LOCK });
  await win.loadURL('about:blank');
  await win.loadURL(`${SCHEME}://liminal/app/index.html#noclip=${opt.fra}`);
  await until(`Boolean(document.querySelector('.modal[aria-label="Noclip"] .btn-accent'))`, 'test page');
  await js(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await until(`liminal.viewer.explorer.depth === ${opt.fra} && !liminal.viewer.explorer.busy`, 'first level');
  await js(`(() => { const v = liminal.viewer, P = window.__p = { f: [], cross: [], drive: 0 }; v.walk.session.resume();
    const w = v.walk.walker, up = w.update;
    w.update = function (dt, ...rest) { const [x, z] = [this.x, this.z], r = up.call(this, dt, ...rest); if (P.drive) { this.x = x + P.drive * dt; this.z = z; } return r; };
    const loop = (t) => { P.f.push(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); })()`);
  const state = `(() => { const zs = liminal.viewer.explorer.noclip.zones, n = zs.list[zs.c + 1]; return { t: performance.now(), level: zs.c + 1, built: Boolean(n?.world), inScene: Boolean(n?.world?.group.parent), revealed: Boolean(n?.world) && !n.reveal, heap: Math.round(performance.memory.usedJSHeapSize / 1e6) }; })()`;
  for (let s = 0; s < Number(opt.skjøter); s++) {
    await sleep(Number(opt.vent));
    const at = await js(state);
    await js(`(() => { const v = liminal.viewer, zs = v.explorer.noclip.zones, z = zs.zone, w = v.walk.walker; w.x = z.level.w - 14; w.z = z.exit + 1.5; w.yaw = -Math.PI / 2; w.pitch = 0; __p.drive = 3; })()`);
    await until(`liminal.viewer.explorer.noclip.zones.c + 1 > ${at.level}`, `crossing ${at.level}`, 30000);
    await js(`__p.cross.push(${JSON.stringify(at)}, performance.now())`);
    await sleep(1500);
    await js('__p.drive = 0');
  }
  await sleep(Number(opt.vent));
  const { f, cross } = await js('({ f: __p.f, cross: __p.cross })');
  const d = f.slice(1).map((t, i) => [t - f[i], t]).filter(([, t]) => t > f[0] + 1000);
  const sorted = d.map(([ms]) => ms).sort((a, b) => a - b), pct = (p) => sorted[Math.floor(sorted.length * p)].toFixed(1);
  console.log(`${d.length} frames · median ${pct(0.5)} · p99 ${pct(0.99)} · max ${sorted.at(-1).toFixed(0)} · over 20 ms: ${sorted.filter((x) => x > 20).length} · over 40 ms: ${sorted.filter((x) => x > 40).length}`);
  if (!cross.length) console.log(`standing still, long frames: ${d.filter(([ms]) => ms > 20).map(([ms, at]) => `${ms.toFixed(0)} ms (${((at - f[0]) / 1000).toFixed(1)} s)`).join(', ') || 'none'}`); // skjøter=0: hakk som ikke kommer av skjøtene
  for (let i = 0; i < cross.length; i += 2) {
    const { level, built, inScene, revealed, heap } = cross[i], t = cross[i + 1], end = cross[i + 3] ?? Infinity;
    const long = d.filter(([ms, at]) => ms > 20 && at > t - 4500 && at < Math.min(end - 4500, t + 20000)).map(([ms, at]) => `${ms.toFixed(0)} ms (${((at - t) / 1000).toFixed(1)} s)`);
    console.log(`${level} → ${level + 1}  next level ready before: ${built && inScene && revealed} · heap ${heap} MB · long frames: ${long.join(', ') || 'none'}`);
  }
  app.exit(0);
}).catch((e) => { console.error(e); app.exit(1); });
