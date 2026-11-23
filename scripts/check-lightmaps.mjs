import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createLevel, TILE, LIGHT } from '../src/core/level.js';
import { autoLights } from '../src/core/ops.js';
import { encodeLevel } from '../src/core/serialize.js';
import { waitFor } from './browser-driver.mjs';
import { FADE } from '../src/world/lightmapper.js';

// Lyskartene (grafikkinnstillingen Lighting detail, world/lightmapper.js): regnes ut i bakgrunnen og byttes inn, med
// strømbrudd og blinkende lys; Standard setter de vanlige materialene tilbake. Klippingen i Noclip: check-noclip.mjs. Lysstyrken er omtrent
// den samme som med lyset i hjørnene. Bilder: node_modules/.cache/lightmap-*.png.
export async function checkLightmaps(browser, origin) {
  const { call, evaluate } = browser;
  const l = createLevel({ name: 'Lightmap check', theme: 'backrooms', w: 22, h: 16, height: 2.8 });
  for (let z = 1; z < 15; z++) for (let x = 1; x < 21; x++) l.tiles[z * l.w + x] = TILE.FLOOR;
  for (let z = 4; z < 12; z++) l.tiles[z * l.w + 10] = TILE.WALL; // en vegg som kaster skygge
  autoLights(l, { spacing: 4, state: LIGHT.ON });
  l.lights[7 * l.w + 4] = LIGHT.FLICKER;
  l.spawn = { x: 4.5, z: 7.5, a: -Math.PI / 2 };
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#room=${await encodeLevel(l)}` });
  await waitFor(() => evaluate('Boolean(window.liminal?.viewer.world)').catch(() => false), 'lightmap scene');
  await call('Emulation.setDeviceMetricsOverride', { width: 900, height: 560, deviceScaleFactor: 1, mobile: false });
  await evaluate(`liminal.layout.set('3d')`);
  const result = await evaluate(`(async () => {
    const v = liminal.viewer, gl = v.renderer.getContext();
    v.updateSettings({ effects: 'full', renderScale: 1, vhs: false, grain: false, mood: 'normal', lighting: 'standard' });
    v.renderer.setAnimationLoop(null);
    v.mode = 'walk'; v.overview.enabled = false; v._applyLook();
    v.camera.position.set(4.5, 1.6, 7.5); v.camera.lookAt(16, 0.3, 7.5);
    const mean = () => {
      v.world.update(0, [1, 1, 1, 1]); v.postfx.render(0);
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4 * 200 * 120);
      gl.readPixels((w - 200) >> 1, (h - 120) >> 1, 200, 120, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2];
      return s / (px.length / 4) / 3;
    };
    const floorMaterial = () => { let m = null; v.world.group.traverse((o) => { if (!m && o.isMesh && o.name === 'floor') m = o.material; }); return m; };
    const standard = mean();
    v.updateSettings({ lighting: 'detailed' });
    const t0 = performance.now();
    while (v.world.lightmap.state !== 'ready' && performance.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 30));
    const fading = mean(); // like etter byttet: fortsatt lyset i hjørnene (lyskartet glir inn, FADE)
    await new Promise((r) => setTimeout(r, ${FADE * 1000 + 400}));
    const detailed = mean();
    const lit = floorMaterial();
    v.world.setPower(0.05);
    const dark = mean();
    v.world.setPower(1);
    const programs = v.renderer.info.programs.every((p) => p.diagnostics?.runnable !== false);
    v.updateSettings({ lighting: 'standard' });
    const back = mean();
    const after = floorMaterial();
    return { state: v.world.lightmap.state, stats: v.world.lightmap.stats, standard, fading, detailed, dark, back,
      lightmapped: 'USE_LIGHTMAP' in lit.defines, restored: !('USE_LIGHTMAP' in after.defines), programs };
  })()`);
  writeFileSync('node_modules/.cache/lightmap-detailed.png', Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  assert.equal(result.state, 'ready', `the lightmap is worked out: ${JSON.stringify(result)}`);
  assert.equal(result.lightmapped, true, 'the floor uses the lightmap');
  assert.equal(result.programs, true, 'lightmap shaders link');
  assert.ok(Math.abs(result.fading - result.standard) < result.standard * 0.1, `no jump when the lightmap is swapped in: ${result.standard} → ${result.fading}`);
  assert.ok(Math.abs(result.detailed - result.standard) < result.standard * 0.25, `about as bright as before: ${result.standard} → ${result.detailed}`);
  assert.ok(result.dark < result.detailed * 0.5, `a blackout dims it: ${result.detailed} → ${result.dark}`);
  assert.equal(result.restored, true, 'Standard puts the usual materials back');
  assert.ok(Math.abs(result.back - result.standard) < 2, `and looks as before: ${result.standard} → ${result.back}`);
  assert.deepEqual(browser.errors, []);
  console.log(`PASS lightmaps: worked out in the background (${result.stats.quads} quads, ${result.stats.texels} texels, ${result.stats.ms} ms), blackout, back to standard`);
}
