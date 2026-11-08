import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';

// Slutten på Noclip (view3d/noclip-ending.js): på nivå 100 ender gangen i en dør; gjennom den er butikken forandret – lørdag
// ettermiddag, firkanten er borte, lampen står på disken – og E ved ekspeditøren avslutter turen med sluttsiden.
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
    const v = liminal.viewer, ex = v.explorer, z = ex.noclip.zones, w = v.walk.walker, d = v.walk.level.noclipDoor;
    const out = { last: z.zone.last, door: Boolean(d), active: ex.noclip.ending.active, letter: v.walk.level.objects.some((o) => o.id === 'letter' && o.n === 99),
      tall: v.walk.level.objects.some((o) => o.id === 'tallone') };
    // Foran døren, mot øst (Walker: fremover = (−sin yaw, −cos yaw)), og E.
    [w.x, w.z] = [d.x - 0.55, d.z + 0.5]; w.floorY = 0; w.yaw = -Math.PI / 2; w.pitch = 0; w.applyToCamera(v.camera);
    v.walk.session.resume(); // uten muselås står gåmodus på pause, og da gjør E ingenting
    v.walk._prompt(); out.prompt = v.hud._promptText ?? '';
    v.walk.useDoor();
    for (let i = 0; i < 300 && (ex.busy || v.walk.level.theme !== 'store'); i++) await new Promise((r) => setTimeout(r, 20));
    const l = v.walk.level;
    return { ...out, theme: l.theme, sky: l.sky, tint: l.tint, ending: ex.noclip.ending.active, mark: l.objects.some((o) => o.id === 'noclipmark'),
      lamp: l.objects.some((o) => o.id === 'desklamp' && o.x === 30 && o.z === 5), zones: z.active };
  })()`);
  assert.match(door.prompt, /go through/, 'E – go through the door');
  assert.deepEqual({ last: door.last, door: door.door, active: door.active, letter: door.letter, tall: door.tall },
    { last: true, door: true, active: false, letter: true, tall: true }, 'level 100: the last letter, the tall one and a door at the end');
  assert.deepEqual({ theme: door.theme, sky: door.sky, tint: door.tint, ending: door.ending, zones: door.zones },
    { theme: 'store', sky: 'golden', tint: 'warm', ending: true, zones: false }, 'through the door: the store, on a Saturday afternoon');
  assert.equal(door.mark, false, 'the square on the storeroom wall is gone');
  assert.equal(door.lamp, true, 'and the lamp is on the counter');
  const near = await evaluate(`(async () => {
    const v = liminal.viewer, w = v.walk.walker; await v.world.objects.ready;
    const far = v.walk.interact.prompt();
    [w.x, w.z] = [28.5, 6.6]; w.yaw = 0; w.pitch = -0.05; v.renderer.setAnimationLoop(null); w.applyToCamera(v.camera);
    await new Promise((r) => setTimeout(r, 1200)); v.postfx.render(0);
    return { far, prompt: v.walk.interact.prompt(), image: v.renderer.domElement.toDataURL('image/jpeg', 0.8).split(',')[1] }; })()`);
  writeFileSync('node_modules/.cache/noclip-ending.jpg', Buffer.from(near.image, 'base64'));
  assert.equal(near.far, null, 'only at the counter');
  assert.match(near.prompt ?? '', /tell him Ellis says hello/);
  const end = await evaluate(`(async () => {
    const v = liminal.viewer; v.renderer.setAnimationLoop((t) => v._tick(t)); v.walk.interact.use();
    for (let i = 0; i < 100 && !document.querySelector('.modal[aria-label="Ellis says hello"]'); i++) await new Promise((r) => setTimeout(r, 50));
    const m = document.querySelector('.modal[aria-label="Ellis says hello"]');
    const out = { mode: v.mode, text: m?.textContent ?? '', finished: JSON.parse(localStorage.getItem('liminal.runs.v1')).noclip.finished, summary: Boolean(document.querySelector('.modal[aria-label$="how far you got"]')) };
    m?.querySelector('.btn-accent').click();
    return out; })()`);
  assert.equal(end.mode, 'overview', 'the walk ends');
  assert.match(end.text, /Thank you for carrying them out\./, 'the ending page');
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
    v.exitWalk(false); return out; })()`);
  assert.deepEqual(again, { sky: 'golden', mark: true, ending: false }, 'Saturday still, the square is back, and nobody is waiting');
  assert.deepEqual(browser.errors, []);
  console.log('PASS noclip ending: level 100, the door, the changed store, the cashier, ending page, saved');
}
