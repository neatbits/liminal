// Nettlesersjekk av Nightmare i Noclip (gen/noclip.js NOCLIP_NIGHTMARE): med Nightmare valgt er nivåene fra 21 Nightmare mens man går
// (view3d/zones.js noclipLook), skikkelsen er ikke lenger sky (view3d/explore.js), den jakter når lyset er borte, og tar den deg,
// våkner man ved inngangen til nivået (view3d/nightmare.js wakeAtWayIn) – på samme nivå, ikke i butikken eller et nytt nivå.
import assert from 'node:assert/strict';
import { waitFor } from './browser-driver.mjs';

export async function checkNoclipNightmare(browser, origin) {
  const { call, evaluate } = browser;
  // Et generert nivå med vanlig gulv: 73 er nå et utsiktsnivå (broen høyt over skikkelsen), og nivå 21 tok over et halvt minutt å bygge i hodeløs Chrome.
  const depth = 46;
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#noclip=${depth}` });
  await waitFor(() => evaluate(`/Test – level ${depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${depth}`);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${depth}`, 120000);
  await evaluate('void liminal.viewer.walk.session.resume()'); // uten muselås står gåmodus på pause (ikke vent på muselåsen)
  // Nightmare som valgt på Noclip-siden (view3d/noclip.js start: zones.cap), og nivået bygget på nytt med det, som ved start.
  await evaluate(`(async () => { const ex = liminal.viewer.explorer; ex.noclip.zones.cap = 'nightmare'; await ex.noclip.jump(${depth}); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${depth} again`, 120000);
  const mood = await evaluate(`(() => { const v = liminal.viewer, ex = v.explorer; return { mood: v.settings.mood, monster: ex.mood.monster, chase: !!ex.mood.chase }; })()`);
  assert.equal(mood.mood, 'nightmare', `level ${depth} is Nightmare while you walk (${JSON.stringify(mood)})`);
  assert.equal(mood.monster, 'hunt', 'the figure hunts');
  // Gå et stykke inn, slukk lyset og la skikkelsen komme (i biter: hvert kall har en tidsgrense).
  const inside = await evaluate(`(() => {
    const v = liminal.viewer, ex = v.explorer, w = v.walk.walker, l = v.walk.level;
    const floor = (x, z) => l.tiles[Math.floor(z) * l.w + Math.floor(x)] === 1;
    for (let dx = 8; dx >= 2; dx--) if (floor(l.spawn.x + dx, l.spawn.z)) { w.x = l.spawn.x + dx; break; }
    ex.blackout = { phase: 'dark', power: 0, update: () => null }; // strømbrudd (view3d/events.js Blackout)
    return w.x - l.spawn.x;
  })()`);
  let caught = null;
  for (let chunk = 0; chunk < 40 && !caught?.busy; chunk++) {
    caught = await evaluate(`(() => {
      const ex = liminal.viewer.explorer;
      for (let f = 0; f < 30 && !ex.busy; f++) ex.update(1 / 30);
      const ai = ex.scary.ai, w = liminal.viewer.walk.walker;
      return { busy: ex.busy, shy: ex.scary.shy, state: ai?.state ?? null, dist: ai ? Math.hypot(ai.x - w.x, ai.z - w.z) : null };
    })()`);
    caught.seconds = chunk + 1;
  }
  caught.inside = inside;
  assert.equal(caught.shy, false, 'the figure is no longer shy in Nightmare');
  assert.ok(caught.inside >= 2, `the walk starts a few metres into the level (${caught.inside} m)`);
  assert.ok(caught.busy, `the figure hunts in the dark and catches you (${JSON.stringify(caught)})`);
  await waitFor(() => evaluate('!liminal.viewer.explorer.busy').catch(() => false), 'waking up', 120000);
  const woke = await evaluate(`(() => {
    const v = liminal.viewer, ex = v.explorer, w = v.walk.walker, l = v.walk.level;
    return { depth: ex.depth, dx: Math.abs(w.x - l.spawn.x), dz: Math.abs(w.z - l.spawn.z), store: !ex.noclip.zones.active, mood: v.settings.mood };
  })()`);
  assert.equal(woke.depth, depth, `you wake on the same level (${JSON.stringify(woke)})`);
  assert.ok(!woke.store, 'not back in the store');
  assert.ok(woke.dx < 1 && woke.dz < 1, `at the way into the level (${woke.dx.toFixed(2)}, ${woke.dz.toFixed(2)} m)`);
  assert.equal(woke.mood, 'nightmare', 'and it is still Nightmare');
  await evaluate('liminal.viewer.exitWalk(false)');
  console.log(`PASS noclip nightmare: level ${depth} is Nightmare, the figure caught you after ${caught.seconds} s in the dark, and you woke at the way in`);
}
