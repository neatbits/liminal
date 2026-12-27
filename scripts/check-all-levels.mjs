// Går gjennom Noclip fra nivå til nivå over hver skjøt og sjekker at nivåene står der de skal: ingen deler igjen på gammel plass
// (world/still-matrix.js), noe under føttene, og ingen feil i siden. Tar to bilder per nivå (ved inngangen og midt inne) og samler dem i ark.
// node scripts/check-all-levels.mjs <mappe> [fra] [til] [--hardware]     Hele spillet: del i biter som går samtidig, f.eks. 1 34, 34 67 og 67 100.
import fs from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';
import { presetPatch } from '../src/core/graphics.js';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const [dir, from = 1, to = 100] = [args[0], ...args.slice(1).map(Number)];
if (!dir) throw new Error('Usage: check-all-levels.mjs <folder> [from] [to] [--hardware]');
fs.mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false, hmr: false, watch: null } });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await launchBrowser({ hardware: process.argv.includes('--hardware') });
const { call, evaluate, on, errors } = browser;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const logged = [];
on('Runtime.consoleAPICalled', (e) => { if (e.type === 'error') logged.push(e.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300)); });

// I siden: det som sjekkes i området man står i, og en plass midt inne med fritt utsyn.
const TOOLS = `(async () => {
  const { TILE, getTile } = await import('/src/core/level.js');
  const { groundAt } = await import('/src/core/heights.js');
  const v = liminal.viewer, w = v.walk.walker, zs = v.explorer.noclip.zones, M = v.camera.matrixWorld.constructor;
  const update = w.update;
  w.update = function (dt, ...a) { const x = this.x, z = this.z, r = update.call(this, dt, ...a); if (window.__drive) { this.x = x + window.__drive * dt; this.z = z; } return r; };
  const free = (l, x, z) => getTile(l, x, z) === TILE.FLOOR;
  // Å bli tatt eller falle ut av et bynivå river opp bildet (hud.glitch) og setter en tilbake: det skal ikke skje her.
  let falls = 0, drawn = 0;
  const render = v.postfx.render; v.postfx.render = function (...a) { const r = render.apply(this, a); drawn++; return r; };
  const glitch = v.hud.glitch; v.hud.glitch = function () { falls++; return glitch.call(this); };
  const TOP = 99; // øverste gulv i ruten
  const put = (x, z, yaw) => { w.x = x; w.z = z; w.yaw = yaw; w.pitch = 0; w.vy = 0; w.floorY = groundAt(zs.zone.level, x, z, TOP); };
  window.tour = {
    ready: () => { const near = [zs.c, zs.c + 1].map((i) => zs.list[i]); return near.every((z, k) => (k && zs.zone.last) || (z?.world?.group.parent && !z.reveal)); },
    objects: () => { const o = zs.zone.world.objects; if (!o || o.seen) return !o || o.seen === 2; o.seen = 1; o.ready.then(() => (o.seen = 2)); return false; },
    /** Bare det som fortsatt står feil etter noen TEGNEDE bilder: en gjenstand som nettopp er lastet, får plassen sin i neste bilde. */
    async look() {
      const first = this.scan().off, from = drawn;
      while (first.length && drawn < from + 3) await new Promise((r) => setTimeout(r, 10));
      const now = this.scan();
      const off = now.off.filter(([o]) => first.some(([f]) => f === o)).map(([, text]) => text);
      return { ...now, off: off.slice(0, 4), left: off.length };
    },
    scan() {
      const off = [];
      const walk = (o, parent, n) => { if (o.matrixWorldAutoUpdate === false) return; const local = o.matrixAutoUpdate ? new M().compose(o.position, o.quaternion, o.scale) : o.matrix; const mine = new M().multiplyMatrices(parent, local);
        const d = Math.hypot(...[12, 13, 14].map((k) => mine.elements[k] - o.matrixWorld.elements[k])); if (d > 0.5) off.push([o, n + ':' + (o.name || o.type) + ' ' + d.toFixed(1) + ' m']); for (const c of o.children) walk(c, mine, n); };
      zs.list.forEach((z, i) => z?.world?.group.parent && walk(z.world.group, new M(), i + 1));
      let shown = 0; zs.zone.world.group.traverseVisible((o) => { if (o.isMesh) shown++; });
      const at = zs.zone.world.group.position.toArray();
      return { level: zs.c + 1, theme: zs.zone.level.theme, off, shown, at, falls: falls, y: +w.floorY.toFixed(1), lost: v.renderer.getContext().isContextLost() };
    },
    middle() {
      const l = zs.zone.level, base = groundAt(l, 7.5, (zs.zone.entry ?? w.z) + 1.5, TOP), cx = l.w / 2, cz = l.h / 2; let best = null;
      for (let z = 1; z < l.h - 1; z++) for (let x = 9; x < l.w - 9; x++) {
        if (!free(l, x, z) || !free(l, x, z + 1) || !free(l, x, z - 1) || Math.abs(groundAt(l, x + 0.5, z + 0.5, TOP) - base) > 0.3) continue;
        for (const [dx, dz, yaw] of [[1, 0, -Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, Math.PI], [0, -1, 0]]) {
          let n = 0; while (n < 20 && free(l, x + dx * (n + 1), z + dz * (n + 1))) n++;
          const score = Math.min(n, 14) - Math.hypot(x - cx, z - cz) * 0.25; if (!best || score > best.score) best = { score, x: x + 0.5, z: z + 0.5, yaw };
        }
      }
      if (best) put(best.x, best.z, best.yaw);
      return !!best;
    },
    exit() { const z = zs.zone; put(z.level.w - 6, z.exit + 1.5, -Math.PI / 2); window.__drive = 4; },
    entered: () => { window.__drive = 0; const z = zs.zone; put(7.5, z.entry === null ? w.z : z.entry + 1.5, -Math.PI / 2); },
  };
})()`;
const STUCK = `(() => { const v = liminal.viewer, k = v.walk, w = k.walker, z = v.explorer.noclip.zones.zone; return JSON.stringify({ x: w.x, z: w.z, y: w.floorY, w: z.level.w, exit: z.exit, seams: z.seams, drive: window.__drive, paused: k.paused, mode: v.mode, sea: !!k.sea?.active, plane: !!k.plane?.active, climb: !!k.climb?.active, rider: !!k.rider?.active, frozen: k.frozen, busy: v.explorer.busy, next: !!v.explorer.noclip.zones.list[z.index + 1]?.world }); })()`;
const shots = [];
const shot = async (name) => { const { data } = await call('Page.captureScreenshot', { format: 'jpeg', quality: 72 }); fs.writeFileSync(`${dir}/${name}.jpg`, Buffer.from(data, 'base64')); shots.push([name, data]); };
let failed = 0, fallen = 0;
try {
  await call('Emulation.setDeviceMetricsOverride', { width: 960, height: 540, deviceScaleFactor: 1, mobile: false });
  const settings = { sound: false, music: false, photosensitivity: true, ...presetPatch(process.env.PRESET ?? 'high'), fpsCap: 60 };
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify(${JSON.stringify(settings)}));` });
  await call('Page.navigate', { url: `${origin}/app/#noclip=${from}` });
  await waitFor(() => evaluate(`/Test – level ${from}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), 'test page', 90000);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${from} && !liminal.viewer.explorer.busy`).catch(() => false), 'level', 90000);
  await evaluate('liminal.viewer.walk.session.resume()');
  await evaluate(TOOLS);
  for (let n = from; n <= to; n++) {
    const notes = [];
    const wait = (js, what, ms) => waitFor(() => evaluate(js).catch(() => false), what, ms).catch(() => notes.push(`slow: ${what}`));
    await wait('tour.objects()', 'objects', 12000);
    await sleep(350);
    const near = await evaluate('tour.look()');
    await shot(`${String(n).padStart(3, '0')}a`);
    const middle = await evaluate('tour.middle()');
    if (!middle) notes.push('no open spot in the middle');
    await sleep(500);
    const inside = await evaluate('tour.look()');
    await shot(`${String(n).padStart(3, '0')}b`);
    const problems = [];
    for (const s of [near, inside]) {
      if (s.level !== n) problems.push(`stands in level ${s.level}`);
      if (s.left) problems.push(`${s.left} parts left behind (${s.off.join(', ')})`);
      if (s.shown < 5) problems.push(`only ${s.shown} parts visible`);
      if (s.falls > fallen) { problems.push('fell out and was put back'); fallen = s.falls; }
      if (s.lost) problems.push('graphics context lost');
    }
    problems.push(...errors.splice(0), ...logged.splice(0));
    if (problems.length) failed++;
    console.log(`${problems.length ? 'FAIL' : 'PASS'} ${n} ${near.theme} ${[...new Set(problems)].join(' | ')} ${notes.join(', ')}`);
    if (n === to) break;
    await wait('tour.ready()', 'next level', 15000);
    await evaluate('tour.exit()');
    await waitFor(() => evaluate(`liminal.viewer.explorer.noclip.zones.c + 1 > ${n}`).catch(() => false), `crossing from ${n}`, 20000).catch(async (e) => { throw new Error(`${e.message} ${await evaluate(STUCK)}`); });
    await evaluate('tour.entered()');
  }
} catch (e) {
  failed++;
  console.log('STOPPED', e.message, errors.join(' | '));
} finally {
  // Arkene: 4 × 6 bilder, to per nivå, med navnet på.
  for (let k = 0; k * 24 < shots.length; k++) {
    const cells = shots.slice(k * 24, k * 24 + 24).map(([name, data]) => `<div style="position:relative"><img style="width:400px;height:225px;display:block" src="data:image/jpeg;base64,${data}"><b style="position:absolute;left:4px;top:2px;color:#fff;background:#000;font:bold 18px sans-serif;padding:0 4px">${name}</b></div>`).join('');
    await call('Page.navigate', { url: 'about:blank' });
    await call('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1350, deviceScaleFactor: 1, mobile: false });
    await evaluate(`(async () => { document.body.style.cssText = 'margin:0;background:#000;display:grid;grid-template-columns:repeat(4,400px)'; document.body.innerHTML = ${JSON.stringify(cells)}; await Promise.all([...document.images].map((i) => i.decode())); })()`);
    const { data } = await call('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    fs.writeFileSync(`${dir}/sheet-${String(from).padStart(3, '0')}-${k + 1}.jpg`, Buffer.from(data, 'base64'));
  }
  await browser.close();
  await server.close();
}
console.log(failed ? `${failed} levels with problems` : `All levels ${from}–${to} fine`);
process.exit(failed ? 1 : 0);
