// Nettlesersjekk av de fysiske hendelsene i Noclip (gen/noclip-kinetic.js, view3d/noclip-kinetic.js): på nivå 43 står man der
// plaststolene ble lagt ut langs veien (gen/noclip-kinetic-place.js), ser mot dem, og de flytter seg av seg selv – i spillets egen
// fysikk (view3d/softplay.js), og glir oppreist (world/soft-glide.js) i stedet for å velte. Fant feilen da hendelsene spurte
// etter walk.soft, som ikke finnes: ingenting skjedde.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';

export async function checkNoclipKinetic(browser, origin) {
  const { call, evaluate } = browser;
  const depth = 43; // chairSlide i KINETIC_PLAN (nivå 8 er tatt ut av planen)
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#noclip=${depth}` });
  await waitFor(() => evaluate(`/Test – level ${depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${depth}`);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${depth}`, 120000);
  await evaluate('liminal.viewer.walk.session.resume()'); // uten muselås står gåmodus på pause
  // Fysikken lastes for seg (cannon-es): vent på den.
  await waitFor(() => evaluate('!!liminal.viewer.walk.play.soft.phys').catch(() => false), 'soft physics', 60000);
  const result = await evaluate(`(async () => {
    const v = liminal.viewer, ex = v.explorer, w = v.walk.walker, l = v.walk.level, soft = v.walk.play.soft;
    const marked = l.objects.map((o, i) => [o, i]).filter(([o]) => o.kinetic === 1);
    if (!marked.length) return { marked: 0 };
    const start = marked.map(([, i]) => soft.bodyPose(i));
    // Fire meter vest for den første stolen, med blikket mot den.
    const p = start[0];
    [w.x, w.z] = [p.x - 4, p.z];
    w.yaw = Math.atan2(-(p.x - w.x), -(p.z - w.z));
    for (let i = 0; i < 60; i++) { ex.update(1 / 30); soft.update(1 / 30, w, false); }
    const end = marked.map(([, i]) => soft.bodyPose(i));
    const moved = end.map((e, k) => Math.hypot(e.x - start[k].x, e.z - start[k].z));
    const upright = marked.map(([, i]) => { const q = soft.phys.blocks.find((b) => b.i === i).body.quaternion; return 1 - 2 * (q.x * q.x + q.z * q.z) > 0.9; });
    return { marked: marked.length, fired: !!ex.noclip.zones.zone.level._kinetic?.primary, moved, upright };
  })()`);
  assert.ok(result.marked > 0, `level ${depth} has chairs laid out for the event`);
  assert.ok(result.fired, `the event on level ${depth} fires (${JSON.stringify(result)})`);
  assert.ok(Math.min(...result.moved) > 0.8, `the chairs move by themselves (${result.moved.map((m) => m.toFixed(2)).join(', ')} m)`);
  assert.ok(result.upright.every(Boolean), `and roll upright instead of falling over (${result.upright})`);
  const jpg = await evaluate(`(() => { const v = liminal.viewer; v.renderer.setAnimationLoop(null); v.walk.walker.applyToCamera(v.camera); v.postfx.render(0);
    const data = v.renderer.domElement.toDataURL('image/jpeg', 0.85).split(',')[1]; v.renderer.setAnimationLoop((t) => v._tick(t)); return data; })()`);
  writeFileSync('node_modules/.cache/noclip-kinetic.jpg', Buffer.from(jpg, 'base64'));
  await evaluate('liminal.viewer.exitWalk(false)');
  console.log(`PASS noclip kinetic: on level ${depth} the chairs laid out along the way roll away upright by themselves (${result.moved.map((m) => m.toFixed(1)).join(', ')} m)`);
}
