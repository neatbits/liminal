// Night Shift (view3d/shift-run.js) i produksjonsbygget: siden før, vaktrommet med fløyene rundt, skjermen (Space), kameraene (← →),
// lyden (L), at den høye står stille når kameraet ser den, at natten er over når den får stå usett i døren, og at 06:00 lagrer neste
// natt. Bilde: node_modules/.cache/shift.jpg (et kamera i en fløy).
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';

export async function checkShift(browser, origin) {
  const { call, evaluate } = browser;
  const key = async (code, k = code) => { for (const type of ['keyDown', 'keyUp']) await call('Input.dispatchKeyEvent', { type, key: k, code }); };
  const start = async () => {
    await call('Page.navigate', { url: 'about:blank' });
    await call('Page.navigate', { url: `${origin}/app/#shift` });
    await waitFor(() => evaluate(`Boolean(document.querySelector('.modal[aria-label="Night Shift"]'))`).catch(() => false), 'the Night Shift page');
    await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Night Shift"] .btn-accent').click(); })()`);
    await waitFor(() => evaluate('liminal.viewer.explorer.shift.active && liminal.viewer.mode === "walk"').catch(() => false), 'the guard room', 120000);
    await evaluate('liminal.viewer.walk.session.resume()');
  };
  await evaluate(`localStorage.removeItem('liminal.runs.v1'); true`).catch(() => {});
  await start();
  const first = await evaluate(`(() => { const s = liminal.viewer.explorer.shift; return { worlds: s.worlds.length, cams: s.run.cams.length, clock: document.querySelector('.shift-clock')?.textContent ?? '' }; })()`);
  assert.equal(first.worlds, 2, 'night 1 has two wings open');
  assert.ok(first.cams >= 12, `${first.cams} cameras`);
  assert.match(first.clock, /Night 1 · 12:0\d AM/);
  // Kroppen (view3d/player-body.js): lastet, sittende i stolen (hoftene senket), og ikke synlig for ens egne øyne.
  await waitFor(() => evaluate('liminal.viewer.body.materials.length > 0').catch(() => false), 'the body', 60000);
  const body = await evaluate(`(() => { const b = liminal.viewer.body; return { y: b.group.position.y, visible: b.group.visible }; })()`);
  assert.ok(body.y < -0.3, `seated: ${body.y}`);
  assert.equal(body.visible, false, 'the body is not drawn in your own view');

  // Skjermen opp, et kamera videre, og lyden der.
  await key('Space', ' ');
  await key('ArrowRight');
  await waitFor(() => evaluate(`!document.querySelector('.shift-feed').hidden && /^CAM 02 · /.test(document.querySelector('.shift-label').textContent)`).catch(() => false), 'the camera feed', 20000); // vises i neste bilde
  const screen = await evaluate(`(() => { const s = liminal.viewer.explorer.shift; return { monitor: s.run.monitor, cam: s.run.cam, label: document.querySelector('.shift-label').textContent, shown: !document.querySelector('.shift-feed').hidden }; })()`);
  assert.deepEqual({ monitor: screen.monitor, cam: screen.cam, shown: screen.shown }, { monitor: true, cam: 1, shown: true }, 'Space raises the monitor and → switches camera');
  assert.match(screen.label, /^CAM 02 · /);
  await key('KeyL', 'l');
  await waitFor(() => evaluate(`/Sound played/.test(document.querySelector('.shift-status').textContent)`).catch(() => false), 'the sound message', 20000);

  // Skyggen står stille på kameraet man ser på – en stund (gen/shift-gaze.js): så svever den ut mens man ser (view3d/shift-drift.js).
  const gaze = await evaluate(`(async () => { const s = liminal.viewer.explorer.shift, ai = s.run.ai; ai.node = s.run.cams[s.run.cam]; ai.wait = 0; ai.goal = 'guard';
    s.gaze.strain = 0; const start = ai.node;
    for (let i = 0; i < 30; i++) s.update(0.5); const held = ai.node === start;
    for (let i = 0; i < 20 && ai.node === start; i++) s.update(0.5);
    return { held, left: ai.node !== start, drifting: !!s.path.drift, dropped: s.gaze.dropped }; })()`);
  assert.deepEqual(gaze, { held: true, left: true, drifting: true, dropped: false }, 'held while watched for a while, then it drifts away in view');
  // Et bilde fra en fløy (skolen), med den høye i det.
  const png = await evaluate(`(async () => { const v = liminal.viewer, s = v.explorer.shift; const k = s.run.cams.findIndex((id) => id.startsWith('w1:'));
    s.run.cam = k; s.run.ai.node = s.run.cams[k]; await new Promise((r) => setTimeout(r, 2500)); v.renderer.setAnimationLoop(null); v.postfx.render(0);
    const url = v.renderer.domElement.toDataURL('image/jpeg', 0.8).split(',')[1]; v.renderer.setAnimationLoop((t) => v._tick(t)); return url; })()`);
  writeFileSync('node_modules/.cache/shift.jpg', Buffer.from(png, 'base64'));

  // Usett i døren: natten er over, og resultatsiden sier det.
  await key('Space', ' ');
  await evaluate(`(() => { const s = liminal.viewer.explorer.shift, ai = s.run.ai; ai.node = 'guard'; ai.goal = 'guard'; ai.atDoor = 99; s.run.monitor = false; })()`);
  await waitFor(() => evaluate(`/It arrived/.test(document.querySelector('.modal[aria-label="Night Shift"]')?.textContent ?? '')`).catch(() => false), 'the result page (caught)', 30000);
  assert.equal(await evaluate('liminal.viewer.explorer.shift.active'), false);

  // 06:00: vunnet, og natt 2 er åpen.
  await start();
  await evaluate(`(() => { const s = liminal.viewer.explorer.shift; s.run.t = 479.5; s.run.ai.node = s.run.ai.f.wings[0].deep; s.run.ai.wait = 99; })()`);
  await waitFor(() => evaluate(`/Night 1 survived/.test(document.querySelector('.modal[aria-label="Night Shift"]')?.textContent ?? '')`).catch(() => false), 'the result page (dawn)', 30000);
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('liminal.runs.v1') ?? '{}').shift?.reached ?? null`), 2, 'night 2 is open');
  assert.deepEqual(browser.errors, []);
  console.log('PASS night shift: the guard room and two wings, monitor, cameras, sound, held while watched then drifting away, caught at the door, dawn opens night 2');
}
