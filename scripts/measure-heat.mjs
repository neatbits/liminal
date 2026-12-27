// Måler hva Noclip gjør med maskinen over tid, også etter at spillet er lukket: strømgrensen, forbruket og klokken på NVIDIA-kortet,
// CPU-ytelsen (Windows) og bilder per sekund, i faser med ulik bildefrekvens. Står stille på ett nivå, unntatt i fasen walk, som går østover til et nytt nivå omtrent hvert åttende sekund.
// node scripts/measure-heat.mjs [nivå] [faser]     f.eks. 30 cap60:40,cap144:40,pause:20 eller walk:90     SIZE=5120x1440 PRESET=ultra AFTER=15
// Stopper av seg selv når strømgrensen har vært låst lavt (LOW) i fire målinger på rad under last.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';
import { presetPatch } from '../src/core/graphics.js';

const run = promisify(execFile);
const level = Number(process.argv[2] ?? 30);
const phases = (process.argv[3] ?? 'cap60:40,cap144:40,pause:20').split(',').map((p) => p.split(':'));
const [width, height] = (process.env.SIZE ?? '5120x1440').split('x').map(Number);
const AFTER = Number(process.env.AFTER ?? 15);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const QUERY = 'enforced.power.limit,power.draw,clocks.gr,pstate,temperature.gpu,utilization.gpu,clocks_event_reasons.active';
const CPU = "(Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter \"Name='_Total'\" | ForEach-Object { \"$($_.PercentProcessorPerformance) $($_.PercentProcessorTime)\" }) + ' | battery W ' + (Get-CimInstance -Namespace root/wmi -ClassName BatteryStatus | ForEach-Object { ($_.ChargeRate - $_.DischargeRate) / 1000 })";
const LOW = 36; // W: grensen maskinen låser seg på
const started = Date.now();
async function machine() {
  const gpu = await run('nvidia-smi', [`--query-gpu=${QUERY}`, '--format=csv,noheader,nounits']).then((r) => r.stdout.trim(), () => 'n/a');
  const cpu = await run('powershell', ['-NoProfile', '-Command', CPU]).then((r) => r.stdout.trim(), () => 'n/a');
  return `limit,W,MHz,P,C,util,why = ${gpu} | cpu perf% load% = ${cpu}`;
}
/** Sann når grensen har låst seg lavt under last. */
async function watch(label, seconds, fps = null) {
  const end = Date.now() + seconds * 1000;
  let low = 0;
  while (Date.now() < end) {
    const f = fps ? await fps() : null;
    const m = await machine();
    console.log(`${Math.round((Date.now() - started) / 1000)} s`.padEnd(6), label.padEnd(8), f === null ? '' : `${f} fps |`, m);
    low = Number(m.match(/= ([\d.]+)/)?.[1]) < LOW ? low + 1 : 0;
    if (fps && low >= 4) return true;
    await sleep(1000);
  }
  return false;
}

// Settes foran utgangen og går gjennom, som i measure-noclip-growth.mjs.
const WALK = `(() => {
  const v = liminal.viewer, w = v.walk.walker, update = w.update;
  v.settings.fpsCap = 144;
  v.walk.session.resume();
  w.update = function (dt, ...a) { const x = this.x, z = this.z, r = update.call(this, dt, ...a); this.x = x + 3 * dt; this.z = z; return r; };
  const next = () => { const z = v.explorer.noclip.zones.zone; w.x = z.level.w - 6; w.z = z.exit + 1.5; w.yaw = -Math.PI / 2; w.pitch = 0; };
  next();
  setInterval(next, 8000);
})()`;

await watch('before', 6);
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
// Mål hvor fort det går med cap0. Med en grense (cap144) venter hodeløs Chrome 16 ms når et bilde hoppes over, så tallet blir rundt 48 uansett.
// Uten denne holder hodeløs Chrome 60 bilder per sekund uansett.
const browser = await launchBrowser({ hardware: true, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const { call, evaluate } = browser;
try {
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const settings = { sound: false, music: false, photosensitivity: true, waterWaves: 2, ...presetPatch(process.env.PRESET ?? 'ultra'), fpsCap: 30 };
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify(${JSON.stringify(settings)}));` });
  await call('Page.navigate', { url: `${origin}/app/#noclip=${level}` });
  await waitFor(() => evaluate(`/Test – level ${level}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), 'test page', 60000);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${level} && !liminal.viewer.explorer.busy`).catch(() => false), 'level', 60000);
  await evaluate(`(() => { const v = liminal.viewer, r = v.postfx.render; window.__n = 0; v.postfx.render = function (...a) { window.__n++; return r.apply(this, a); }; })()`);
  let last = [0, performance.now()];
  const fps = async () => {
    const n = await evaluate('window.__n');
    const now = performance.now();
    const f = Math.round((n - last[0]) / ((now - last[1]) / 1000));
    last = [n, now];
    return `L${await evaluate('liminal.viewer.explorer.noclip.zones.c + 1')} ${f}`;
  };
  for (const [name, seconds] of phases) {
    if (name === 'pause') await evaluate('liminal.viewer.walk.session.setPaused(true)');
    else if (name === 'walk') await evaluate(WALK);
    else await evaluate(`(() => { liminal.viewer.walk.session.resume(); liminal.viewer.settings.fpsCap = ${Number(name.slice(3))}; })()`);
    await fps();
    if (await watch(name, Number(seconds), fps)) { console.log('LOCKED LOW during', name); break; }
  }
  console.log('paused:', await evaluate('liminal.viewer.walk.paused'), 'size:', await evaluate('liminal.viewer.renderer.domElement.width + "x" + liminal.viewer.renderer.domElement.height'));
} finally {
  await browser.close();
  await server.close();
}
await watch('after', AFTER);
process.exit(0);
