// Måler om Noclip blir tyngre av å gå (lekkasjer): går østover fra ett nivå til et annet og skriver ut minne, ressurser på
// skjermkortet, objekter i scenen og tid per bilde på hvert nivå. Til slutt lastes siden på nytt rett på det siste nivået:
// er tallene der mye lavere enn etter turen, er det turen som samler opp noe, ikke nivået som er tungt.
// node scripts/measure-noclip-growth.mjs [--hardware [--intel]] [fra-nivå] [til-nivå]     PRESET=ultra, WAIT=6000 (høyst ms per nivå)
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';
import { presetPatch } from '../src/core/graphics.js';

const args = process.argv.slice(2);
const [from = 2, to = 14] = args.filter((a) => /^\d+$/.test(a)).map(Number);
const WAIT = Number(process.env.WAIT ?? 6000);
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await launchBrowser({ hardware: args.includes('--hardware'), lowPower: args.includes('--intel') });
const { call, evaluate } = browser;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Før siden: teller byte per tekstur og buffer, og hvor de som lever ble laget.
const TRACK = `(() => {
  const T = window.__track = { tex: new Map(), buf: new Map(), raf: 0 };
  const P = WebGL2RenderingContext.prototype;
  const wrap = (name, after) => { const o = P[name]; P[name] = function (...a) { const r = o.apply(this, a); after.call(this, a, r); return r; }; };
  const bpp = (f) => ({ 0x881A: 8, 0x8814: 16, 0x8C3A: 4, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822F: 4 })[f] ?? 4;
  const bound = (gl, t) => gl.getParameter(t === 0x0DE1 ? gl.TEXTURE_BINDING_2D : t === 0x806F ? gl.TEXTURE_BINDING_3D : t === 0x8C1A ? gl.TEXTURE_BINDING_2D_ARRAY : gl.TEXTURE_BINDING_CUBE_MAP);
  wrap('createTexture', (a, r) => T.tex.set(r, { bytes: 0, size: '', at: new Error().stack.split('\\n').slice(3, 14).map((l) => l.replace(/^.*\\/(src|deps)\\//, '').replace(/\\?[^:]*/, '')).join(' < ') }));
  wrap('deleteTexture', ([t]) => T.tex.delete(t));
  const note = (gl, target, w, h, d, f, levels) => { const e = T.tex.get(bound(gl, target)); if (e) { e.bytes = w * h * d * bpp(f) * (levels > 1 ? 1.33 : 1); e.size = w + 'x' + h + (d > 1 ? 'x' + d : ''); } };
  wrap('texStorage2D', function ([t, l, f, w, h]) { note(this, t, w, h, 1, f, l); });
  wrap('texStorage3D', function ([t, l, f, w, h, d]) { note(this, t, w, h, d, f, l); });
  wrap('texImage2D', function (a) { if (a.length >= 8 && !a[1]) note(this, a[0] >= 0x8515 && a[0] <= 0x851A ? 0x8513 : a[0], a[3], a[4], 1, a[2], 1); });
  let last = null;
  wrap('bindBuffer', ([t, b]) => (last = b));
  wrap('bufferData', ([t, d]) => { if (last) T.buf.set(last, d?.byteLength ?? d ?? 0); });
  wrap('deleteBuffer', ([b]) => T.buf.delete(b));
})();`;

const STATS = `(async () => {
  const v = liminal.viewer, r = v.renderer, zs = v.explorer.noclip.zones, gl = r.getContext();
  let objects = 0; v.scene.traverse(() => objects++);
  const px = new Uint8Array(4);
  r.info.autoReset = false; r.info.reset();
  v.postfx.render(v.time);
  const calls = r.info.render.calls, tris = r.info.render.triangles; r.info.autoReset = true;
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const t0 = performance.now(); let cpu = 0;
  for (let i = 0; i < 20; i++) { const a = performance.now(); v.postfx.render(v.time); cpu += performance.now() - a; }
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const all = (performance.now() - t0) / 20;
  const t1 = performance.now(); for (let i = 0; i < 20; i++) v.walk.update(0.0001, v.camera, v.flicker.values, false); const walk = (performance.now() - t1) / 20;
  const t2 = performance.now(); for (let i = 0; i < 20; i++) v.explorer.update(0.0001); const explorer = (performance.now() - t2) / 20;
  const T = window.__track; let tex = 0, buf = 0; for (const e of T.tex.values()) tex += e.bytes; for (const b of T.buf.values()) buf += b;
  return { level: zs.c + 1, theme: zs.zone.level.theme, worlds: zs.list.filter((z) => z?.world).length, sceneKids: v.scene.children.length, objects, calls, ktris: Math.round(tris / 1000),
    geos: r.info.memory.geometries, texs: r.info.memory.textures, progs: r.info.programs.length, texMB: Math.round(tex / 1e6), bufMB: Math.round(buf / 1e6),
    cpu: +(cpu / 20).toFixed(1), frame: +all.toFixed(1), walk: +walk.toFixed(2), explorer: +explorer.toFixed(2) };
})()`;

