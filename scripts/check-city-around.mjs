// Byen rundt vanlige nivåer (world/city-around.js): et generert nivå per tema bygges, og fra et vindu i ytterveggen sammenlignes
// bildet med og uten byen (level.city = false). Måler bygging og tid per bilde, og legger bildene i node_modules/.cache/.
// Landskapet (meadow): fra midten mot gjerdet, byen som en ring utenfor. terrace-<tema>: ute på en terrasse (gen/terraces.js), skrått
// utover; med :down ned i gatene over rekkverket (world/city-streets.js). node scripts/check-city-around.mjs [--hardware]
// [tema[:himmel[:down]] …]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';

const args = process.argv.slice(2);
const hardware = args.includes('--hardware');
const picked = args.filter((a) => !a.startsWith('--'));
const CASES = picked.length ? picked : ['office:golden', 'school:day', 'pool:golden', 'playroom:dusk', 'ward:night', 'hotel:day', 'meadow:day', 'meadow:dusk', 'terrace-office:golden', 'terrace-hotel:dusk', 'terrace-office:day:down', 'terrace-hotel:night:down'];
const SEEN = 2; // minste snittforskjell (0–255) i vinduet når byen står der

const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
const browser = await launchBrowser({ hardware });
try {
  const { call, evaluate } = browser;
  await call('Emulation.setDeviceMetricsOverride', { width: 1400, height: 850, deviceScaleFactor: 1, mobile: false });
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify({sound:false,music:false,mood:'normal',grain:false,effects:'full',waterReflections:false}));` });
  await call('Page.navigate', { url: `http://127.0.0.1:${server.httpServer.address().port}/app/#example=office` });
  await waitFor(() => evaluate('Boolean(window.liminal?.viewer.world)').catch(() => false), 'viewer');
  await evaluate(`liminal.viewer.renderer.setAnimationLoop(null); liminal.layout.set('3d')`);
  for (const spec of CASES) {
    const [name, sky = 'golden', look = ''] = spec.split(':');
    const [terrace, theme] = name.startsWith('terrace-') ? [true, name.slice(8)] : [false, name];
    const r = await evaluate(`(async () => {
      const [{ generateLevel }, { windows }, { exterior }, { skyCell }] = await Promise.all([import('/src/gen/index.js'), import('/src/core/windows.js'), import('/src/gen/windows.js'), import('/src/core/sky-cells.js')]);
      const open = (l) => l.ceilings.some((c, i) => skyCell(l, i));
      let seed = 7;
      if (${terrace}) while (seed < 80 && !open(generateLevel({ theme: '${theme}', w: 56, h: 44, seed }))) seed++;
      const v = liminal.viewer, gl = v.renderer.getContext(), px = new Uint8Array(4);
      const shot = async (city) => {
        const level = generateLevel({ theme: '${theme}', w: 56, h: 44, seed });
        level.sky = '${sky}';
        if (!city) level.city = false;
        const t0 = performance.now();
        liminal.setLevel(level); await v.world.objects.ready;
        const build = performance.now() - t0;
        v.mode = 'walk'; v.overview.enabled = false; v._applyLook();
        const ws = windows(level).filter((w) => exterior(level, w.x, w.z));
        if (${terrace}) { // midt på terrassen, skrått utover langs fasaden
          const cells = []; level.ceilings.forEach((c, i) => skyCell(level, i) && cells.push(i));
          const i = cells[Math.floor(cells.length / 2)], [x, z] = [i % level.w + 0.5, Math.floor(i / level.w) + 0.5];
          const out = z < level.h / 2 ? -1 : 1;
          if ('${look}' === 'down') { // ved rekkverket, ned i gata
            const edge = out < 0 ? 0.6 : level.h - 0.6;
            v.camera.position.set(x, 1.7, edge); v.camera.lookAt(x + 14, -62, edge + out * 40);
          } else { v.camera.position.set(x - 3, 1.65, z - out * 0.5); v.camera.lookAt(x + 25, 2.5, z + out * 30); }
        } else if (level.theme === 'meadow') { // landskapet: fra midten mot gjerdet i nord, byen som en ring utenfor
          v.world.setOutdoorView?.(true);
          const [x, z] = [level.w / 2, level.h * 0.7];
          v.camera.position.set(x, 2.4, z); v.camera.lookAt(x, 9, -60);
        } else {
          if (!ws.length) return { none: true };
          const win = ws[Math.floor(ws.length / 2)];
          let back = 1;
          while (back < 5 && level.tiles[(win.z + win.n[1] * (back + 1)) * level.w + win.x + win.n[0] * (back + 1)] !== 1) back++;
          const [x, z] = [win.x + 0.5 + win.n[0] * (back + 0.3), win.z + 0.5 + win.n[1] * (back + 0.3)];
          v.camera.position.set(x, win.floor + 1.65, z); v.camera.lookAt(x - win.n[0] * 20, win.floor + 1.8, z - win.n[1] * 20);
        }
        v.world.update(0, [1, 1, 1, 1]); v.postfx.render(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let t1 = performance.now();
        for (let i = 0; i < 90; i++) { v.world.update(0.016 * i, [1, 1, 1, 1]); v.postfx.render(0.016); if (i === 29) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t1 = performance.now(); } }
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const frame = (performance.now() - t1) / 60;
        const c = v.renderer.domElement, ctx = Object.assign(document.createElement('canvas'), { width: 280, height: 170 }).getContext('2d');
        ctx.drawImage(c, 0, 0, 280, 170);
        return { build: Math.round(build), frame: +frame.toFixed(2), city: !!v.world.city, png: c.toDataURL('image/png'),
          pixels: Array.from(ctx.getImageData(0, 0, 280, 170).data) };
      };
      const on = await shot(true);
      if (on.none) return on;
      const off = await shot(false);
      let diff = 0;
      for (let i = 0; i < on.pixels.length; i += 4) for (let k = 0; k < 3; k++) diff += Math.abs(on.pixels[i + k] - off.pixels[i + k]);
      return { ...on, pixels: undefined, plain: off.frame, offCity: off.city, diff: diff / (on.pixels.length / 4 * 3) };
    })()`);
    if (r.none) { console.log(`SKIP ${spec}: no window in the outer wall`); continue; }
    writeFileSync(`node_modules/.cache/city-around-${name}-${sky}${look ? `-${look}` : ''}.png`, Buffer.from(r.png.split(',')[1], 'base64'));
    assert.equal(r.city, true, `${spec}: city around`);
    assert.equal(r.offCity, false, `${spec}: level.city = false`);
    assert.ok(r.diff > SEEN, `${spec}: city seen through the glass (${r.diff.toFixed(2)})`);
    console.log(`PASS ${spec}: city seen (${r.diff.toFixed(1)}), build ${r.build} ms, frame ${r.frame} ms (without ${r.plain} ms)`);
  }
} finally {
  await browser.close();
  await server.close();
}
