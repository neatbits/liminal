// Arkademaskinene kan spilles (view3d/arcade-play.js): i et rom med alle ti går man bort til hver av dem, trykker E, spiller med ekte
// taster en stund, og går igjen med Esc – uten pause, og med kameraet og tastene tilbake til gangen. Bildene legges i node_modules/.cache/.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createLevel, TILE } from '../src/core/level.js';
import { autoLights } from '../src/core/ops.js';
import { encodeLevel } from '../src/core/serialize.js';
import { ARCADE_VARIANTS } from '../src/core/arcades.js';
import { waitFor } from './browser-driver.mjs';

const OUT = 'node_modules/.cache/arcade-play';

export async function checkArcadePlay({ call, evaluate }, origin) {
  const l = createLevel({ name: 'Arcade play', theme: 'mall', w: 18, h: 16, height: 3.2 });
  for (let z = 1; z < 15; z++) for (let x = 1; x < 17; x++) l.tiles[z * 18 + x] = TILE.FLOOR;
  l.objects = ARCADE_VARIANTS.map((_, v) => ({ id: 'arcade2', x: v + 4, z: 5, rot: v % 2 ? 2 : 0, v }));
  autoLights(l, { spacing: 3, state: 1 });
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#room=${await encodeLevel(l)}` });
  await waitFor(() => evaluate(`liminal?.level.name==='Arcade play' && Boolean(liminal.viewer.world)`).catch(() => false), 'arcade room');
  await evaluate(`(async () => {
    const v = liminal.viewer, w = v.walk;
    localStorage.removeItem('liminal.arcade.v1');
    v.updateSettings({ mood: 'normal', effects: 'reduced', renderScale: 1, vhs: false, grain: false });
    v.enterWalk(); void w.session.resume(); v.renderer.setAnimationLoop(null);
    await w.world.objects.ready;
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Escape' ? 'Escape' : code, bubbles: true, cancelable: true }));
    // Som viewer._tick i gåmodus: gangen, så maskinen.
    const step = (n) => { for (let i = 0; i < n; i++) { w.update(1 / 60, v.camera, [1, 1, 1, 1], []); w.arcade.update(1 / 60); } };
    window.__arcade = { key, step };
  })()`);
  mkdirSync(OUT, { recursive: true });
  for (const [k, { name }] of ARCADE_VARIANTS.entries()) {
    const r = await evaluate(`(() => {
      const v = liminal.viewer, w = v.walk, a = w.arcade, { key, step } = __arcade, o = w.level.objects[${k}];
      const back = o.rot === 2;
      Object.assign(w.walker, { x: o.x + .5, z: o.z + .5 + (back ? -1 : 1), yaw: back ? Math.PI : 0, pitch: 0 });
      step(2);
      const prompt = a.prompt(), before = v.camera.position.toArray();
      key('keydown', 'KeyE'); key('keyup', 'KeyE');
      const on = a.active, own = a.on?.cabinet.v ?? a.on?.motif; step(30);
      key('keydown', 'Space'); step(3); key('keyup', 'Space');
      const phase = a.on.cabinet.phase, stand = [w.walker.x, w.walker.z];
      const keys = ['KeyA', 'KeyD', 'KeyW', 'Space', 'KeyD', 'KeyS', 'KeyA', 'Space'];
      for (let i = 0; i < 40; i++) { const c = keys[(i * 5 + (i >> 3)) % 8]; key('keydown', c); step(6); key('keyup', c); step(3); }
      key('keydown', 'KeyF'); key('keyup', 'KeyF'); // lykten er stengt mens man spiller
      const played = a.on?.cabinet.state.t ?? 0;
      a.on?.cabinet.draw(a.on.screen.pen);
      const g = a.on.screen.map.image.getContext('2d').getImageData(0, 0, 480, 408).data;
      const colors = new Set(); for (let i = 0; i < g.length; i += 400) colors.add(g[i] << 16 | g[i + 1] << 8 | g[i + 2]);
      v.scene.updateMatrixWorld(true);
      // Hjørnene av skjermen i bildet (−1..1): hele skjermen skal synes og fylle det meste av høyden.
      const at = [[-.29, .245], [.29, -.245]].map(([x, y]) => a.on.screen.mesh.localToWorld(v.camera.position.clone().set(x, y, 0)).project(v.camera).toArray());
      v.world.update(0, [1, 1, 1, 1]); v.postfx.render(0);
      const png = v.renderer.domElement.toDataURL('image/png').split(',')[1];
      const stood = Math.hypot(w.walker.x - stand[0], w.walker.z - stand[1]);
      key('keydown', 'Escape'); key('keyup', 'Escape');
      const left = !a.active, paused = w.paused; step(40);
      const after = v.camera.position.toArray();
      return { prompt, on, own, phase, played, colors: colors.size, at, aspect: v.camera.aspect, png, stood, left, paused, lamp: Boolean(v.flashlight?.on), moved: Math.hypot(...after.map((n, i) => n - before[i])) };
    })()`);
    writeFileSync(`${OUT}/${k}.png`, Buffer.from(r.png, 'base64'));
    delete r.png;
    const why = `${name}: ${JSON.stringify(r)}`;
    assert.match(r.prompt ?? '', new RegExp(name), why);
    assert.ok(r.on && r.phase === 'play' && r.played > 1, why);
    assert.ok(r.colors >= 3, why);
    assert.ok(r.stood < 0.01 && r.left && !r.paused && !r.lamp && r.moved < 0.2, why);
    const [[x0, y0], [x1, y1]] = r.at.map(([x, y]) => [(x * r.aspect) / (16 / 9), y]); // som i et vindu på 16:9
    assert.ok(x0 > -1 && x1 < 1 && y0 < 1 && y1 > -1 && y0 - y1 > 0.8, why);
  }
  await evaluate('liminal.viewer.exitWalk?.()');
  console.log('PASS arcade machines: all ten can be started, played with the keys and left with Esc without a pause');
}
