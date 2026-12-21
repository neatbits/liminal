// Nettlesersjekk av trappene i The Descent (gen/descent-stairs.js, view3d/descent-stairs.js): man begynner øverst i en trapp ned
// fra taket, utgangen er en ståldør med en trapp ned bak, låst til kassetten er funnet; E åpner den, man føres gjennom og ned, og
// neste nivå begynner øverst i en ny trapp. Skjermbilder i node_modules/.cache/descent-*.jpg.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';

const SHOT = `(() => { const v = liminal.viewer; v.renderer.setAnimationLoop(null); v.walk.walker.applyToCamera(v.camera); v.camera.position.y += v.walk.base;
  v.postfx.render(0); const data = v.renderer.domElement.toDataURL('image/jpeg', 0.85).split(',')[1]; v.renderer.setAnimationLoop((t) => v._tick(t)); return data; })()`;

export async function checkDescentStairs(browser, origin) {
  const { call, evaluate } = browser;
  const shot = async (name) => writeFileSync(`node_modules/.cache/descent-${name}.jpg`, Buffer.from(await evaluate(SHOT), 'base64'));
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#descent` });
  await waitFor(() => evaluate(`Boolean(document.querySelector('.modal[aria-label="The Descent"] .btn-accent'))`).catch(() => false), 'The Descent page');
  await evaluate(`(() => { liminal.layout.set('3d'); localStorage.removeItem('liminal.runs.v1');
    document.querySelector('.modal[aria-label="The Descent"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate('Boolean(liminal.viewer.explorer.descent.run && liminal.viewer.explorer.depth === 1 && !liminal.viewer.explorer.busy)').catch(() => false), 'level 1', 120000);
  await evaluate('void liminal.viewer.walk.session.resume()');
  // Under last i hele nettlesersjekken kan første avlesning komme før man er satt øverst i trappa: gi det litt tid.
  await waitFor(() => evaluate('liminal.viewer.walk.walker.floorY > 1.5'), 'placed at the top of the stair', 10000).catch(() => {});
  const first = await evaluate(`(() => {
    const v = liminal.viewer, w = v.walk.walker, l = v.walk.level, d = v.explorer.descent;
    return { y: w.floorY, spawnY: w.floorY, stairs: l.downStairs?.length ?? 0, doors: d.stairs.items.length, tile: l.tiles[Math.floor(w.z) * l.w + Math.floor(w.x)] };
  })()`);
  await shot('arrive');
  assert.ok(first.y > 1.5, `you start at the top of a stair down from the ceiling (${first.y.toFixed(2)} m)`);
  assert.equal(first.tile, 5, 'standing on the stair (TILE.STAIRS)');
  assert.ok(first.stairs > 0 && first.doors === first.stairs, `the exits are stairwells down (${first.stairs}, ${first.doors} doors)`);
  // Batterimåleren (view3d/battery-gauge.js) står der hele tiden mens man går, og blir rød når det nesten er tomt.
  const gauge = await evaluate(`(() => { const v = liminal.viewer, ex = v.explorer, lamp = v.walk.flashlight, el = document.querySelector('.hud-battery');
    const read = () => ({ shown: !!el && !el.hidden && el.getBoundingClientRect().width > 0, text: el?.textContent, cls: el?.className });
    ex.update(0.016); const full = read();
    lamp.on = true; lamp.battery = 0.1; ex.update(0.016); const low = read();
    lamp.on = false; lamp.battery = 1; ex.update(0.016);
    return { full, low }; })()`);
  assert.ok(gauge.full.shown && gauge.full.text === '100%', `the battery gauge is on screen (${JSON.stringify(gauge.full)})`);
  assert.match(gauge.low.cls, /critical/, 'almost empty: the gauge turns red');
  assert.match(gauge.low.cls, /\bon\b/, 'and shows the flashlight is on');
  writeFileSync('node_modules/.cache/descent-gauge.png', Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  // Foran den første døren, låst: ingenting skjer.
  const atDoor = `(() => { const v = liminal.viewer, w = v.walk.walker, it = v.explorer.descent.stairs.items[0];
    w.x = it.face[0] - it.out[0] * 0.9; w.z = it.face[1] - it.out[1] * 0.9; w.floorY = 0; w.yaw = Math.atan2(-it.out[0], -it.out[1]); w.pitch = 0; })()`;
  await evaluate(atDoor);
  const locked = await evaluate(`(() => { const v = liminal.viewer, s = v.explorer.descent.stairs; const p = s.prompt(); v.walk.useDoor(); return { prompt: p, going: s.active }; })()`);
  assert.match(locked.prompt ?? '', /locked/i, `the stairwell door is locked until the tape is found (${locked.prompt})`);
  assert.equal(locked.going, false);
  // Kassetten, så tilbake til døren og E.
  await evaluate(`(() => { const ex = liminal.viewer.explorer, w = liminal.viewer.walk.walker;
    for (const t of [...ex.tapes.items]) { Object.assign(w, { x: t.x, z: t.z, floorY: t.y }); ex.update(0.016); } })()`);
  await evaluate(atDoor);
  const go = await evaluate(`(() => { const v = liminal.viewer, s = v.explorer.descent.stairs; const p = s.prompt(); v.walk.useDoor(); return { prompt: p, going: s.active }; })()`);
  assert.match(go.prompt ?? '', /go down the stairs/, `the door can be used now (${go.prompt})`);
  assert.equal(go.going, true, 'E takes you down');
  // Halvveis: døren står åpen og man er på vei inn (bildet mens det ennå ikke er svart).
  const mid = await evaluate(`(async () => { const v = liminal.viewer, s = v.explorer.descent.stairs;
    v.renderer.setAnimationLoop(null);
    for (let i = 0; i < 40 && s.active; i++) v.walk.update(1 / 30, v.camera, v.flicker.values, []);
    const it = s.going?.item; v.renderer.setAnimationLoop((t) => v._tick(t));
    return { open: it ? Math.abs(Math.atan2(Math.sin(it.pivot.rotation.y - it.closed), Math.cos(it.pivot.rotation.y - it.closed))) : null, y: v.walk.walker.floorY };
  })()`);
  await shot('door-open');
  assert.ok(mid.open > 1.2, `the door has swung open (${mid.open?.toFixed(2)} rad)`);
  await waitFor(() => evaluate('liminal.viewer.explorer.depth === 2 && !liminal.viewer.explorer.busy').catch(() => false), 'level 2 after the stairs', 120000);
  const second = await evaluate(`(() => { const v = liminal.viewer, w = v.walk.walker, l = v.walk.level;
    return { y: w.floorY, going: v.explorer.descent.stairs.active, tile: l.tiles[Math.floor(w.z) * l.w + Math.floor(w.x)], stairs: l.downStairs?.length ?? 0,
      arrival: !!l.arrivalStair, windows: [...l.meta].filter((m, i) => l.tiles[i] === 0 && m & 1).length }; })()`);
  await shot('level-2');
  assert.equal(second.going, false, 'the walk down is over');
  // Får trappen fra taket ikke plass (gen/descent-stairs.js arrivalStair: sjelden), begynner nivået som før.
  if (second.arrival) assert.ok(second.y > 1.5 && second.tile === 5, `level 2 begins at the top of a stair again (${second.y.toFixed(2)} m)`);
  assert.ok(second.stairs > 0, 'level 2 has stairwells down too');
  assert.equal(second.windows, 0, 'no windows down here');
  await evaluate('liminal.viewer.exitWalk(false)');
  await waitFor(() => evaluate(`document.querySelector('.hud-battery')?.hidden !== false`).catch(() => false), 'the gauge is gone after the run');
  console.log(`PASS descent stairs: level 1 begins at the top of a stair (${first.y.toFixed(1)} m), the stairwell door stays locked until the tape, E opens it and takes you down, level 2 ${second.arrival ? 'begins on a stair' : 'had no room for the stair from the ceiling'}, no windows, the battery gauge is always on screen`);
}
