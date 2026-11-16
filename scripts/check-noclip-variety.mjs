// Den nye variasjonen i Noclip, spilt i produksjonsbygget: radioen (E slår den av), lyset som dupper og kommer tilbake, ekkoet av
// fottrinnene (gen/noclip-events.js, view3d/noclip-events.js), trappen opp til et galleri (gen/galleries.js) og de nye gangene mellom
// nivåene: vann, LED-stripe og lyspanel (gen/seam-kinds.js). Testturer (app/#noclip=n) lagrer ingenting.
// Bilder: node_modules/.cache/noclip-gallery.jpg, noclip-seam-wade.jpg, noclip-seam-strip.jpg, noclip-seam-panel.jpg.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';
import { EVENT_PLAN } from '../src/gen/noclip-events.js';
import { galleryLevel } from '../src/gen/galleries.js';
import { seamSpec } from '../src/gen/seam-kinds.js';

const first = (kind) => Number(Object.keys(EVENT_PLAN).find((d) => EVENT_PLAN[d].kind === kind));
const seam = (kind) => Array.from({ length: 98 }, (_, k) => k + 1).find((t) => seamSpec(t, 100).kind === kind);
const WALK = `{ forward: 1, strafe: 0, running: false, jumping: false, consumeLook: () => [0, 0] }`;

