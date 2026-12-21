// Scenene fra brevene i Noclip (gen/noclip-scenes.js), spilt i produksjonsbygget: hvert nivå bygges, tingen i scenen er sperretingen
// (E ved den gir verbet fra gen/gate-items.js), og bildene tas fra noen faste steder. Testturer (app/#noclip=n) lagrer ingenting.
// Bilder: node_modules/.cache/noclip-scene-<nivå>-<n>.jpg.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';
import { SCENE_LAYOUTS } from '../src/gen/noclip-scenes.js';
import { gateItem } from '../src/gen/gate-items.js';

// Hvor man står for bildene, regnet fra sperretingen t (gåmodus har sine egne koordinater, så bare relativt til den):
// [x, z, dx, dz] – dit man ser.
const VIEWS = {
  2: (t) => [[t.x - 37.5, t.z + 3.5, 1, 0], [t.x + 0.5, t.z + 3.5, 0, -1]],
  9: (t) => [[t.x - 22, t.z + 9.5, 1, 0], [t.x - 3, t.z + 0.5, 1, 0]],
  29: (t) => [[t.x + 1.5, t.z - 1.5, 1, 0], [t.x - 28, t.z + 6.5, 1, 0]],
  30: (t) => [[t.x - 16, t.z + 2.5, 1, 0], [t.x - 3, t.z + 4.5, 0.6, -1]],
  45: (t) => [[t.x + 0.5, t.z + 3.5, -1, 0], [t.x - 25, t.z - 20.5, 1, 0]],
  48: (t) => [[t.x - 14, t.z - 9, 0.4, 1], [t.x - 10, t.z + 2, 1, -0.2]],
  64: (t) => [[t.x - 6, t.z - 2, 1, 0.3], [t.x + 0.5, t.z - 2.5, 0, 1]],
  74: (t) => [[t.x - 14, t.z + 5, 1, -0.2], [t.x - 4, t.z + 1, 1, -0.3]],
  76: (t) => [[t.x + 0.5, t.z - 3.5, 0, 1], [t.x - 20, t.z - 14, 1, -0.3]],
  89: (t) => [[t.x + 0.5, t.z + 12, 0, -1], [t.x - 10, t.z + 20, 1, 0]],
  99: (t) => [[t.x - 40, t.z + 3.5, 1, 0], [t.x - 6, t.z + 3, 1, -0.2]],
  14: (t) => [[t.x - 12, t.z + 1.5, 1, 0], [t.x - 2.5, t.z + 2.2, 1, -0.6]],
  54: (t) => [[t.x + 0.5, t.z + 6.5, 0, -1], [t.x - 12, t.z + 9, 1, -0.5]],
  58: (t) => [[t.x - 12, t.z + 0.5, 1, 0], [t.x - 3, t.z - 1.5, 1, 0.25]],
  59: (t) => [[t.x + 0.5, t.z + 8.5, 0, -1], [t.x - 10, t.z + 6.5, 1, -0.4]],
  62: (t) => [[t.x - 10, t.z - 5, 1, 0.4], [t.x - 3, t.z - 3, 1, 0.8]],
  63: (t) => [[t.x - 8, t.z - 1, 1, 0.05], [t.x + 12.5, t.z - 0.5, 1, 0]],
  72: (t) => [[t.x - 9, t.z - 5, 1, 0.4], [t.x - 2.5, t.z + 0.5, 1, 0]],
  81: (t) => [[t.x - 14, t.z + 0.5, 1, 0], [t.x - 3, t.z + 2, 1, -0.5]],
};

