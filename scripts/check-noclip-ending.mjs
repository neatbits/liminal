import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';

// Slutten på Noclip (view3d/noclip-ending.js): i gangen ut av nivå 100 står en dør; gjennom den kommer man rett inn i butikken
// (gen/end-store.js) – lørdag ettermiddag, men tom, og døren går igjen bak deg – og venter man ved lampen, er turen slutt.
// Bilde: node_modules/.cache/noclip-ending.jpg.
export async function checkNoclipEnding(browser, origin) {
  const { call, evaluate } = browser;
  const open = async () => {
    await call('Page.navigate', { url: 'about:blank' });
    await call('Page.navigate', { url: `${origin}/app/#noclip` });
    await waitFor(() => evaluate('Boolean(document.querySelector(\'.modal[aria-label="Noclip"]\'))').catch(() => false), 'Noclip page');
  };
  await open();
  // En tur som står ved inngangen til nivå 100 (Continue), med alle brevene unntatt det siste, aldri fullført.
  await evaluate(`localStorage.setItem('liminal.runs.v1', JSON.stringify({ noclip: { runs: 4, bestDepth: 100, bestDistance: 9000, intro: true,
    letters: [...Array(99).keys()], resume: { zone: 99, distance: 8800 } } }))`);
  await open();
  await evaluate(`(() => { liminal.layout.set('3d'); liminal.viewer.updateSettings({ mood: 'liminal' });
    document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate('Boolean(liminal.viewer.explorer.noclip.zones.active && liminal.viewer.explorer.depth === 100 && !liminal.viewer.explorer.busy)').catch(() => false), 'level 100');
  const door = await evaluate(`(async () => {
    const v = liminal.viewer, ex = v.explorer, z = ex.noclip.zones, w = v.walk.walker, d = v.walk.level.endDoor;
    const out = { door: Boolean(d), active: ex.noclip.ending.active, letter: v.walk.level.objects.some((o) => o.id === 'letter' && o.n === 99),
      tall: v.walk.level.objects.some((o) => o.id === 'tallone') };
    // Foran døren, mot øst (Walker: fremover = (−sin yaw, −cos yaw)), og E.
    [w.x, w.z] = [d.x - 0.55, d.z + 0.5]; w.floorY = 0; w.yaw = -Math.PI / 2; w.pitch = 0; w.applyToCamera(v.camera);
    v.walk.session.resume(); // uten muselås står gåmodus på pause, og da gjør E ingenting
    v.walk._prompt(); out.prompt = v.hud._promptText ?? '';
    v.walk.useDoor();
    // Gjennom døren og over skjøten: inn i butikken (gen/end-store.js).
    [w.x, w.z] = [v.walk.level.w - 3.5, d.z + 0.5];
    for (let i = 0; i < 300 && !z.zone?.store; i++) { ex.update(0.05); await new Promise((r) => setTimeout(r, 20)); }
    const l = v.walk.level;
    out.store = { c: z.c, theme: l.theme, sky: l.sky, tint: l.tint, ending: ex.noclip.ending.active, zones: z.active, depth: ex.depth,
      cashier: l.objects.some((o) => o.id === 'cashier'), mark: l.objects.some((o) => o.id === 'noclipmark'), deserted: Boolean(l.deserted),
      cars: l.objects.filter((o) => o.id === 'sedan' || o.id === 'smallcar').length, extra: ex.noclip.extra() };
    // Tilbake mot vest: døren gikk igjen, man blir i butikken.
    const [sx, sz] = [w.x, w.z];
    [w.x, w.z] = [3.2, z.zone.entry + 1.5]; ex.update(0.05);
    out.stays = z.c === 100 && Boolean(z.zone.store);
    [w.x, w.z] = [sx, sz];
    return out;
  })()`);
  assert.match(door.prompt, /open the door/, 'E – open the door on level 100');
  assert.deepEqual({ door: door.door, active: door.active, letter: door.letter, tall: door.tall },
    { door: true, active: false, letter: true, tall: true }, 'level 100: the last letter, the tall one and a door in the corridor out');
  const st = door.store;
  assert.deepEqual({ c: st.c, theme: st.theme, sky: st.sky, tint: st.tint, ending: st.ending, zones: st.zones, depth: st.depth },
    { c: 100, theme: 'store', sky: 'golden', tint: 'warm', ending: true, zones: true, depth: 0 }, 'through the door: straight into the store, a Saturday afternoon');
  assert.deepEqual({ cashier: st.cashier, mark: st.mark, deserted: st.deserted, cars: st.cars }, { cashier: false, mark: false, deserted: true, cars: 0 },
    'the store is empty: nobody at the till, no square, no cars');
  assert.match(st.extra, /THE STORE/);
  assert.equal(door.stays, true, 'the door closed behind you: no way back');
  const near = await evaluate(`(async () => {
    const v = liminal.viewer, w = v.walk.walker, ex = v.explorer;
    // Butikken bakes i bakgrunnen som et område (view3d/zone-show.js); i SwiftShader kan det ta lenger tid enn én kommando får.
    await Promise.race([v.world.objects.ready, new Promise((r) => setTimeout(r, 20000))]);
    const far = v.walk.interact.prompt();
    const lamp = { x: 52.5, z: 25.5 }; // gen/end-store.js endLamp: lampen på disken, flyttet med tomta + gangen inn
    [w.x, w.z] = [lamp.x, lamp.z + 1.4]; w.vx = w.vz = 0; w.yaw = 0; w.pitch = -0.05; v.renderer.setAnimationLoop(null); w.applyToCamera(v.camera);
    await new Promise((r) => setTimeout(r, 1200)); v.postfx.render(0);
    return { far, prompt: v.walk.interact.prompt(), image: v.renderer.domElement.toDataURL('image/jpeg', 0.8).split(',')[1] }; })()`);
  writeFileSync('node_modules/.cache/noclip-ending.jpg', Buffer.from(near.image, 'base64'));
  assert.equal(near.far, null, 'only by the lamp');
  assert.match(near.prompt ?? '', /Wait by the lamp/);
  const end = await evaluate(`(async () => {
    const v = liminal.viewer; v.renderer.setAnimationLoop((t) => v._tick(t)); for (let i = 0; i < 6; i++) v.explorer.noclip.ending.update(1); // stå stille ved lampen
    for (let i = 0; i < 100 && !document.querySelector('.modal[aria-label="Ellis says hello"]'); i++) await new Promise((r) => setTimeout(r, 50));
    const m = document.querySelector('.modal[aria-label="Ellis says hello"]');
    const out = { mode: v.mode, text: m?.textContent ?? '', finished: JSON.parse(localStorage.getItem('liminal.runs.v1')).noclip.finished, summary: Boolean(document.querySelector('.modal[aria-label$="how far you got"]')) };
    m?.querySelector('.btn-accent').click();
    return out; })()`);
  assert.equal(end.mode, 'overview', 'the walk ends');
  assert.match(end.text, /Thank you for carrying the trail out into the daylight\./, 'the ending page');
  assert.match(end.text, /99 of 100 letters/, 'with how many letters you found');
  assert.equal(end.finished, 1, 'saved as finished');
  assert.equal(end.summary, false, 'no summary on top of the ending');
  // Fullført: Noclip-siden sier det, og butikken er lørdag også når man begynner der – med firkanten, så man kan gå inn igjen.
  await open();
  const page = await evaluate(`document.querySelector('.modal[aria-label="Noclip"]').textContent`);
  assert.match(page, /You found the door back/);
  await evaluate(`document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click()`);
  await waitFor(() => evaluate('Boolean(liminal.viewer.explorer.noclip.run && liminal.viewer.walk.level.theme === "store" && !liminal.viewer.explorer.busy)').catch(() => false), 'the store again');
  const again = await evaluate(`(() => { const v = liminal.viewer, l = v.walk.level; const out = { sky: l.sky, mark: Boolean(l.noclip), ending: v.explorer.noclip.ending.active };
    // Ekspeditøren svarer også i lørdagsbutikken (view3d/noclip-cashier.js): en ny tur begynner der når man har fullført.
    v.walk.session.resume(); [v.walk.walker.x, v.walk.walker.z] = [42.5, 26.6];
    out.cashier = /talk to the cashier/.test(v.walk.interact.prompt() ?? '') && v.walk.interact.use() === true;
    v.exitWalk(false); return out; })()`);
  assert.deepEqual(again, { sky: 'golden', mark: true, ending: false, cashier: true }, 'Saturday still, the square is back, nobody is waiting, and the cashier answers');
  assert.deepEqual(browser.errors, []);
  console.log('PASS noclip ending: level 100, the door, straight into the empty store, no way back, waiting by the lamp, ending page, saved');
}
