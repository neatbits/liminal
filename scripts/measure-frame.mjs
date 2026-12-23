// Måler bildet i gåmodus med Ultra: GPU-tid per pass (EXT_disjoint_timer_query_webgl2), CPU-tid per bilde og tegnekall, på utvalgte
// Noclip-nivåer (testturen app/#noclip=n), i fire retninger fra startpunktet. Bruker det kraftige skjermkortet, som programmet
// (desktop/main.mjs). Ikke en sjekk: tallene gjelder bare maskinen den kjøres på.
// node scripts/measure-frame.mjs [--intel] [--preset=ultra] [--size=2560x1600] [--shots=mappe] [--cpu] [nivåer …]
// --shots lagrer hvert bilde (før/etter-sammenligning); --cpu skriver de tregeste funksjonene per nivå.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';

const args = process.argv.slice(2);
const option = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const levels = args.filter((a) => /^\d+$/.test(a)).map(Number);
if (!levels.length) levels.push(2, 5, 8, 11, 14, 22, 26, 33, 44, 57, 66, 75);
const [width, height] = option('size', '2560x1600').split('x').map(Number);
const shots = option('shots');
const FRAMES = 40;

const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await launchBrowser({ hardware: true, lowPower: args.includes('--intel'), args: ['--disable-gpu-vsync', '--disable-frame-rate-limit'] });
try {
  const { call, evaluate } = browser;
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const { presetPatch } = await import('../src/core/graphics.js');
  const settings = { sound: false, music: false, photosensitivity: true, grain: 'off', ...presetPatch(option('preset', 'ultra')) };
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', ${JSON.stringify(JSON.stringify(settings))});` });
  if (args.includes('--cpu')) await call('Profiler.enable');
  if (shots) mkdirSync(shots, { recursive: true });
  let shown = false;
  for (const level of levels) {
    await call('Page.navigate', { url: 'about:blank' });
    await call('Page.navigate', { url: `${origin}/app/#noclip=${level}` });
    await waitFor(() => evaluate(`/Test – level ${level}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${level}`, 60000);
    await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
    await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${level} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${level}`, 180000);
    await evaluate('liminal.viewer.walk.session.resume()');
    if (!shown) console.log(await evaluate(`(() => { const gl = liminal.viewer.renderer.getContext(); const d = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(d.UNMASKED_RENDERER_WEBGL) + ' · ' + gl.drawingBufferWidth + '×' + gl.drawingBufferHeight + ' · timer ' + Boolean(gl.getExtension('EXT_disjoint_timer_query_webgl2')); })()`));
    shown = true;
    await new Promise((r) => setTimeout(r, 12000)); // naboene, gjenstandene, lyskartene
    if (args.includes('--cpu')) await call('Profiler.start');
    const rows = await evaluate(`(${probe})(${FRAMES}, ${Boolean(shots)})`);
    if (args.includes('--cpu')) hottest((await call('Profiler.stop')).profile);
    console.log(`\nlevel ${level} · ${rows.theme}`);
    for (const r of rows.views) {
      console.log(`  ${String(r.yaw).padStart(3)}°  GPU ${r.gpu.toFixed(2).padStart(6)} ms  CPU ${r.cpu.toFixed(2).padStart(6)} ms  frame ${r.wall.toFixed(2).padStart(6)} ms  calls ${String(r.calls).padStart(5)}  tris ${(r.triangles / 1e6).toFixed(2)} M  | ${Object.entries(r.passes).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' · ')}`);
      if (shots) writeFileSync(`${shots}/${level}-${r.yaw}.jpg`, Buffer.from(r.image.split(',')[1], 'base64'));
    }
  }
} finally {
  await browser.close();
  await server.close();
}

/** Kjøres i siden. */
async function probe(count, shoot) {
  const v = globalThis.liminal.viewer, r = v.renderer, gl = r.getContext();
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const frame = () => new Promise((ok) => requestAnimationFrame(ok));
  const { passes } = v.postfx.composer;
  const names = passes.map((p) => p.constructor.name.replace(/^_/, '').replace('Pass', ''));
  let queries = [];
  const timed = (name, fn) => {
    const q = gl.createQuery();
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    try { return fn(); } finally { gl.endQuery(ext.TIME_ELAPSED_EXT); queries.push([name, q]); }
  };
  const undo = [];
  passes.forEach((p, i) => {
    const orig = p.render;
    p.render = function (...a) { return timed(`${names[i]}${names[i] === 'Shader' ? i : ''}`, () => orig.apply(this, a)); };
    undo.push(() => delete p.render);
  });
  r.info.autoReset = false;
  const views = [];
  const w = v.walk.walker, yaw0 = w.yaw;
  for (const deg of [0, 90, 180, 270]) {
    w.yaw = yaw0 + (deg * Math.PI) / 180;
    w.pitch = 0;
    for (let i = 0; i < 20; i++) await frame();
    queries = [];
    let cpu = 0;
    const tick = v._tick;
    v._tick = function (t) { const a = performance.now(); tick.call(this, t); cpu += performance.now() - a; };
    r.info.reset();
    const start = performance.now();
    for (let i = 0; i < count; i++) await frame();
    const wall = (performance.now() - start) / count;
    const { calls, triangles } = r.info.render;
    delete v._tick;
    const mine = queries;
    queries = [];
    const sums = {};
    for (const [name, q] of mine) {
      for (let i = 0; i < 500 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); i++) await frame();
      sums[name] = (sums[name] ?? 0) + gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6 / count;
      gl.deleteQuery(q);
    }
    let image;
    if (shoot) { v.postfx.render(5); image = r.domElement.toDataURL('image/jpeg', 0.92); }
    views.push({ yaw: deg, passes: sums, gpu: Object.values(sums).reduce((a, b) => a + b, 0), cpu: cpu / count, wall, calls: Math.round(calls / count), triangles: triangles / count, image });
  }
  w.yaw = yaw0;
  r.info.autoReset = true;
  for (const f of undo) f();
  return { theme: v.explorer.noclip.zones.zone.level.theme, views };
}

function hottest(profile) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const self = new Map(), total = new Map();
  const label = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.replace(/^.*\/(src|deps)\//, '').replace(/\?.*$/, '')}:${n.callFrame.lineNumber + 1}`;
  profile.samples.forEach((id, i) => {
    const dt = (profile.timeDeltas[i + 1] ?? 0) / 1000;
    self.set(label(nodes.get(id)), (self.get(label(nodes.get(id))) ?? 0) + dt);
    const seen = new Set();
    for (let n = id; n !== undefined; n = parent.get(n)) seen.add(label(nodes.get(n)));
    for (const l of seen) total.set(l, (total.get(l) ?? 0) + dt);
  });
  const all = (profile.endTime - profile.startTime) / 1000;
  const top = (m, k) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([l, ms]) => `    ${((ms / all) * 100).toFixed(1).padStart(5)} %  ${l}`).join('\n');
  console.log(`  self:\n${top(self, 14)}\n  total:\n${top(total, 40)}`);
}
