// Pool Day i produksjonsbygget (gen/pool-day.js, view3d/pool-day.js): app/#poolday går rett inn i svømmehallen, uten kassetter. Utsikten
// mot fjellene (world/landscape-alpine.js) og endene (world/ducks.js) tegnes uten shaderfeil; endene går rundt; dagen går over i natt
// (dagslyset i blinkegruppen, hyttene tennes); og ut igjen slippes gruppen. Bilde: node_modules/.cache/poolday.jpg.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';

export async function checkPoolDay(browser, origin) {
  const { call, evaluate } = browser;
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#poolday` });
  await waitFor(() => evaluate(`Boolean(liminal.viewer?.mode === 'walk' && liminal.viewer.explorer.poolday.parts)`).catch(() => false), 'pool day');
  await waitFor(() => evaluate(`Boolean(liminal.viewer.world.group.getObjectByName('ducks')?.children.length)`).catch(() => false), 'the ducks');
  const out = await evaluate(`(async () => {
    const v = liminal.viewer, ex = v.explorer, pd = ex.poolday, w = v.walk.walker;
    const before = pd.loop.ducks.map((d) => [d.x, d.z]);
    for (let k = 0; k < 120; k++) pd.update(1 / 30);
    const moved = pd.loop.ducks.filter((d, i) => Math.hypot(d.x - before[i][0], d.z - before[i][1]) > 0.05).length;
    Object.assign(w, { x: 10.5, z: 1.6, yaw: 0, pitch: 0.05, floorY: 0 }); // mot glasset i nord
    v.renderer.setAnimationLoop(null); w.applyToCamera(v.camera); v.postfx.render(0);
    const url = v.renderer.domElement.toDataURL('image/jpeg', 0.8);
    const dayLight = v.flicker.values[3];
    // Kontrollbordet: se på Waves-skjermen (bak til venstre på platen) og trykk E tre ganger (Big): dønningene bygger seg opp.
    const desk = pd.controls.desk;
    const target = desk.screen.group.localToWorld(v.camera.position.clone().set(-0.5625, 1.052, -0.112));
    Object.assign(w, { x: target.x, z: target.z + 1, floorY: 0, yaw: 0, pitch: 0 });
    w.applyToCamera(v.camera);
    w.pitch = Math.atan2(target.y - v.camera.position.y, v.camera.position.z - target.z);
    w.applyToCamera(v.camera);
    v.camera.updateMatrixWorld();
    desk.update();
    const aimed = desk.aimed, prompt = pd.prompt(), ducks0 = pd.loop.ducks.length;
    for (let k = 0; k < 3; k++) pd.use();
    // Resten med skjermen valgt direkte: taklyset (Dim), lyset under vann, Ducks (lager ingen: bare å se på), snø.
    // (skjermene: 0 Waves, 1 Jets, 2 Flow, 3 Ducks, 4 Boat / 5 Hall lights, 6 Pool lights, 7 Snow, 8 Time, 9 Fire)
    for (const [i, n] of [[5, 1], [6, 2], [3, 1], [7, 3], [9, 2]]) for (let k = 0; k < n; k++) { desk.aimed = i; pd.use(); }
    pd.keep.rec.lastKind -= 61; // et minutt i hallen: en ny and kommer av seg selv (view3d/pool-keep.js)
    for (let k = 0; k < 60; k++) pd.update(1 / 30);
    const kinds = pd.keep.rec.kinds;
    v.postfx.render(0);
    const waves = { aimed, prompt, level: pd.controls.state.waves, swell: v.world.water.mesh.material.uniforms.uSwell.value,
      hall: v.flicker.values[v.walk.level.lampGroup], glow: v.world.water.mesh.material.uniforms.uGlow.value.g,
      ducks: [ducks0, pd.loop.ducks.length, new Set(kinds).size === kinds.length && kinds.length === pd.loop.ducks.length], snow: pd.parts.alpine[0].uniforms.uSnow.value, fire: v.flicker.values[v.walk.level.fireGroup] };
    // Lekebåten: ta roret, gi gass (W) et par sekunder, se at kameraet følger den, og slipp med Esc.
    desk.aimed = 4; pd.use();
    const start = { x: pd.loop.boat.x, z: pd.loop.boat.z };
    v.walk.input.keys.add('KeyW');
    for (let k = 0; k < 90; k++) pd.update(1 / 30);
    v.walk.input.keys.delete('KeyW');
    const b = pd.loop.boat, camToBoat = Math.hypot(v.camera.position.x - b.x, v.camera.position.z - b.z);
    const boat = { steering: pd.boat.active, moved: Math.hypot(b.x - start.x, b.z - start.z), camToBoat, seated: w.seated, prompt: pd.prompt() };
    // Esc slipper roret uten pause – også når nettleseren tok musa (og pausen kom) før Esc nådde oss (view3d/boat-escape.js).
    v.walk.session.lostAt = performance.now();
    v.walk.session.setPaused(true);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
    Object.assign(boat, { released: !pd.boat.active && !w.seated && pd.loop.helm === null, paused: v.walk.paused });
    pd.run.t = 1100; // midt på natten (dagen går i ring: core/day-arc.js)
    pd.update(1 / 30);
    v.postfx.render(0);
    const alpine = pd.parts.alpine[0]?.uniforms;
    const night = { light: v.flicker.values[3], cabins: alpine?.uCabins.value, extra: pd.extra() };
    v.renderer.setAnimationLoop((t) => v._tick(t));
    const linked = v.renderer.info.programs.every((p) => p.diagnostics?.runnable !== false);
    const lost = v.renderer.getContext().isContextLost();
    return { url, moved, dayLight, waves, boat, night, linked, lost, tapes: ex.total, theme: v.world.theme.id, alpine: pd.parts.alpine.length,
      title: document.querySelector('.hud-title')?.textContent ?? '' };
  })()`);
  writeFileSync('node_modules/.cache/poolday.jpg', Buffer.from(out.url.split(',')[1], 'base64'));
  assert.equal(out.theme, 'poolday');
  assert.equal(out.tapes, 0, 'no tapes in Pool Day');
  assert.match(out.title, /POOL DAY/);
  assert.ok(out.alpine >= 1, 'the windows show the mountains');
  assert.ok(out.moved >= 1, `the duck drifts (${out.moved} moved)`);
  assert.ok(out.dayLight > 0.9, 'daylight at the start');
  assert.equal(out.waves.aimed, 0, 'looking at the Waves screen');
  assert.match(out.waves.prompt ?? '', /waves: gentle/);
  const c = out.waves;
  assert.ok(c.level === 3 && c.swell > 0.15 && c.hall < 0.5 && c.glow > 0.1 && c.ducks[1] === c.ducks[0] + 1 && c.ducks[2] && c.snow > 0.9 && c.fire > 0.6, `control desk: ${JSON.stringify(c)}`);
  const b = out.boat;
  assert.ok(b.steering && b.moved > 0.5 && b.camToBoat < 3 && b.seated && /let go/.test(b.prompt ?? '') && b.released && !b.paused, `toy boat: ${JSON.stringify(b)}`);
  assert.ok(out.night.light < 0.25 && out.night.cabins > 0.5, `night: ${JSON.stringify(out.night)}`);
  assert.match(out.night.extra, /NIGHT/);
  assert.equal(out.linked, true, 'every shader linked');
  assert.equal(out.lost, false, 'WebGL context alive');
  const left = await evaluate(`(() => { liminal.viewer.exitWalk(false); const v = liminal.viewer;
    return { active: v.explorer.poolday.active, pinned: v.flicker.pinned.has(3), ducks: Boolean(v.world.group.getObjectByName('ducks')) }; })()`);
  assert.deepEqual(left, { active: false, pinned: false, ducks: false }, 'out again: nothing left behind');
  console.log(`PASS pool day: the mountains, ${out.moved} ducks drifting, the control desk (waves ${out.waves.swell.toFixed(2)} m, dim lights, pool lights, a new duck after a minute (${out.waves.ducks[1]}), storm, fire), the toy boat (${out.boat.moved.toFixed(1)} m, let go with Esc, no pause), day into night (daylight ${out.night.light.toFixed(2)}), out again`);
}
