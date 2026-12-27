// De sjeldne nivåene (gen/rare-levels.js) i produksjonsbygget: hvert bygges og tegnes i gåmodus uten shaderfeil
// (skjermbilder: node_modules/.cache/rare-*.png). Trapperommet: opp gjennom sikksakken, og opp fra etasje 2 er man i etasje 1
// igjen (wrap, view3d/storeys.js) – dørene der oppe er låst. Glassbroen: gangen flytter en tilbake 48 m et par ganger, og
// bildet er det samme før og etter (byen gjentar seg, core/window-views.js period), før man kommer fram.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { mulberry32 } from '../src/core/rng.js';
import { encodeLevel } from '../src/core/serialize.js';
import { dunesLevel } from '../src/gen/dunes.js';
import { cisternLevel } from '../src/gen/cistern.js';
import { stairwellLevel } from '../src/gen/stairwell.js';
import { skybridgeLevel } from '../src/gen/skybridge.js';
import { lotLevel } from '../src/gen/empty-lot.js';
import { whiteoutLevel } from '../src/gen/whiteout.js';
import { atriumLevel } from '../src/gen/atrium.js';
import { waitFor } from './browser-driver.mjs';

/** Åpner rommet som delt rom, legger tilbake det delingen ikke tar med (extra), og går inn i gåmodus. */
async function open(browser, origin, level, extra) {
  const { call, evaluate } = browser;
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#room=${await encodeLevel(level)}` });
  await waitFor(() => evaluate(`window.liminal?.level.name === ${JSON.stringify(level.name)} && Boolean(liminal.viewer.world)`).catch(() => false), level.name, 120000);
  await evaluate(`(() => { const room = liminal.level; const extra = ${JSON.stringify(extra)};
    Object.assign(room, extra.room ?? {}); (extra.storeys ?? []).forEach((s, k) => Object.assign(room.storeys[k], s));
    liminal.layout.set('3d'); liminal.viewer.settings.mood = 'normal'; liminal.viewer.setLevel(room); liminal.viewer.enterWalk(); })()`);
  await evaluate(`document.querySelector('[data-act="resume"]')?.click()`);
  await evaluate('new Promise((r) => setTimeout(r, 500))'); // oppsettet (3D alene) legger seg før bildene
  await evaluate(`(() => { const v = liminal.viewer; v.renderer.setAnimationLoop(null);
    window.__walk = (yaw, frames, until, each) => { v.walk.session.resume(); v.walk.input.consumeLook();
      const w = v.walk.walker; w.yaw = yaw; w.pitch = 0; v.walk.input.keys.add('KeyW');
      for (let i = 0; i < frames && !until(); i++) { const x = w.x; v.walk.update(1 / 60, v.camera, v.flicker.values, []); v.storeys.follow(); each?.(x, w.x); }
      v.walk.input.keys.clear(); w.vx = w.vz = 0; };
    window.__frame = async (x, z, floorY, yaw, pitch) => { const w = v.walk.walker; Object.assign(w, { x, z, floorY, yaw, pitch }); v._resize();
      v.walk.update(1 / 600, v.camera, v.flicker.values, []); v.world.update(2, [1, 1, 1, 1], v.camera);
      v.storeys.update(2, [1, 1, 1, 1], v.camera, [1, 1, 1]); await v.world.objects.ready; v.postfx.render(2);
      return v.renderer.domElement.toDataURL('image/png'); }; })()`);
}