export async function checkNoclipScenes(browser, origin) {
  const { call, evaluate } = browser;
  const go = async (depth) => {
    await call('Page.navigate', { url: 'about:blank' });
    await call('Page.navigate', { url: `${origin}/app/#noclip=${depth}` });
    await waitFor(() => evaluate(`/Test – level ${depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${depth}`);
    await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
    await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${depth}`, 120000);
    // Første bilde av et stort nivå kan stå i over 30 s i SwiftShader (98 stoler og 99 pulter på 14): vent til siden svarer.
    await waitFor(() => evaluate('true').catch(() => false), `level ${depth} responds`, 120000);
    await evaluate('liminal.viewer.walk.session.resume()');
  };
  const place = (x, z, dx, dz) => evaluate(`(() => { const v = liminal.viewer, w = v.walk.walker;
    [w.x, w.z] = [${x}, ${z}]; w.yaw = Math.atan2(${-dx}, ${-dz}); w.applyToCamera(v.camera); })()`); // yaw 0 ser mot −z
  const shoot = async (file) => {
    const jpg = await evaluate(`(async () => { const v = liminal.viewer; await Promise.race([v.world.objects.ready, new Promise((r) => setTimeout(r, 15000))]);
      await new Promise((r) => setTimeout(r, 1500));
      v.renderer.setAnimationLoop(null); v.walk.walker.applyToCamera(v.camera); v.postfx.render(0);
      const data = v.renderer.domElement.toDataURL('image/jpeg', 0.85).split(',')[1]; v.renderer.setAnimationLoop((t) => v._tick(t)); return data; })()`);
    writeFileSync(`node_modules/.cache/${file}`, Buffer.from(jpg, 'base64'));
  };

  // SCENES=29,45 kjører bare de nivåene.
  const only = process.env.SCENES?.split(',').map(Number);
  for (const depth of Object.keys(SCENE_LAYOUTS).map(Number).filter((d) => !only || only.includes(d))) {
    console.log(`  scene ${depth}`);
    await go(depth);
    const info = await evaluate(`(() => { const l = liminal.viewer.walk.level, o = l.objects.find((q) => q.gate === ${depth} || q.gateSpot);
      return o ? { id: o.id, x: o.x, z: o.z, gate: o.gate === ${depth}, w: l.w, h: l.h, scene: liminal.viewer.explorer.noclip.zones.zone.level.scene } : null; })()`);
    assert.ok(info, `level ${depth}: the scene's thing stands there`);
    assert.equal(info.scene, SCENE_LAYOUTS[depth], `level ${depth}: the scene was built`);
    const views = (VIEWS[depth] ?? ((t) => [[t.x + 0.5, t.z + 3.5, 0, -1]]))(info); // uten egne: mot tingen
    for (const [k, [x, z, dx, dz]] of views.entries()) {
      console.log(`    view ${k + 1}`);
      await place(x, z, dx, dz);
      await shoot(`noclip-scene-${depth}-${k + 1}.jpg`);
    }
    // Bort til tingen: E gir verbet, og når den er brukt, er den ikke å bruke igjen. Bare når den er en sperre (gen/noclip-gates.js:
    // ingen nå – da er den en del av scenen).
    if (!info.gate) continue;
    const used = await evaluate(`(() => { const v = liminal.viewer, l = v.walk.level, w = v.walk.walker, o = l.objects.find((q) => q.gate === ${depth});
      for (const r of [0.9, 1.3]) for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const [x, z] = [o.x + 0.5 + dx * r, o.z + 0.5 + dz * r];
        if (l.tiles[Math.floor(z) * l.w + Math.floor(x)] !== 1 && l.tiles[Math.floor(z) * l.w + Math.floor(x)] !== 4) continue;
        [w.x, w.z] = [x, z]; w.yaw = Math.atan2(-dx, -dz); w.applyToCamera(v.camera);
        const before = v.walk.interact.prompt();
        if (!before || !/–/.test(before)) continue;
        v.walk.interact.use();
        return { before, after: v.walk.interact.prompt() };
      }
      return null; })()`);
    assert.ok(used, `level ${depth}: you can get to the ${info.id}`);
    assert.match(used.before, new RegExp(gateItem(depth).verb), `level ${depth}: E – ${gateItem(depth).verb}`);
    assert.ok(!new RegExp(gateItem(depth).verb).test(used.after ?? ''), `level ${depth}: used once`);
  }
}
