// Måler hakk når man går mellom områdene i Noclip (view3d/zones.js): en testtur (app/#noclip=n) der gåeren styres østover
// gjennom skjøtene med ekte bildeløkke, mens et CPU-profil (CDP Profiler) går. Hvert lange bilde får funksjonene som brukte
// tiden (total tid i bildet, også i kall under). Ikke en sjekk: tallene gjelder bare maskinen den kjøres på.
// node scripts/measure-noclip-seams.mjs [--hardware [--intel]] [fra-nivå] [antall skjøter]
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';
import { presetPatch } from '../src/core/graphics.js';

const args = process.argv.slice(2);
const nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
const [from = 2, seams = 4] = nums;
const LONG = Number(process.env.LONG ?? 34); // ms: et bilde lengre enn dette regnes som et hakk
const WAIT = Number(process.env.WAIT ?? 9000); // ms i hvert område før man går videre (bakgrunnsbyggingen får tid)
const [W, H] = (process.env.SIZE ?? '1920x1080').split('x').map(Number); // SIZE=5120x1440
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await launchBrowser({ hardware: args.includes('--hardware'), lowPower: args.includes('--intel') });
try {
  const { call, evaluate } = browser;
  const settings = { sound: false, music: false, photosensitivity: true, ...presetPatch(process.env.PRESET ?? 'balanced') }; // PRESET=ultra (core/graphics.js)
  await call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify(${JSON.stringify(settings)}));` });
  await call('Page.navigate', { url: `${origin}/app/#noclip=${from}` });
  await waitFor(() => evaluate(`/Test – level ${from}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${from}`, 60000);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${from} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${from}`, 180000);
  await evaluate('liminal.viewer.walk.session.resume()');
  const info = await evaluate(`(() => { const v = liminal.viewer; const gl = v.renderer.getContext(); const d = gl.getExtension('WEBGL_debug_renderer_info');
    return { gpu: (d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?') + ' · parallel compile ' + Boolean(gl.getExtension('KHR_parallel_shader_compile')) + ' · checkShaderErrors ' + v.renderer.debug.checkShaderErrors, settings: JSON.stringify(v.settings) }; })()`);
  console.log('GPU', info.gpu);

  // Hendelser (merker i tidslinjen), bildene og styringen av gåeren.
  await evaluate(`(async () => {
    const { Zones } = await import('/src/view3d/zones.js');
    const P = window.__probe = { frames: [], marks: [], drive: null };
    const mark = (name) => P.marks.push({ name, t: performance.now() });
    for (const name of ['_assemble', '_cross', '_drop', '_make', '_arrived', '_askMeshes']) {
      const orig = Zones.prototype[name];
      Zones.prototype[name] = function (...a) { const t = performance.now(); try { return orig.apply(this, a); } finally {
        P.marks.push({ name, t, dur: performance.now() - t, arg: typeof a[0] === 'number' ? a[0] : a[0]?.id ?? (a[0]?.level?.name) }); } };
    }
    const w = liminal.viewer.walk.walker, upd = w.update;
    w.update = function (dt, ...rest) {
      const [x0, z0] = [this.x, this.z];
      const r = upd.call(this, dt, ...rest);
      if (P.drive) { this.x = x0 + P.drive * dt; this.z = z0; }
      return r;
    };
    // Skyggeleggere som kompileres midt i et bilde (three.js venter på dem i getProgramInfoLog), og store opplastinger.
    const r = liminal.viewer.renderer, gl = r.getContext();
    P.gl = [];
    const tail = (key) => key.split(',').slice(-90);
    // Hvem som bruker programmet: stien av navn opp til scenen, og materialets type/navn.
    const users = (prog) => {
      const out = [];
      liminal.viewer.scene.traverse((o) => {
        if (out.length > 2 || !o.material) return;
        for (const m of [o.material].flat()) if (r.properties.get(m)?.currentProgram === prog) {
          const path = [];
          for (let p = o; p && path.length < 5; p = p.parent) path.push(p.name || p.type);
          out.push(m.type + (m.name ? '"' + m.name + '"' : '') + (m.defines ? '{' + Object.keys(m.defines).join('|') + '}' : '') + ' @ ' + path.join('<'));
        }
      });
      // Noen egne uniformer fra kildeteksten, og (når ingen i scenen bruker det) målet det tegnes til.
      const src = gl.getShaderSource(prog.fragmentShader) ?? '';
      const own = [...new Set([...src.matchAll(/^uniform \\w+ (u\\w+)/gm)].map((m) => m[1]))].slice(0, 8).join('|');
      if (out.length) return out.join(' ; ') + ' [' + own + ']';
      const rt = r.getRenderTarget();
      return 'no user, target ' + (rt ? rt.width + '×' + rt.height + (rt.isWebGLCubeRenderTarget ? ' cube' : '') : 'screen') + ', ' + own;
    };
    // Alle programmer som er laget (også de som er kastet), og om de ble laget av compile/compileAsync.
    const made = [];
    let compiling = 0;
    const push = r.info.programs.push;
    r.info.programs.push = function (...ps) {
      for (const p of ps) made.push({ p, key: p.cacheKey, t: performance.now(), pre: compiling > 0 });
      return push.apply(this, ps);
    };
    for (const fn of ['compile', 'compileAsync']) {
      const orig = r[fn].bind(r);
      r[fn] = (...a) => { compiling++; try { return orig(...a); } finally { compiling--; } };
    }
    const ids = (key) => key.split(',', 2).join();
    const why = (prog) => {
      const mine = tail(prog.cacheKey), head = ids(prog.cacheKey);
      const self = made.find((m) => m.p === prog);
      let best = null, same = -1;
      for (const m of made) {
        if (m.p === prog || ids(m.key) !== head) continue;
        const t = tail(m.key), n = t.filter((x, k) => x === mine[k]).length;
        if (n > same) [best, same] = [m, n];
      }
      const at = (m) => 'made ' + (m.t / 1000).toFixed(2) + 's' + (m.pre ? ' in compile' : '');
      const who = users(prog) + (self ? ' (' + at(self) + ')' : '');
      if (!best) return 'new: ' + who;
      const t = tail(best.key);
      return 'variant of one ' + at(best) + ': ' + mine.map((x, k) => x !== t[k] ? (k - mine.length) + ':' + (t[k] ?? '').slice(0, 30) + '→' + x.slice(0, 30) : null).filter(Boolean).join(' ').slice(0, 300) + ' · ' + who;
    };
    for (const fn of ['getProgramInfoLog', 'getShaderInfoLog', 'getProgramParameter']) {
      const orig = gl[fn].bind(gl);
      gl[fn] = (obj, ...a) => {
        const t = performance.now(), res = orig(obj, ...a), dt = performance.now() - t;
        if (dt > 3) {
          const prog = fn !== 'getShaderInfoLog' && r.info.programs.find((p) => p.program === obj);
          P.gl.push({ t, dt, what: fn, name: prog ? (prog.name || '?') : '', why: prog ? why(prog) : '' });
        }
        return res;
      };
    }
    for (const fn of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'texImage3D', 'texSubImage3D', 'bufferData', 'generateMipmap']) {
      const orig = gl[fn].bind(gl);
      gl[fn] = (...a) => {
        const t = performance.now(), res = orig(...a), dt = performance.now() - t;
        if (dt > 8) {
          const src = a.find((x) => x && typeof x === 'object' && 'width' in x);
          const size = src ? src.width + '×' + src.height : a.filter((x) => typeof x === 'number').slice(2, 5).join('×');
          P.gl.push({ t, dt, what: fn, name: size + (a[0]?.byteLength ? ' ' + (a[1]?.byteLength ?? '') : '') });
        }
        return res;
      };
    }
    const loop = (t) => { P.frames.push(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    window.__probeMarker = function __probeMarker() { const t = performance.now(); while (performance.now() - t < 30); return t; };
  })()`);

  // TRACE=1: også en Chrome-sporing (GPU-prosessen), for bilder der hovedtråden står stille.
  let traced;
  if (process.env.TRACE) {
    traced = new Promise((resolve) => browser.on('Tracing.tracingComplete', ({ stream }) => resolve(stream)));
    await call('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { includedCategories: (process.env.TRACE_CATS ?? 'gpu,gpu.angle,toplevel').split(',') } });
  }
  await call('Profiler.enable');
  await call('Profiler.setSamplingInterval', { interval: 300 });
  await call('Profiler.start');
  const markerAt = await evaluate('__probeMarker()');
  for (let s = 0; s < seams; s++) {
    await new Promise((r) => setTimeout(r, WAIT));
    // Til gangen ut, et stykke før skjøten, og gå østover gjennom den (3 m/s, litt raskere enn å gå).
    const at = await evaluate(`(() => { const v = liminal.viewer, zs = v.explorer.noclip.zones, z = zs.zone, w = v.walk.walker;
      w.x = z.level.w - 14; w.z = z.exit + 1.5; w.yaw = -Math.PI / 2; w.pitch = 0;
      __probe.marks.push({ name: 'walk', t: performance.now(), arg: zs.c + 1 }); __probe.drive = 3; return zs.c + 1; })()`);
    await waitFor(() => evaluate(`liminal.viewer.explorer.noclip.zones.c + 1 > ${at}`).catch(() => false), `crossing from level ${at}`, 30000);
    await new Promise((r) => setTimeout(r, 1500));
    await evaluate('__probe.drive = 0');
    console.log(`level ${at} → ${at + 1}`);
  }
  await new Promise((r) => setTimeout(r, WAIT));
  const { profile } = await call('Profiler.stop');
  const probe = await evaluate('({ frames: __probe.frames, marks: __probe.marks, gl: __probe.gl })');
  writeFileSync('node_modules/.cache/noclip-seams.cpuprofile', JSON.stringify(profile));
  if (traced) {
    await call('Tracing.end');
    const stream = await traced;
    let text = '';
    for (let r; !(r = await call('IO.read', { handle: stream, size: 1 << 20 })).eof || r.data;) { text += r.base64Encoded ? Buffer.from(r.data, 'base64').toString() : r.data; if (r.eof) break; }
    writeFileSync('node_modules/.cache/noclip-seams.trace.json', text);
    const events = JSON.parse(text).traceEvents ?? JSON.parse(text);
    const names = new Map(events.filter((e) => e.name === 'process_name').map((e) => [e.pid, e.args.name]));
    const threads = new Map(events.filter((e) => e.name === 'thread_name').map((e) => [`${e.pid}:${e.tid}`, e.args.name]));
    console.log('\nlongest trace slices (≥ 80 ms):');
    for (const e of events.filter((e) => e.ph === 'X' && e.dur >= 80000).sort((a, b) => b.dur - a.dur).slice(0, 40)) {
      console.log(`   ${(e.dur / 1000).toFixed(0).padStart(6)} ms  ${names.get(e.pid)} / ${threads.get(`${e.pid}:${e.tid}`)}  ${e.name}  ${JSON.stringify(e.args ?? {}).slice(0, 120)}`);
    }
  }
  report(profile, probe, markerAt);
} finally {
  await browser.close();
  await server.close();
}

function report(profile, { frames, marks, gl }, markerAt) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  // Tidspunktene i profilet (µs) → performance.now() (ms), via merket (en travel løkke på 30 ms).
  const times = [];
  let t = profile.startTime;
  for (let i = 0; i < profile.samples.length; i++) times.push((t += profile.timeDeltas[i]));
  const isMarker = (id) => { for (let n = id; n !== undefined; n = parent.get(n)) if (nodes.get(n).callFrame.functionName === '__probeMarker') return true; return false; };
  const first = profile.samples.findIndex(isMarker);
  const shift = markerAt - times[first] / 1000;
  const label = (n) => { const f = n.callFrame; return `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/src\//, '').replace(/\?.*$/, '')}:${f.lineNumber + 1}`; };
  const IDLE = new Set(['(idle)', '(program)', '(garbage collector)', '(root)']);
  const long = [];
  for (let i = 1; i < frames.length; i++) if (frames[i] - frames[i - 1] > LONG) long.push([frames[i - 1], frames[i]]);
  const deltas = frames.slice(1).map((f, i) => f - frames[i]).sort((a, b) => a - b);
  const pct = (p) => deltas[Math.floor(deltas.length * p)]?.toFixed(1);
  console.log(`\n${frames.length} frames · median ${pct(0.5)} ms · p95 ${pct(0.95)} · p99 ${pct(0.99)} · max ${deltas.at(-1)?.toFixed(1)} · ${long.length} over ${LONG} ms`);
  const near = (a, b) => marks.filter((m) => m.t + (m.dur ?? 0) >= a - 5 && m.t <= b).map((m) => `${m.name}${m.arg !== undefined ? `(${m.arg})` : ''}${m.dur ? ` ${m.dur.toFixed(0)}ms` : ''}`);
  const all = new Map();
  for (const [a, b] of long) {
    const total = new Map(), self = new Map();
    let gc = 0, program = 0;
    for (let i = 0; i < times.length; i++) {
      const at = times[i] / 1000 + shift;
      if (at < a || at > b) continue;
      const dt = profile.timeDeltas[i + 1] / 1000 || 0.3;
      const leaf = nodes.get(profile.samples[i]);
      if (leaf.callFrame.functionName === '(garbage collector)') gc += dt;
      if (leaf.callFrame.functionName === '(program)') program += dt;
      if (!IDLE.has(leaf.callFrame.functionName)) self.set(label(leaf), (self.get(label(leaf)) ?? 0) + dt);
      const seen = new Set();
      for (let n = profile.samples[i]; n !== undefined; n = parent.get(n)) {
        const node = nodes.get(n);
        if (IDLE.has(node.callFrame.functionName)) continue;
        const l = label(node);
        if (seen.has(l)) continue;
        seen.add(l);
        total.set(l, (total.get(l) ?? 0) + dt);
      }
    }
    const top = [...total].filter(([l]) => !/^(_tick|\(anon\) |loop )/.test(l)).sort((x, y) => y[1] - x[1]).slice(0, 10);
    const leaves = [...self].sort((x, y) => y[1] - x[1]).slice(0, 5);
    for (const [l, ms] of leaves) all.set(l, (all.get(l) ?? 0) + ms);
    console.log(`\n${(b - a).toFixed(0)} ms at ${(b / 1000).toFixed(2)} s  [${near(a, b).join(', ')}]  gc ${gc.toFixed(0)} · program ${program.toFixed(0)}`);
    for (const [l, ms] of top) console.log(`   ${ms.toFixed(1).padStart(6)}  ${l}`);
    for (const g of gl.filter((g) => g.t >= a && g.t <= b)) console.log(`   GL ${g.what} ${g.dt.toFixed(0)}ms ${g.name} ${g.why ?? ''}`);
    console.log(`   self: ${leaves.map(([l, ms]) => `${l.split(' ')[0]} ${ms.toFixed(0)}`).join(' · ')}`);
  }
  console.log('\nself time in long frames, all:');
  for (const [l, ms] of [...all].sort((x, y) => y[1] - x[1]).slice(0, 20)) console.log(`   ${ms.toFixed(0).padStart(6)}  ${l}`);
  console.log('\nGL calls over the limit:');
  for (const g of gl) console.log(`   ${(g.t / 1000).toFixed(2)}s ${g.what} ${g.dt.toFixed(0)}ms ${g.name} ${g.why ?? ''}`);
  console.log('\nmarks:', marks.filter((m) => m.dur > 5 || m.name === 'walk').map((m) => `${(m.t / 1000).toFixed(2)}s ${m.name}(${m.arg ?? ''}) ${m.dur?.toFixed(0) ?? ''}`).join('\n  '));
}
