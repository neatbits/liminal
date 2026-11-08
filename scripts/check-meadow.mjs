import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';
import { generateLevel } from '../src/gen/index.js';
import { houses } from '../src/core/houses.js';
import { groundAt } from '../src/core/heights.js';
import { encodeLevel } from '../src/core/serialize.js';

// Landskapet (gen/meadow.js, docs/outdoor.md): åpnes som delt rom og bygges uten shaderfeil – himmelkuppelen (world/sky-dome.js),
// takene og bakken utenfor vises i gåmodus og skjules i oversikten, og husene får lys inne og dagslys ute.
export async function checkMeadow(browser, origin) {
  const level = generateLevel({ theme: 'meadow', w: 66, h: 54, seed: 7, name: 'Meadow check' });
  const [house] = houses(level);
  const eye = [house.x1 + 6, house.z1 + 7];
  eye.push(groundAt(level, eye[0], eye[1]) + 1.6);
  await browser.call('Page.navigate', { url: 'about:blank' });
  await browser.call('Page.navigate', { url: `${origin}/app/#room=${await encodeLevel(level)}` });
  await waitFor(() => browser.evaluate('window.liminal?.level.name === "Meadow check" && Boolean(liminal.viewer.world)').catch(() => false), 'the meadow', 120000);
  const result = await browser.evaluate(`(async () => {
    const v = liminal.viewer;
    v.renderer.setAnimationLoop(null); liminal.layout.set('3d');
    await v.world.objects.ready;
    const shown = (name) => v.world.group.children.filter((o) => o.name === name).some((o) => o.visible);
    v.mode = 'overview'; v._applyLook();
    const overview = { roof: shown('roof'), sky: shown('skyDome'), ground: shown('groundFar') };
    v.mode = 'walk'; v.overview.enabled = false; v._applyLook();
    v.camera.position.set(${eye[0]}, ${eye[2]}, ${eye[1]}); v.camera.lookAt(${(house.x0 + house.x1) / 2}, ${house.floor + 2}, ${(house.z0 + house.z1) / 2});
    v.world.update(0, [1, 1, 1, 1], v.camera);
    await new Promise((r) => setTimeout(r, 600)); // himmelbildet lastes
    v.postfx.render(0);
    return {
      overview,
      walk: { roof: shown('roof'), sky: shown('skyDome'), ground: shown('groundFar') },
      png: v.renderer.domElement.toDataURL('image/png').split(',')[1],
      linked: v.renderer.info.programs.every((p) => p.diagnostics?.runnable !== false),
      lost: v.renderer.getContext().isContextLost(),
    };
  })()`);
  assert.deepEqual(result.overview, { roof: false, sky: false, ground: false }, 'the overview shows the houses without roofs, sky or outer ground');
  assert.deepEqual(result.walk, { roof: true, sky: true, ground: true }, 'walking: roofs, sky dome and the ground beyond the map');
  assert.equal(result.linked, true);
  assert.equal(result.lost, false);
  writeFileSync('node_modules/.cache/meadow.png', Buffer.from(result.png, 'base64'));
  assert.deepEqual(browser.errors, []);

  // Noclip, nivå 12 (det første landskapet, gen/noclip-plan.js): gangen er et skur med dør; ute i feltet er naboene skjult, inne i skuret synes de (view3d/zones.js).
  await browser.call('Page.navigate', { url: 'about:blank' });
  await browser.call('Page.navigate', { url: `${origin}/app/#noclip=12` });
  await waitFor(() => browser.evaluate(`/Test – level 12/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), 'the test run page');
  await browser.evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => browser.evaluate('liminal.viewer.explorer.depth === 12 && !liminal.viewer.explorer.busy && liminal.viewer.walk.level.theme === "meadow"').catch(() => false), 'level 12');
  await waitFor(() => browser.evaluate('Boolean(liminal.viewer.explorer.noclip.zones.list[10]?.world)').catch(() => false), 'the level before', 120000);
  const seen = await browser.evaluate(`(async () => {
    const v = liminal.viewer, zones = v.explorer.noclip.zones, wk = v.walk.walker, before = zones.list[10].world.group;
    const at = async (x) => { wk.x = x; await new Promise((r) => setTimeout(r, 400)); return before.visible; };
    const shed = await at(5.5);
    const field = await at(20);
    const back = await at(5.5);
    return { shed, field, back, door: v.walk.level.tiles[(zones.zone.entry + 1) * v.walk.level.w + 8], // gen/zones.js shedFront: midt foran gangen
      linked: v.renderer.info.programs.every((p) => p.diagnostics?.runnable !== false), lost: v.renderer.getContext().isContextLost() };
  })()`);
  assert.deepEqual({ shed: seen.shed, field: seen.field, back: seen.back }, { shed: true, field: false, back: true }, 'the level before shows only from inside the shed');
  assert.equal(seen.door, 4, 'a door in front of the corridor');
  assert.equal(seen.linked, true);
  assert.equal(seen.lost, false);
  assert.deepEqual(browser.errors, []);
  console.log('PASS meadow: sky dome, roofs and outer ground in walk mode only, shaders, screenshot; Noclip level 12 with a shed and hidden neighbours');
}
