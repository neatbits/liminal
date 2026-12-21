// Betongbyen i horisonten (world/skyline.js): flyplassens glassvegg mot rullebanen gjennom døgnet, byen sett fra en annen side,
// og en annen utsikt (kontoret) med level.skyline. Sjekker at shaderen lenker, at byen faktisk tegnes (bildet skiller seg fra
// det uten by i horisonten) og at den bare ses fra vinduene som vender mot den. Bilder: node_modules/.cache/skyline-*.png.
// --hardware: maskinens grafikkdriver. Navn på argumentlinjen velger bilder (f.eks. airport-night).
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';
import { createLevel, TILE } from '../src/core/level.js';
import { paintWindows } from '../src/core/windows.js';
import { levelToJSON } from '../src/core/serialize.js';
import { autoLights } from '../src/core/ops.js';

const [W, H] = [30, 18];
/** Et rom med en lang glassvegg mot nord (z = 0) og noen vinduer mot sør. */
function fixture(theme, sky) {
  const level = createLevel({ theme, w: W, h: H, height: 4 });
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) level.tiles[z * W + x] = TILE.FLOOR;
  paintWindows(level, Array.from({ length: W - 4 }, (_, i) => [i + 2, 0]), true);
  paintWindows(level, [[14, H - 1], [15, H - 1]], true);
  level.sky = sky;
  level.city = false; // silhuetten, ikke den ekte byen rundt (world/city-around.js, scripts/check-city-around.mjs)
  autoLights(level, { spacing: 5, state: 1 });
  return level;
}

const SHOTS = [
  ['airport-day', 'airport', 'day', null],
  ['airport-golden', 'airport', 'golden', null],
  ['airport-dusk', 'airport', 'dusk', null],
  ['airport-night', 'airport', 'night', null],
  ['airport-east', 'airport', 'day', { side: Math.PI / 2, turn: 0 }], // muren på langs
  ['airport-near', 'airport', 'dusk', { dist: 1300, turn: 0.2, seed: 7 }],
  ['pool-far', 'pool', 'golden', { dist: 3200, turn: -0.15 }], // lave bygg: byen over takene
  ['ward-near', 'ward', 'dusk', { dist: 1400, turn: 0.1, seed: 11 }], // husene står foran: byen i glipene og over dem // kontorbyggene i office-utsikten skjuler horisonten
  ['playroom-day', 'playroom', 'day', { dist: 2600, turn: 0.25 }],
];

const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
let browser;
try {
  browser = await launchBrowser({ hardware: process.argv.includes('--hardware') });
  const { call, evaluate, on } = browser, errors = [];
  on('Runtime.consoleAPICalled', (e) => { if (e.type === 'error') errors.push(e.args.map((a) => a.value ?? a.description).join(' ')); });
  await call('Emulation.setDeviceMetricsOverride', { width: 1200, height: 750, deviceScaleFactor: 1, mobile: false });
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify({sound:false,music:false,mood:'normal',grain:false,effects:'full',waterReflections:false}));` });
  await call('Page.navigate', { url: `http://127.0.0.1:${server.httpServer.address().port}/app/#example=office` });
  await waitFor(() => evaluate('Boolean(window.liminal?.viewer.world)').catch(() => false), 'viewer');
  await evaluate(`liminal.viewer.renderer.setAnimationLoop(null); liminal.layout.set('3d')`);
  // Tegner rommet sett fra (x, y, z) mot target: { gray: nedskalert grønnkanal (til sammenligning), png: hele bildet }.
  // Bildet hentes fra lerretet i samme oppgave som tegningen (ellers kan det være tømt).
  const render = (level, eye, target) => evaluate(`(async () => {
    const { levelFromJSON } = await import('/src/core/serialize.js');
    const level = levelFromJSON(${JSON.stringify(levelToJSON(level))});
    level.skyline = ${JSON.stringify(level.skyline ?? null)} ?? undefined;
    level.city = ${JSON.stringify(level.city ?? null)} ?? undefined;
    liminal.setLevel(level);
    const v = liminal.viewer; await v.world.objects.ready;
    v.mode = 'walk'; v.overview.enabled = false; v._applyLook();
    v.camera.position.set(${eye}); v.camera.lookAt(${target}); v.world.update(0, [1, 1, 1, 1]); v.postfx.render(0);
    const src = v.renderer.domElement, c = document.createElement('canvas');
    [c.width, c.height] = [120, 75];
    const g = c.getContext('2d'); g.drawImage(src, 0, 0, 120, 75);
    return { gray: Array.from(g.getImageData(0, 0, 120, 75).data.filter((_, i) => i % 4 === 1)), png: src.toDataURL('image/png') };
  })()`);
  const diff = ({ gray: a }, { gray: b }) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
  const selected = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const out = [W / 2, 1.65, 7], north = [W / 2, 1.7, 0], south = [W / 2, 1.7, H];
  await render(fixture('airport', 'day'), out, north); // første gang: lerretet får størrelsen sin
  for (const [name, theme, sky, skyline] of SHOTS.filter(([n]) => !selected.length || selected.includes(n))) {
    const level = fixture(theme, sky);
    level.skyline = skyline ?? (theme === 'airport' ? { turn: 0 } : undefined);
    const withCity = await render(level, out, north);
    assert.equal(await evaluate('liminal.viewer.renderer.info.programs.every(p => p.diagnostics?.runnable !== false)'), true, `${name}: shaders link`);
    assert.equal(await evaluate(`liminal.viewer.world.group.getObjectByName('windowGlass')?.material.defines.SKYLINE`), 1, `${name}: city in the view`);
    writeFileSync(`node_modules/.cache/skyline-${name}.png`, Buffer.from(withCity.png.split(',')[1], 'base64'));
    const without = await render({ ...level, skyline: false }, out, north);
    const seen = diff(withCity, without);
    assert.ok(seen > 0.1, `${name}: the city changes the view (${seen.toFixed(2)})`);
    console.log(`PASS ${name}: city drawn (mean difference ${seen.toFixed(2)})`);
    if (name === 'airport-day') { // de få vinduene mot sør: ingen by der
      const behind = [W / 2, 1.65, H - 7], plain = { ...level, skyline: false };
      const back = diff(await render(level, behind, south), await render(plain, behind, south));
      const noise = diff(await render(plain, behind, south), await render(plain, behind, south)); // det som skiller to like bilder
      assert.ok(back < noise + 0.05, `no city to the south (${back.toFixed(3)}, noise ${noise.toFixed(3)})`);
      console.log(`PASS ${name}: nothing through the windows facing away (${back.toFixed(3)}, noise ${noise.toFixed(3)})`);
    }
  }
  assert.equal(await evaluate('liminal.viewer.renderer.getContext().isContextLost()'), false, 'live graphics context');
  assert.deepEqual(errors.filter((e) => /shader|webgl|glsl/i.test(e)), [], 'no shader errors');
  assert.deepEqual(browser.errors, []);
} finally {
  await browser?.close();
  await server.close();
}