export async function checkNoclipVariety(browser, origin) {
  const { call, evaluate } = browser;
  const go = async (depth) => {
    await call('Page.navigate', { url: 'about:blank' });
    await call('Page.navigate', { url: `${origin}/app/#noclip=${depth}` });
    await waitFor(() => evaluate(`/Test – level ${depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${depth}`);
    await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
    await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${depth}`, 120000);
    await evaluate('liminal.viewer.walk.session.resume()'); // uten muselås står gåmodus på pause
  };
  // Et bilde fra der man står (stopper tegnesløyfen så det er det samme bildet som leses).
  const shoot = async (file) => {
    const jpg = await evaluate(`(async () => { const v = liminal.viewer; await Promise.race([v.world.objects.ready, new Promise((r) => setTimeout(r, 15000))]);
      v.renderer.setAnimationLoop(null); v.walk.walker.applyToCamera(v.camera); v.postfx.render(0);
      const data = v.renderer.domElement.toDataURL('image/jpeg', 0.85).split(',')[1]; v.renderer.setAnimationLoop((t) => v._tick(t)); return data; })()`);
    writeFileSync(`node_modules/.cache/${file}`, Buffer.from(jpg, 'base64'));
  };

  // Radioen: E ved den slår den av (lyden leses fra walk.level, audio/placed-sources.js), og det huskes i området.
  await go(first('radio'));
  const radio = await evaluate(`(() => { const v = liminal.viewer, l = v.walk.level, w = v.walk.walker, o = l.objects.find((q) => q.id === 'radio');
    for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      if (l.tiles[(o.z + dz) * l.w + o.x + dx] !== 1) continue;
      [w.x, w.z] = [o.x + 0.5 + dx * 0.9, o.z + 0.5 + dz * 0.9]; w.yaw = Math.atan2(dx, dz); w.applyToCamera(v.camera); break;
    }
    const before = v.walk.interact.prompt(); v.walk.interact.use(); const after = v.walk.interact.prompt();
    const zone = v.explorer.noclip.zones.zone.level.objects.find((q) => q.id === 'radio');
    return { before, after, off: o.off === true, kept: zone.off === true }; })()`);
  assert.match(radio.before ?? '', /turn the radio off/);
  assert.match(radio.after ?? '', /turn the radio on/);
  assert.deepEqual({ off: radio.off, kept: radio.kept }, { off: true, kept: true }, 'E turns the radio off, and it stays off');

  // Lyset dupper når man er et stykke inn, og kommer tilbake.
  const dip = first('brownout');
  await go(dip);
  const brownout = await evaluate(`(async () => { const v = liminal.viewer, ex = v.explorer, l = ex.noclip.zones.zone.level, w = v.walk.walker;
    [w.x, w.z] = [l.event.x + 1.5, ex.noclip.zones.zone.entry + 1.5]; let low = 1;
    for (let i = 0; i < 80; i++) { ex.update(0.05); low = Math.min(low, v.walk.power); }
    for (let i = 0; i < 60; i++) ex.update(0.05);
    return { low, after: v.walk.power, done: l.event.done === true }; })()`);
  assert.ok(brownout.low < 0.5, `the lights dip on level ${dip} (${brownout.low})`);
  assert.deepEqual({ after: brownout.after, done: brownout.done }, { after: 1, done: true }, 'and come back, once');

  // Ekkoet: et fottrinn inne i nivået kommer igjen like etter.
  await go(first('echo'));
  const echo = await evaluate(`(() => { const v = liminal.viewer, ev = v.explorer.noclip.things.events, w = v.walk.walker;
    w.x = 14.5; v.walk.onStep('carpet', 1); const queued = ev.pending.length; ev.update(0.6); return { queued, left: ev.pending.length }; })()`);
  assert.deepEqual(echo, { queued: 1, left: 0 }, 'a step is echoed a moment later');

  // Galleriet: opp trappen langs veggen og ut på galleriet, med utsikt ned i rommet.
  const gallery = Array.from({ length: 100 }, (_, k) => k + 1).filter(galleryLevel).find((d) => d >= 11);
  await go(gallery);
  const up = await evaluate(`(() => { const v = liminal.viewer, l = v.walk.level, w = v.walk.walker, ex = v.explorer;
    const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    let foot = null, dir = null, deck = 0;
    for (let i = 0; i < l.tiles.length && !foot; i++) {
      if (l.tiles[i] !== 5) continue;
      const [x, z] = [i % l.w, Math.floor(i / l.w)], d = dirs[l.meta[i] & 3];
      if (!l.decks[(z + d[1]) * l.w + x + d[0]] || l.tiles[(z + d[1]) * l.w + x + d[0]] === 5) continue;
      deck = l.decks[(z + d[1]) * l.w + x + d[0]] / 10; dir = d;
      let [fx, fz] = [x, z];
      while (l.tiles[(fz - d[1]) * l.w + fx - d[0]] === 5) [fx, fz] = [fx - d[0], fz - d[1]];
      foot = [fx - d[0], fz - d[1]];
    }
    [w.x, w.z] = [foot[0] + 0.5, foot[1] + 0.5]; w.floorY = 0; w.yaw = Math.atan2(-dir[0], -dir[1]); w.pitch = 0;
    const input = ${WALK};
    for (let i = 0; i < 120 && w.floorY < deck - 0.05; i++) { w.update(0.05, input, l, v.walk.theme); ex.update(0.05); }
    for (let i = 0; i < 8; i++) w.update(0.05, input, l, v.walk.theme); // et par skritt ut på galleriet
    // Snu mot rommet (bort fra veggen bak galleriet) og se litt ned.
    const out = [[dir[1], -dir[0]], [-dir[1], dir[0]]].find(([dx, dz]) => l.tiles[Math.floor(w.z - dz * 3) * l.w + Math.floor(w.x - dx * 3)] === 0) ?? [dir[1], -dir[0]];
    w.yaw = Math.atan2(-out[0], -out[1]); w.pitch = -0.12;
    window.__gallery = { out, x: w.x, z: w.z, deck };
    return { deck, y: w.floorY, onDeck: l.decks[Math.floor(w.z) * l.w + Math.floor(w.x)] > 0 }; })()`);
  assert.ok(up.deck >= 2.4 && Math.abs(up.y - up.deck) < 0.1 && up.onDeck, `up the stairs onto the gallery on level ${gallery}: ${JSON.stringify(up)}`);
  await shoot('noclip-gallery.jpg');
  // Og fra gulvet: et stykke ut i rommet, mot galleriet.
  await evaluate(`(() => { const v = liminal.viewer, w = v.walk.walker, g = window.__gallery;
    [w.x, w.z] = [g.x + g.out[0] * 9, g.z + g.out[1] * 9]; w.floorY = 0; w.yaw = Math.atan2(g.out[0], g.out[1]); w.pitch = 0.22; })()`);
  await shoot('noclip-gallery-below.jpg');

  // De nye gangene: stå i gangen ut og se mot døråpningen.
  for (const kind of ['wade', 'strip', 'panel']) {
    const t = seam(kind);
    await go(t);
    const look = await evaluate(`(() => { const v = liminal.viewer, zone = v.explorer.noclip.zones.zone, l = zone.level, w = v.walk.walker;
      [w.x, w.z] = [l.w - 7.6, zone.exit + 1.5]; w.floorY = 0; w.yaw = -Math.PI / 2; w.pitch = -0.08; w.applyToCamera(v.camera);
      const row = (zone.exit + 1) * l.w; return { out: zone.seams.out, water: l.tiles[row + l.w - 7], leds: l.leds[(zone.exit - 1) * l.w + l.w - 6], panel: l.panels[row + l.w - 2] }; })()`);
    assert.equal(look.out, kind, `the corridor out of level ${t}`);
    if (kind === 'wade') assert.equal(look.water, 2, 'water in the corridor');
    if (kind === 'strip') assert.ok(look.leds > 0, 'an LED strip in the corridor');
    if (kind === 'panel') assert.ok(look.panel > 0, 'a light panel in the corridor');
    await shoot(`noclip-seam-${kind}.jpg`);
  }
  await evaluate('liminal.viewer.exitWalk(false)');
  assert.deepEqual(browser.errors, []);
  console.log('PASS noclip variety: the radio turned off, the lights dip and return, the echo, up the stairs to a gallery, the new corridors');
}