// Samme sted og retning hver gang: ved inngangen til nivået, mot øst.
const POSE = `(() => { const v = liminal.viewer, z = v.explorer.noclip.zones.zone, w = v.walk.walker; w.x = 5; w.z = z.entry + 1.5; w.yaw = -Math.PI / 2; w.pitch = 0; })()`;
// Ekte bilder i halvannet sekund: tiden mellom dem, tiden i spilløkka og antall tilbakekall per bilde (løkker som aldri stopper).
const TICK = `new Promise((done) => {
  const v = liminal.viewer, own = v._tick, gaps = [], ticks = []; let last = 0, asked = 0; const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = (f) => { asked++; return raf(f); };
  v._tick = function (t) { const a = performance.now(); own.call(this, t); ticks.push(performance.now() - a); if (last) gaps.push(a - last); last = a; };
  setTimeout(() => { delete v._tick; window.requestAnimationFrame = raf; const mid = (l) => +[...l].sort((a, b) => a - b)[l.length >> 1]?.toFixed(1);
    done({ gap: mid(gaps), worst: +Math.max(...gaps).toFixed(0), tick: mid(ticks), rafs: +(asked / ticks.length).toFixed(1) }); }, 1500);
})`;
/** Minnet i bruk på NVIDIA-kortet (MB), eller null. */
function gpuMemory() {
  try { return Number(execFileSync('nvidia-smi', ['--query-gpu=memory.used', '--format=csv,noheader,nounits']).toString()); } catch { return null; }
}
/** De tyngste funksjonene (egen tid, ms) over to sekunder. */
async function profile() {
  await call('Profiler.enable');
  await call('Profiler.start');
  await sleep(2000);
  const { profile: p } = await call('Profiler.stop');
  const time = new Map(), node = new Map(p.nodes.map((n) => [n.id, n.callFrame]));
  p.samples.forEach((id, i) => { const c = node.get(id), k = c.functionName + ' ' + c.url.replace(/^.*\//, '').replace(/\?.*/, '') + ':' + c.lineNumber; time.set(k, (time.get(k) ?? 0) + p.timeDeltas[i] / 1000); });
  console.log([...time].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, t]) => t.toFixed(0) + ' ' + k).join('\n'));
}
async function open(level) {
  await call('Page.navigate', { url: `${origin}/app/?r=${Math.random()}#noclip=${level}` });
  await waitFor(() => evaluate(`/Test – level ${level}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${level}`, 40000);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${level} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${level}`, 40000);
  await evaluate('liminal.viewer.walk.session.resume()');
  await evaluate(`(() => { const w = liminal.viewer.walk.walker, u = w.update; w.update = function (dt, ...a) { const x = this.x, z = this.z, r = u.call(this, dt, ...a); if (window.__drive) { this.x = x + window.__drive * dt; this.z = z; } return r; }; })()`);
}
/** Til naboene er bygget og lagt inn, eldre områder kastet og gjenstandene på plass (høyst WAIT). */
async function settled() {
  await sleep(1500);
  await waitFor(() => evaluate(`(() => { const zs = liminal.viewer.explorer.noclip.zones; const near = [zs.c - 1, zs.c, zs.c + 1].map((i) => i < 0 ? null : zs.list[i]);
    window.__ok ??= new WeakSet(); for (const z of near) if (z?.world && !z.world.asked) { const w = z.world; w.asked = true; w.objects.ready.then(() => window.__ok.add(w)); }
    return near.every((z, k) => (k === 0 && !z) || (z?.world?.group.parent && !z.reveal && window.__ok.has(z.world))) && zs.list.filter((z) => z?.world).length <= 3; })()`).catch(() => false), 'settled', WAIT).catch(() => console.log('(not settled)'));
}
async function stats(label) {
  await evaluate(POSE);
  await sleep(300);
  const tick = await evaluate(TICK);
  await call('HeapProfiler.collectGarbage');
  const s = await evaluate(STATS);
  const { metrics } = await call('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((e) => [e.name, e.value]));
  console.log(label.padEnd(6), JSON.stringify({ ...s, ...tick, gpuMB: gpuMemory(), arraysMB: Math.round(((await call('Runtime.getHeapUsage')).backingStorageSize ?? 0) / 1e6), heapMB: Math.round(m.JSHeapUsedSize / 1e6), listeners: m.JSEventListeners, nodes: m.Nodes }));
}
const owners = () => evaluate(`(() => { const n = new Map(); for (const e of __track.tex.values()) { const k = e.size + ' ' + e.at; const x = n.get(k) ?? { n: 0, mb: 0 }; x.n++; x.mb += e.bytes / 1e6; n.set(k, x); }
  return [...n].sort((a, b) => b[1].mb - a[1].mb).slice(0, 14).map(([k, x]) => x.n + ' × ' + x.mb.toFixed(0) + ' MB ' + k.slice(0, 420)); })()`);
try {
  await call('Performance.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  const settings = { sound: false, music: false, photosensitivity: true, ...presetPatch(process.env.PRESET ?? 'balanced') };
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `${TRACK} if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify(${JSON.stringify(settings)}));` });
  await open(from);
  for (let n = from; ; n++) {
    await settled();
    await stats('walk');
    if (n >= to) break;
    await evaluate(`(() => { const v = liminal.viewer, z = v.explorer.noclip.zones.zone, w = v.walk.walker; w.x = z.level.w - 6; w.z = z.exit + 1.5; w.yaw = -Math.PI / 2; w.pitch = 0; window.__drive = 3; })()`);
    await waitFor(() => evaluate(`liminal.viewer.explorer.noclip.zones.c + 1 > ${n}`).catch(() => false), `crossing from ${n}`, 20000);
    await evaluate('window.__drive = 0');
  }
  await profile();
  if (process.env.OWNERS) console.log((await owners()).join('\n'));
  await open(to);
  await settled();
  await stats('fresh');
  await profile();
} finally {
  await browser.close();
  await server.close();
}
