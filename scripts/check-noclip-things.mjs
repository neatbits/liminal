// Det nye i de hundre nivåene i Noclip, spilt i produksjonsbygget: telefonen som ringer (E svarer), den låste døren og nøkkelen
// (gen/noclip-things.js, view3d/noclip-things.js), den høye som er borte når man har sett bort (view3d/tall-one.js), og krypegangen
// over skjøten (gen/zones.js crawlSeam). Testturer (app/#noclip=n) lagrer ingenting. Bilde: node_modules/.cache/noclip-key.jpg.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';
import { PHONE_LEVELS, LOCK_LEVELS } from '../src/gen/noclip-things.js';
import { seamSpec } from '../src/gen/seam-kinds.js';
import { hasGate } from '../src/gen/noclip-gates.js';
import { gateItem } from '../src/gen/gate-items.js';

export async function checkNoclipThings(browser, origin) {
  const { call, evaluate } = browser;
  const go = async (depth) => {
    await call('Page.navigate', { url: 'about:blank' });
    await call('Page.navigate', { url: `${origin}/app/#noclip=${depth}` });
    await waitFor(() => evaluate(`/Test – level ${depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${depth}`);
    await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
    await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${depth}`, 120000);
    // Første bilde av et stort nivå kan stå i over 30 s i SwiftShader (som i check-noclip-scenes.mjs): vent til siden svarer.
    await waitFor(() => evaluate('true').catch(() => false), `level ${depth} responds`, 120000);
    await evaluate('liminal.viewer.walk.session.resume()'); // uten muselås står gåmodus på pause, og da gjør E ingenting
  };
  // Stå foran gjenstanden (i en nabo-rute som er gulv) og se på den.
  const standBy = (find) => `(() => { const v = liminal.viewer, l = v.explorer.noclip.zones.zone.level, w = v.walk.walker, o = l.objects.find(${find});
    if (!o) return null;
    for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      if (l.tiles[(o.z + dz) * l.w + o.x + dx] !== 1) continue;
      [w.x, w.z] = [o.x + 0.5 + dx * 0.8, o.z + 0.5 + dz * 0.8]; w.floorY = 0; w.yaw = Math.atan2(dx, dz); w.applyToCamera(v.camera);
      return { x: o.x, z: o.z };
    }
    return null; })()`;

  // Telefonen: E ved den svarer, og teksten kommer opp.
  await go(PHONE_LEVELS[0]);
  assert.ok(await evaluate(standBy(`(o) => o.ring`)), 'a phone on the level');
  const phone = await evaluate(`(() => { const v = liminal.viewer, ex = v.explorer; const before = v.walk.interact.prompt();
    v.walk.interact.use(); const after = v.walk.interact.prompt();
    return { before, after, answered: ex.noclip.zones.zone.level.objects.find((o) => o.ring).answered === true, text: document.querySelector('.hud-flash')?.textContent ?? '' }; })()`);
  assert.match(phone.before ?? '', /answer the phone/);
  assert.equal(phone.answered, true, 'E answers the phone');
  assert.notEqual(phone.after, phone.before, 'and it stops');

  // Den låste døren: «Locked» til man har tatt nøkkelen, så går den opp.
  await go(LOCK_LEVELS[0]);
  const lock = await evaluate(`(async () => { const v = liminal.viewer, l = v.explorer.noclip.zones.zone.level, w = v.walk.walker, door = l.locks[0];
    const [dx, dz] = [door % l.w, Math.floor(door / l.w)];
    // Foran døren, mot den, fra den siden man når uten den (der nøkkelen ligger).
    const key = l.objects.find((o) => o.id === 'key');
    let at = null;
    for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const [cx, cz] = [dx + nx, dz + nz];
      if (l.tiles[cz * l.w + cx] !== 1) continue;
      if (!at || Math.hypot(cx - key.x, cz - key.z) < Math.hypot(at[0] - key.x, at[1] - key.z)) at = [cx, cz, nx, nz];
    }
    [w.x, w.z] = [at[0] + 0.5 + at[2] * 0.1, at[1] + 0.5 + at[3] * 0.1]; w.floorY = 0; w.yaw = Math.atan2(at[2], at[3]); w.applyToCamera(v.camera);
    v.walk._prompt(); const locked = v.hud._promptText ?? '';
    v.walk.useDoor(); const stillShut = v.walk.level.meta[door];
    await v.world.objects.ready;
    return { locked, stillShut, door, key: { x: key.x, z: key.z } }; })()`);
  assert.match(lock.locked, /Locked/, 'the door says it is locked');
  assert.ok(await evaluate(standBy(`(o) => o.id === 'key'`)), 'stand by the key');
  const shot = await evaluate(`(async () => { const v = liminal.viewer, w = v.walk.walker; v.renderer.setAnimationLoop(null);
    w.pitch = -0.7; w.applyToCamera(v.camera); v.postfx.render(0); const png = v.renderer.domElement.toDataURL('image/jpeg', 0.85).split(',')[1];
    v.renderer.setAnimationLoop((t) => v._tick(t)); w.pitch = 0; return png; })()`);
  writeFileSync('node_modules/.cache/noclip-key.jpg', Buffer.from(shot, 'base64'));
  const took = await evaluate(`(() => { const v = liminal.viewer; const before = v.walk.interact.prompt(); v.walk.interact.use();
    const key = v.explorer.noclip.zones.zone.level.objects.find((o) => o.id === 'key');
    const item = v.explorer.noclip.zones.zone.world.objects.items.find((it) => it?.userData.object === key);
    return { before, taken: key.taken === true, hidden: item ? !item.visible : null }; })()`);
  assert.match(took.before ?? '', /take the key/);
  assert.deepEqual({ taken: took.taken, hidden: took.hidden }, { taken: true, hidden: true }, 'E takes the key, and it is gone from the floor');
  const open = await evaluate(`(() => { const v = liminal.viewer, l = v.explorer.noclip.zones.zone.level, w = v.walk.walker, door = ${lock.door};
    const [dx, dz] = [door % l.w, Math.floor(door / l.w)];
    for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      if (l.tiles[(dz + nz) * l.w + dx + nx] !== 1) continue;
      [w.x, w.z] = [dx + nx + 0.5, dz + nz + 0.5]; w.yaw = Math.atan2(nx, nz); break;
    }
    const before = v.walk.level.meta[door]; v.walk.useDoor(); return { before, after: v.walk.level.meta[door] }; })()`);
  assert.notEqual(open.after, open.before, 'with the key the door opens');

  // Den høye (brev 22): sett, og så sett bort – borte.
  await go(22);
  const tall = await evaluate(`(async () => { const v = liminal.viewer, zones = v.explorer.noclip.zones, l = zones.zone.level, w = v.walk.walker;
    const o = l.objects.find((q) => q.id === 'tallone');
    await Promise.race([v.world.objects.ready, new Promise((r) => setTimeout(r, 20000))]);
    // Fri sikt: et sted et par meter foran ham (forsiden mot inngangen), og se på ham.
    const f = [[0, 1], [-1, 0], [0, -1], [1, 0]][o.rot];
    // Gulvet der man står (nivå 22 er takparkeringen i byen, 2 m opp: core/zones.js floors i dm).
    // Lenger unna enn TOO_CLOSE (7,5 m, view3d/tall-one.js): nærmere forsvinner han med en gang.
    const at = (d) => [Math.floor(o.x + 0.5 + f[0] * d), Math.floor(o.z + 0.5 + f[1] * d)];
    const d = [9, 10, 8, 11, 12].find((d) => { const [cx, cz] = at(d); return l.tiles[cz * l.w + cx] === 1; }) ?? 9;
    [w.x, w.z] = [o.x + 0.5 + f[0] * d, o.z + 0.5 + f[1] * d]; w.floorY = l.floors[Math.floor(w.z) * l.w + Math.floor(w.x)] / 10; w.yaw = Math.atan2(-f[0], -f[1]) + Math.PI; w.pitch = 0;
    w.yaw = Math.atan2(-(o.x + 0.5 - w.x), -(o.z + 0.5 - w.z)); w.applyToCamera(v.camera);
    for (let i = 0; i < 3; i++) { v.explorer.update(0.05); await new Promise((r) => setTimeout(r, 100)); }
    const seen = o.seen === true, goneWhileLooking = o.gone === true;
    w.yaw += Math.PI; w.applyToCamera(v.camera);
    for (let i = 0; i < 3; i++) { v.explorer.update(0.05); await new Promise((r) => setTimeout(r, 100)); }
    const item = zones.zone.world.objects.items.find((it) => it?.userData.object === o);
    return { seen, goneWhileLooking, gone: o.gone === true, hidden: item ? !item.visible : null }; })()`);
  assert.deepEqual(tall, { seen: true, goneWhileLooking: false, gone: true, hidden: true }, 'the tall one stays while watched, and is gone once you look away');

  // Sperren (gen/noclip-gates.js, view3d/noclip-gate.js): døren ut er låst til man har brukt nivåets ting; så går den opp av seg selv.
  // Bare nivåene i GATE_LEVELS har sperre (det første etter nivå 1); nå ingen, og da sjekkes det at veien ut står åpen.
  const gated = Array.from({ length: 98 }, (_, k) => k + 2).find(hasGate);
  if (gated === undefined) {
    // Ingen sperrer lenger (GATE_LEVELS er tom): veien ut av nivå 2 står åpen.
    await go(2);
    assert.equal(await evaluate(`Boolean(liminal.viewer.explorer.noclip.zones.zone.level.gate)`), false, "no locked way on");
  } else {
    const thing = gateItem(gated);
    await go(gated);
    const gate = await evaluate(`(async () => { const v = liminal.viewer, l = v.explorer.noclip.zones.zone.level, w = v.walk.walker, door = l.gate.door;
      const [dx, dz] = [door % l.w, Math.floor(door / l.w)];
      [w.x, w.z] = [dx - 0.6, dz + 0.5]; w.floorY = 0; w.yaw = -Math.PI / 2; w.applyToCamera(v.camera); // vest for døren, mot øst
      v.walk._prompt(); const locked = v.hud._promptText ?? '';
      v.walk.useDoor(); return { locked, shut: v.walk.level.meta[door], door }; })()`);
    assert.match(gate.locked, /Locked/, 'the way on is locked');
    assert.ok(await evaluate(standBy(`(o) => o.gate`)), 'stand by the thing that opens it');
    // Alle meldingene mens tingen brukes, ikke bare den siste: hintet om testturen kan komme rett etter og legge seg over linjen.
    const used = await evaluate(`(async () => { const v = liminal.viewer, l = v.explorer.noclip.zones.zone.level; const before = v.walk.interact.prompt();
      const said = [], flash = v.hud.flash; v.hud.flash = function (text, ...rest) { said.push(String(text)); return flash.call(this, text, ...rest); };
      try {
        v.walk.interact.use();
        for (let i = 0; i < 30; i++) { v.explorer.update(0.1); await new Promise((r) => setTimeout(r, 20)); } // låsen går opp etter 1,8 s
      } finally { v.hud.flash = flash; }
      return { before, text: said.join(' | '), after: v.walk.level.meta[l.gate.door], lock: v.walk.doorLock(l.gate.door) }; })()`);
    assert.ok((used.before ?? '').includes(thing.verb), `E – the thing on this level (${thing.verb})`);
    if (thing.text) assert.ok(used.text.includes(thing.text.split(/[.–]/)[0]), `its own line (${JSON.stringify({ level: gated, text: used.text })})`);
    assert.notEqual(used.after, gate.shut, 'and the door out opens by itself');
    assert.equal(used.lock, null, 'no longer locked');
  }

  // Krypegangen over skjøten: nedbøyd gjennom, og man kommer over i neste område.
  const t = Array.from({ length: 98 }, (_, k) => k + 1).find((k) => seamSpec(k, 100).kind === 'crawl');
  await go(t);
  const crawl = await evaluate(`(async () => { const v = liminal.viewer, ex = v.explorer, zones = ex.noclip.zones, l = zones.zone.level, w = v.walk.walker, row = zones.zone.exit + 1;
    const tile = l.tiles[row * l.w + l.w - 6];
    [w.x, w.z] = [l.w - 7.5, row + 0.5]; w.floorY = 0; w.yaw = -Math.PI / 2; w.wantDown = true;
    const input = { forward: 1, strafe: 0, running: false, jumping: false, consumeLook: () => [0, 0] };
    for (let i = 0; i < 300 && zones.c === ${t - 1}; i++) { w.update(0.05, input, v.walk.level, v.walk.theme); ex.update(0.05); }
    return { tile, crossed: zones.c === ${t}, down: w.down }; })()`);
  assert.equal(crawl.tile, 6, 'a crawlway in the corridor out (TILE.CRAWL)');
  assert.deepEqual({ crossed: crawl.crossed, down: crawl.down }, { crossed: true, down: true }, 'crawling through it, into the next level, still crouched');
  await evaluate('liminal.viewer.exitWalk(false)');
  assert.deepEqual(browser.errors, []);
  console.log('PASS noclip things: the way on (open, or locked until its thing is used), the phone answered, the locked door and its key, the tall one gone when you look away, the crawlway over a seam');
}