async function shot(browser, name, view) {
  const url = await browser.evaluate(`__frame(${view.join(', ')})`);
  writeFileSync(`node_modules/.cache/rare-${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  assert.equal(await browser.evaluate('liminal.viewer.renderer.info.programs.every((p) => p.diagnostics?.runnable !== false)'), true, `${name}: shaders`);
  assert.equal(await browser.evaluate('liminal.viewer.renderer.getContext().isContextLost()'), false);
  return url;
}

/** Testtur i Noclip til nivå depth (app/#noclip=N): området har temaet og tegnes uten shaderfeil. */
async function noclipTrip(browser, origin, depth, theme) {
  const { call, evaluate } = browser;
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#noclip=${depth}` });
  await waitFor(() => evaluate(`/Test – level ${depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test run ${depth}`);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy && liminal.viewer.walk.level.theme === '${theme}'`).catch(() => false), `Noclip level ${depth}`, 120000);
  await evaluate(`(() => { const v = liminal.viewer; v.renderer.setAnimationLoop(null); v.walk.session.resume(); v.postfx.render(1); })()`);
  assert.equal(await evaluate('liminal.viewer.renderer.info.programs.every((p) => p.diagnostics?.runnable !== false)'), true, `Noclip ${depth}: shaders`);
}

export async function checkRareLevels(browser, origin) {
  const { evaluate } = browser;
  // Dynene og cisternen: bygges og tegnes.
  const dunes = dunesLevel(mulberry32(4), 'Rare dunes');
  await open(browser, origin, dunes, {});
  await shot(browser, 'dunes', [dunes.spawn.x, dunes.spawn.z, 'liminal.viewer.walk.walker.floorY', dunes.spawn.a, 0.05]);
  const cistern = cisternLevel(mulberry32(4), 'Rare cistern');
  await open(browser, origin, cistern, {});
  await evaluate(`__walk(-Math.PI / 2, 240, () => false)`); // ut i vannet
  assert.ok(await evaluate('liminal.viewer.walk.walker.floorY < -0.1'), 'wading in the cistern');
  await shot(browser, 'cistern', [cistern.spawn.x + 4, cistern.h / 2 + 0.3, 'liminal.viewer.walk.walker.floorY', -Math.PI / 2 + 0.3, 0]);

  // Parkeringsplassen, snøfeltet og glassgården: bygges og tegnes (lyktene lyser i skumringen, himmelen er hvit, kuppelen og fontenen).
  for (const [name, make] of [['lot', lotLevel], ['whiteout', whiteoutLevel], ['atrium', atriumLevel]]) {
    const level = make(mulberry32(4), `Rare ${name}`);
    await open(browser, origin, level, {});
    await shot(browser, name, [level.spawn.x, level.spawn.z, 'liminal.viewer.walk.walker.floorY', level.spawn.a, 0.08]);
  }

  // Trapperommet: opp to ganger rundt, og man er i etasje 1 i stedet for 3.
  const stair = stairwellLevel(mulberry32(4), 'Rare stairwell');
  await open(browser, origin, stair, { room: { wrap: stair.wrap }, storeys: stair.storeys.map(() => ({ sealed: true })) });
  const leg = (yaw, until) => evaluate(`__walk(${yaw}, 900, () => ${until})`);
  const S = 'liminal.viewer.storeys';
  const W = 'liminal.viewer.walk.walker';
  const round = async () => { // fra sørvest i en partallsetasje: nord, øst opp løpet, sør, vest opp løpet
    await leg(0, `${W}.z < 1.6`);
    await leg(-Math.PI / 2, `${W}.x > 9.6`);
    await leg(Math.PI, `${W}.z > 6.4`);
    await leg(Math.PI / 2, `${W}.x < 1.4`);
  };
  await round();
  assert.equal(await evaluate(`${S}.current`), 2, 'two flights up');
  await shot(browser, 'stairwell', [1.6, 1.9, 0, -Math.PI / 2 + 0.25, 0.3]); // ved foten av løpet, opp trappen
  const before = await evaluate(`${S}.at[${S}.current]`);
  await leg(0, `${W}.z < 1.6`);
  await leg(-Math.PI / 2, `${W}.x > 9.6`);
  const wrapped = await evaluate(`({ k: ${S}.current, floorY: ${W}.floorY, base: liminal.viewer.walk.base, visible: ${S}.all.map((w) => w.group.visible) })`);
  assert.equal(wrapped.k, 1, `up from floor 3 is floor 2 again: ${JSON.stringify(wrapped)}`);
  assert.ok(Math.abs(wrapped.floorY) < 0.05, JSON.stringify(wrapped));
  assert.ok(wrapped.base < before, JSON.stringify(wrapped));
  assert.deepEqual(wrapped.visible, [true, true, true, false, false]);
  // Dørene der oppe er låst: E leder ingen steder.
  await evaluate(`(() => { const v = liminal.viewer; window.__exited = false; v.walk.onExit = () => (window.__exited = true);
    Object.assign(v.walk.walker, { x: 9.5, z: 4.5, yaw: -Math.PI / 2 }); v.walk.useDoor(); })()`);
  assert.equal(await evaluate('liminal.viewer.walk.level.sealed && !window.__exited'), true, 'locked doors upstairs');

  // Glassbroen: gangen flytter en tilbake (minst to ganger), og kommer fram til slutt.
  const bridge = skybridgeLevel(mulberry32(4), 'Rare skybridge');
  await open(browser, origin, bridge, { room: { endless: bridge.endless } });
  const loop = await evaluate('liminal.viewer.walk.loops.loops[0] ?? null');
  assert.ok(loop && loop.shift === 48, `one endless corridor: ${JSON.stringify(loop)}`);
  const a = await shot(browser, 'skybridge', [loop.mid + 0.2, 6.5, 0, -Math.PI / 2 + 0.5, 0]);
  const b = await shot(browser, 'skybridge-back', [loop.mid + 0.2 - 48, 6.5, 0, -Math.PI / 2 + 0.5, 0]);
  const diff = await evaluate(`(async () => {
    const load = (u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = u; });
    const [p, q] = await Promise.all([load(${JSON.stringify(a)}), load(${JSON.stringify(b)})]);
    // Samme lille størrelse for begge: oppløsningen kan endre seg mellom bildene (view3d/display.js).
    const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d');
    g.drawImage(p, 0, 0, 320, 200); const d1 = g.getImageData(0, 0, 320, 200).data; g.drawImage(q, 0, 0, 320, 200); const d2 = g.getImageData(0, 0, 320, 200).data;
    let sum = 0; for (let i = 0; i < d1.length; i += 4) sum += Math.abs(d1[i] - d2[i]) + Math.abs(d1[i + 1] - d2[i + 1]) + Math.abs(d1[i + 2] - d2[i + 2]);
    return sum / (d1.length / 4) / 3; })()`);
  assert.ok(diff < 6, `the view 48 m back looks the same (mean difference ${diff.toFixed(2)})`);
  await evaluate(`Object.assign(${W}, { x: 2.5, z: 6.5, floorY: 0 }); window.__jumps = 0`);
  await evaluate(`__walk(-Math.PI / 2, 20000, () => ${W}.x > ${bridge.w - 6}, (x0, x1) => { if (x1 < x0 - 10) window.__jumps++; })`);
  const end = await evaluate(`({ x: ${W}.x, jumps: window.__jumps })`);
  assert.ok(end.x > bridge.w - 6 && end.jumps >= 2, `across the bridge after ${end.jumps} jumps back: ${JSON.stringify(end)}`);
  // I Noclip: cisternen (67), glassbroen (71, uten tilbakeflytting i Noclip, og man kommer over til neste nivå) og dynene (90).
  await noclipTrip(browser, origin, 67, 'cistern');
  await noclipTrip(browser, origin, 90, 'dunes');
  await noclipTrip(browser, origin, 24, 'atrium');
  await noclipTrip(browser, origin, 96, 'whiteout');
  await noclipTrip(browser, origin, 49, 'lot');
  // Havet (78): om bord fra bryggen, et stykke ut med full gass, havet utenfor kartet og kroppen ved roret (view3d/sea-boat.js).
  await noclipTrip(browser, origin, 78, 'sea');
  const sea = await evaluate(`(() => { const v = liminal.viewer, walk = v.walk, w = walk.walker, b = v.world.sea.boat, x0 = b.x;
    [w.x, w.z, w.floorY] = [b.x - 1.5, b.z - 2.6, 0.02]; walk.useDoor(); const boarded = walk.sea.active; walk.input.keys.add('KeyW');
    for (let k = 0; k < 90; k++) { v.time += 1 / 30; v.world.update(v.time, v.flicker.values, v.camera); walk.update(1 / 30, v.camera, v.flicker.values, []); }
    walk.input.keys.clear(); v.postfx.render(v.time); const out = { boarded, moved: b.x - x0, far: Boolean(v.world.water.far), body: v.body.group.visible };
    walk.sea.release(); return out; })()`);
  assert.ok(sea.boarded && sea.moved > 3 && sea.far && sea.body, `the boat on the sea: ${JSON.stringify(sea)}`);
  await noclipTrip(browser, origin, 71, 'skybridge');
  const trip = await evaluate(`(() => { const v = liminal.viewer, w = v.walk.walker, ex = v.explorer; let jumps = 0;
    const loops = v.walk.loops?.loops.length ?? 0; w.z = 6.5; w.yaw = -Math.PI / 2; w.pitch = 0; v.walk.input.keys.add('KeyW');
    for (let i = 0; i < 24000 && w.x < v.walk.level.w - 12; i++) { const x = w.x; v.walk.update(1 / 60, v.camera, v.flicker.values, []); if (w.x < x - 10) jumps++; }
    v.walk.input.keys.clear(); return { loops, jumps, x: w.x, end: v.walk.level.w - 12 }; })()`);
  assert.ok(trip.jumps === 0 && trip.x >= trip.end, `the bridge in Noclip lets you straight across (no loops there, noLoops in view3d/zones.js): ${JSON.stringify(trip)}`);
  assert.deepEqual(browser.errors, []);
  console.log(`PASS rare levels: dunes, cistern (wading), lot, whiteout, atrium, stairwell (wraps to floor 2, locked doors), skybridge (${end.jumps} jumps, view diff ${diff.toFixed(2)}); Noclip 67, 90, 24, 49, 96, 78 (by boat) and 71 (${trip.jumps} jumps on the bridge)`);
}
