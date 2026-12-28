import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';

// Noclip (view3d/noclip.js) fra menyens lenke (app/#noclip): butikken, gjennom firkanten inn i Level 0, tilbake til
// butikken, og rekorden når man går ut. Bilder: node_modules/.cache/noclip-*.jpg.
export async function checkNoclip(browser, origin) {
  const { call, evaluate } = browser;
  await call('Emulation.setDeviceMetricsOverride', { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#noclip` });
  await waitFor(() => evaluate('Boolean(document.querySelector(\'.modal[aria-label="Noclip"]\'))').catch(() => false), 'Noclip page');
  await evaluate(`(() => { liminal.layout.set('3d'); liminal.viewer.updateSettings({ mood: 'liminal' }); localStorage.removeItem('liminal.runs.v1');
    document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate('Boolean(liminal.viewer.explorer.noclip.run && liminal.viewer.walk.level.theme === "store" && !liminal.viewer.explorer.busy)').catch(() => false), 'the store');
  // Første tur (view3d/noclip-intro.js): hintene ett om gangen, det første om å gå og se seg rundt.
  const intro = await evaluate(`({ active: liminal.viewer.explorer.noclip.intro.active, text: document.querySelector('.hud-message')?.textContent ?? '' })`);
  assert.equal(intro.active, true, 'the first walk in the store has hints');
  assert.match(intro.text, /WASD to walk/);
  const shot = async (name) => writeFileSync(`node_modules/.cache/noclip-${name}.jpg`, Buffer.from(await evaluate(`(async () => {
    const v = liminal.viewer; await new Promise((r) => setTimeout(r, 1500)); for (let i = 0; i < 10; i++) v.fogLight.update(0.5); v.postfx.render(0);
    return v.renderer.domElement.toDataURL('image/jpeg', 0.8).split(',')[1]; })()`), 'base64'));
  const view = (x, z, yaw) => evaluate(`(() => { const v = liminal.viewer, w = v.walk.walker; v.renderer.setAnimationLoop(null);
    [w.x, w.z] = [${x}, ${z}]; w.floorY = 0; w.yaw = ${yaw}; w.pitch = -0.08; w.applyToCamera(v.camera); })()`);
  // Går rett inn i veggen innenfor den svarte rammen (uten loading screen): oppdaterer modusen.
  const lean = (expect) => evaluate(`(async () => {
    const v = liminal.viewer, ex = v.explorer, w = v.walk.walker, m = v.walk.level.noclip;
    const step = v.explorer.noclip.camp.has ? 0.45 : 0.25;
    [w.x, w.z] = [m.x + 0.5 + m.dx * step, m.z + 0.5 + m.dz * step]; w.yaw = Math.atan2(-m.dx, -m.dz);
    for (let i = 0; i < 20 && !ex.busy; i++) { ex.update(0.05); if (v.walk.level.noclip !== m) break; }
    for (let i = 0; i < 400 && ex.busy; i++) await new Promise((r) => setTimeout(r, 20));
    return ${expect};
  })()`);

  const store = await evaluate(`(() => { const v = liminal.viewer, ex = v.explorer;
    return { mood: v.settings.mood, depth: ex.depth, mark: Boolean(v.walk.level.noclip), sofa: v.walk.level.objects.some((o) => o.id === 'sofa'),
      tapes: ex.tapes.items.length, extra: ex.noclip.extra() }; })()`);
  assert.deepEqual({ ...store, extra: /NOCLIP · THE STORE/.test(store.extra) }, { mood: 'normal', depth: 0, mark: true, sofa: true, tapes: 0, extra: true });
  // Stemningen følger dybden i Noclip og kan ikke endres underveis (view3d/mood.js lockMood): X gjør ingenting, velgeren er skjult.
  const locked = await evaluate(`(() => { const v = liminal.viewer; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX', bubbles: true }));
    v.setMood('nightmare'); return { mood: v.settings.mood, hidden: getComputedStyle(document.querySelector('.hud-sec-mood')).display === 'none' }; })()`);
  assert.deepEqual(locked, { mood: 'normal', hidden: true }, 'the mood cannot be changed during a Noclip run');
  await view(17.5, 3.5, Math.PI - 0.5);
  await shot('store');
  const cashier = await evaluate(`(async () => { const v = liminal.viewer; await v.world.objects.ready;
    const i = v.walk.level.objects.findIndex((o) => o.id === 'cashier'); let skinned = false;
    v.world.objects.items[i]?.traverse((o) => (skinned ||= !!o.isSkinnedMesh)); return skinned; })()`);
  assert.equal(cashier, true, 'the cashier is animated');
  // E foran disken: ekspeditøren sier replikken sin (view3d/noclip-cashier.js), én gang per tur.
  const talk = await evaluate(`(async () => { const v = liminal.viewer, w = v.walk.walker;
    [w.x, w.z] = [28.5, 6.6]; w.yaw = 0; w.applyToCamera(v.camera);
    const before = v.walk.interact.prompt(); const used = v.walk.interact.use();
    const text = document.querySelector('.hud-message')?.textContent ?? '', after = v.walk.interact.prompt();
    for (let i = 0; i < 100 && !performance.getEntriesByType('resource').some((e) => /come_back_saturday/.test(e.name)); i++) await new Promise((r) => setTimeout(r, 50));
    return { before, used, text, after, ctx: !!v.audio.ctx, loaded: performance.getEntriesByType('resource').some((e) => /come_back_saturday/.test(e.name)) }; })()`);
  assert.match(talk.before ?? '', /talk to the cashier/);
  assert.equal(talk.used, true, 'E talks to the cashier');
  assert.match(talk.text, /Saturday/, 'with the line as a subtitle');
  assert.notEqual(talk.after, talk.before, 'only once per run');
  if (talk.ctx) assert.equal(talk.loaded, true, 'the recording is in the build');
  await view(28.4, 8.5, 0);
  await shot('cashier');
  await view(20.5, 21.6, Math.PI);
  await shot('mark');
  await view(26.5, 17.6, 2.04); // lageret fra døren: møblene
  await shot('storeroom');

  // Campingsettet står foran firkanten (view3d/noclip-camp.js): uten det kommer man ikke gjennom, og E tar det med.
  const blocked = await lean(`({ depth: ex.depth, has: ex.noclip.camp.has })`);
  assert.deepEqual(blocked, { depth: 0, has: false }, 'the camping kit blocks the way through until it is taken');
  const kit = await evaluate(`(() => { const v = liminal.viewer, w = v.walk.walker, m = v.walk.level.noclip;
    [w.x, w.z] = [m.x + 0.5 + m.dx * 0.6, m.z + 0.5 + m.dz * 0.6]; w.yaw = Math.atan2(-m.dx, -m.dz);
    let prompt = v.walk.interact.prompt(), used = false;
    for (let i = 0; i < 3 && !/camping kit/.test(prompt ?? ''); i++) { v.walk.interact.use(); prompt = v.walk.interact.prompt(); } // krittbiten først
    used = v.walk.interact.use();
    return { prompt, used, has: v.explorer.noclip.camp.has, left: v.walk.level.objects.some((o) => o.id === 'campkit') }; })()`);
  assert.match(kit.prompt ?? '', /take the camping kit/);
  assert.deepEqual({ used: kit.used, has: kit.has, left: kit.left }, { used: true, has: true, left: false }, 'E takes the camping kit');

  const inside =await lean(`({ depth: ex.depth, theme: v.walk.level.theme, mood: v.settings.mood, back: Boolean(v.walk.level.noclip), tapes: ex.tapes.items.length })`);
  assert.deepEqual(inside, { depth: 1, theme: 'backrooms', mood: 'normal', back: true, tapes: 0 }, 'through the wall into Level 0, with a way back');
  await evaluate(`(() => { const v = liminal.viewer, w = v.walk.walker; v.renderer.setAnimationLoop(null); w.yaw += Math.PI; w.pitch = -0.1; w.applyToCamera(v.camera); })()`);
  await shot('level0');
  // Ingen skitt i Noclip før nivå 25 (gen/noclip.js noclipGrime), uansett stemning (world/grime.js).
  const grime = await evaluate(`(() => { let u = null;
    liminal.viewer.world.group.traverse((o) => { if (!u && o.isMesh && o.material?.uniforms?.uGrimeZone) u = o.material.uniforms; });
    return [u?.uGrime.value, u?.uGrimeZone.value]; })()`);
  assert.deepEqual(grime, [0, 0], 'Noclip is clean near the store');
  const map = await evaluate(`(() => { const v = liminal.viewer, ex = v.explorer; for (let i = 0; i < 3; i++) ex.update(0.25);
    const z = ex.noclip.zones.zone, c = document.querySelector('.hud-minimap'); let seen = 0; for (const s of z.seen ?? []) seen += s;
    return { shown: !c.hidden, seen: seen > 5 }; })()`); // frøet er tilfeldig: av og til starter man i en trang krok
  assert.deepEqual(map, { shown: true, seen: true }, 'the map shows what you have seen');
  // M: det store kartet (og ikke lyden) – etter en tur rundt i området, så det er noe å se.
  const press = () => evaluate(`(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', bubbles: true }));
    const v = liminal.viewer, ex = v.explorer, z = ex.noclip.zones.zone, w = v.walk.walker, home = [w.x, w.z];
    for (let k = 0; k < 40; k++) { [w.x, w.z] = [3 + (k * 7) % (z.level.w - 6), 3 + (k * 13) % (z.level.h - 6)]; if (v.walk.level.tiles[Math.floor(w.z) * z.level.w + Math.floor(w.x)] === 1) ex.update(0.25); }
    [w.x, w.z] = home; ex.update(0.25);
    return { big: document.querySelector('.hud-minimap').classList.contains('big'), sound: v.settings.sound }; })()`);
  const sound = await evaluate('liminal.viewer.settings.sound');
  const on = await press();
  writeFileSync('node_modules/.cache/noclip-map.png', Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  // Rullehjulet zoomer det store kartet (view3d/minimap.js), og kartet sier hvor dypt man er.
  const zoom = await evaluate(`(() => { const m = liminal.viewer.explorer.noclip.map, before = m.zoom;
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, cancelable: true })); const closer = m.zoom;
    for (let i = 0; i < 12; i++) window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true }));
    return { closer: closer > before, far: m.zoom }; })()`);
  assert.deepEqual(zoom, { closer: true, far: 1.5 }, 'scrolling zooms the big map, within limits');
  // Det store kartet dekker det meste av skjermen, og man går videre med det oppe (steer gir false). Med høyre museknapp nede
  // drar musa kartet (og blikket står stille); går man videre, glir kartet tilbake dit man står.
  const pan = await evaluate(`(() => { const v = liminal.viewer, m = v.explorer.noclip.map, c = m.canvas;
    let look = [-200, 100];
    const input = { forward: 0, strafe: 0, secondary: true, consumeLook: () => { const o = look; look = [0, 0]; return o; } };
    const held = v.walk.steer(0.1, input); const moved = [...m.pan];
    for (let i = 0; i < 60; i++) m.steer(0.05, { ...input, secondary: false, forward: 1 });
        return { held, east: moved[0] > 0, north: moved[1] < 0, back: m.pan.every((p) => p === 0),
      cover: c.clientWidth / c.parentElement.clientWidth > 0.8 && c.clientHeight / c.parentElement.clientHeight > 0.7, sharp: c.width >= c.clientWidth }; })()`);
  assert.deepEqual(pan, { held: false, east: true, north: true, back: true, cover: true, sharp: true }, 'a big map you can walk with: right-drag moves it, walking brings it back');
  const off = await press();
  assert.deepEqual([on, off], [{ big: true, sound }, { big: false, sound }], 'M shows the big map in Noclip, not the sound');
  const tab = await evaluate(`(() => { const big = () => document.querySelector('.hud-minimap').classList.contains('big'), out = [];
    for (let i = 0; i < 2; i++) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab', bubbles: true, cancelable: true })); out.push(big()); }
    return out; })()`);
  assert.deepEqual(tab, [true, false], 'Tab opens and closes the big map too');

  // Brevene (view3d/letters.js): det første henger alltid i det første området. E tar det ned og viser det.
  const letter = await evaluate(`(async () => {
    const v = liminal.viewer, ex = v.explorer, w = v.walk.walker, home = [w.x, w.z, w.yaw];
    await v.world.objects.ready;
    const i = v.walk.level.objects.findIndex((o) => o.id === 'letter'), o = v.walk.level.objects[i];
    if (!o) return { found: false };
    // Lappen henger på veggen (forsiden etter rot): stå foran den og se på den.
    const f = [[0, 1], [-1, 0], [0, -1], [1, 0]][o.rot & 3];
    [w.x, w.z] = [o.x + 0.5 + f[0] * 0.6, o.z + 0.5 + f[1] * 0.6]; w.yaw = Math.atan2(f[0], f[1]); w.pitch = 0; w.applyToCamera(v.camera);
    const before = v.walk.interact.prompt();
    v.walk.interact.use(); // E (useDoor går hit først; på pause gjør E ingenting)
    const el = document.querySelector('.hud-letter');
    const out = { found: true, n: o.n, prompt: before, open: !el.hidden, text: el.querySelector('.hud-letter-paper').textContent.slice(0, 40),
      foot: el.querySelector('.hud-letter-foot').textContent, hidden: v.world.objects.items[i]?.visible === false, extra: ex.noclip.extra(),
      saved: JSON.parse(localStorage.getItem('liminal.runs.v1') ?? '{}').noclip?.letters };
    return out; })()`);
  assert.equal(letter.found, true, 'a letter hangs in the first area');
  assert.equal(letter.n, 0);
  assert.match(letter.prompt, /take the letter/);
  assert.equal(letter.open, true, 'E opens the letter');
  assert.match(letter.text, /^June/);
  assert.match(letter.foot, /^1 letter ·/, 'the count, without saying how many there are');
  assert.equal(letter.hidden, true, 'taken: gone from the wall');
  assert.match(letter.extra, /LETTERS 1$/);
  assert.deepEqual(letter.saved, [0], 'saved straight away');
  writeFileSync('node_modules/.cache/noclip-letter.png', Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const closed = await evaluate(`(() => { liminal.viewer.walk.interact.use(); return document.querySelector('.hud-letter').hidden; })()`);
  assert.equal(closed, true, 'E again puts it away');

  // Ingen dører: langs gangen i øst ligger neste område klart, og over skjøten bytter man uten svart skjerm – og tilbake.
  await evaluate(`(async () => {
    const v = liminal.viewer, z = v.explorer.noclip.zones, w = v.walk.walker;
    for (let i = 0; i < 200 && !z.list[1]?.world; i++) await new Promise((r) => setTimeout(r, 50));
    v.renderer.setAnimationLoop(null);
    [w.x, w.z] = [z.zone.level.w - 7.5, z.zone.exit + 1.5]; w.floorY = 0; w.yaw = -Math.PI / 2; w.pitch = -0.05; w.applyToCamera(v.camera);
  })()`);
  await shot('seam');
  const cross = (east) => evaluate(`(() => {
    const v = liminal.viewer, ex = v.explorer, z = ex.noclip.zones, w = v.walk.walker, l = z.zone.level;
    [w.x, w.z] = ${east} ? [l.w - 3.8, z.zone.exit + 1.5] : [3.8, z.zone.entry + 1.5];
    ex.update(0.016);
    return { depth: ex.depth, theme: v.walk.level.theme, x: Math.round(w.x * 10) / 10, worlds: z.list.filter((q) => q.world).length,
      black: v.hud.black.classList.contains('on'), worker: Boolean(z.worker) };
  })()`);
  const over = await cross(true);
  assert.equal(over.depth, 2, 'over the seam into the next area');
  assert.notEqual(over.theme, 'backrooms');
  assert.equal(over.x, 4.2, 'the same spot, now in the next area');
  assert.ok(over.worlds >= 2, `both areas built: ${over.worlds}`);
  assert.equal(over.black, false, 'no fade to black');
  assert.equal(over.worker, true, 'the next area is made in the background (view3d/zone-worker.js)');
  // Lagringen ved skjøten kommer 250 ms etter (view3d/noclip.js _saveTimer, så den ikke hakker i selve overgangen).
  const resume = await evaluate(`(async () => { await new Promise((r) => setTimeout(r, 400));
    return JSON.parse(localStorage.getItem('liminal.runs.v1') ?? '{}').noclip?.resume; })()`);
  assert.equal(resume?.zone, 1, 'the run is saved at every seam (Continue)');
  assert.ok(resume?.maps?.[0], 'with what you have seen on the map (world/discover.js packSeen)');
  assert.equal(over.theme, 'office', 'level 2 is always the same (gen/noclip-plan.js)');
  const back = await cross(false);
  assert.deepEqual([back.depth, back.theme], [1, 'backrooms'], 'and back again');

  const home = await lean(`({ depth: ex.depth, theme: v.walk.level.theme, mood: v.settings.mood })`);
  assert.deepEqual(home, { depth: 0, theme: 'store', mood: 'normal' }, 'back through the square into the store');
  const left = await evaluate(`(() => { liminal.viewer.exitWalk(false); return { saved: JSON.parse(localStorage.getItem('liminal.runs.v1') ?? '{}').noclip, mood: liminal.viewer.settings.mood, run: liminal.viewer.explorer.noclip.active, locked: Boolean(liminal.viewer.moodLocked) }; })()`);
  assert.deepEqual({ ...left, saved: { ...left.saved, bestDistance: left.saved.bestDistance > 0 } }, { saved: { runs: 1, bestDepth: 2, bestDistance: true, letters: [0], intro: true }, mood: 'liminal', run: false, locked: false },
    'back in the store: nothing to continue');

  // Continue (gen/noclip.js, noclipResume): siden har Continue som hovedknapp, og man står ved inngangen til området man var i.
  await evaluate(`(() => { const runs = JSON.parse(localStorage.getItem('liminal.runs.v1')); runs.noclip.resume = ${JSON.stringify(resume)};
    localStorage.setItem('liminal.runs.v1', JSON.stringify(runs)); })()`);
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#noclip` });
  await waitFor(() => evaluate('Boolean(document.querySelector(\'.modal[aria-label="Noclip"]\'))').catch(() => false), 'Noclip page with Continue');
  // Brevene man har funnet (ui/letters-dialog.js): fra Noclip-siden, les det igjen, og Back går tilbake hit.
  const reader = await evaluate(`(async () => {
    const wait = () => new Promise((r) => setTimeout(r, 400));
    const page = () => document.querySelector('.modal[aria-label="Noclip"]');
    [...page().querySelectorAll('button')].find((b) => b.textContent.trim() === 'Letters (1)')?.click(); await wait();
    const m = document.querySelector('.modal[aria-label="Ellis\\'s letters"]');
    if (!m) return { open: false };
    const items = [...m.querySelectorAll('.letters-item')].map((b) => b.textContent);
    m.querySelector('.letters-item').click();
    const paper = m.querySelector('.letters-paper')?.textContent.slice(0, 5);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); // fra brevet: til listen
    const list = Boolean(m.querySelector('.letters-item'));
    m.querySelector('.btn-accent').click(); await wait(); // Back
    return { open: true, items, paper, list, back: Boolean(page()) }; })()`);
  assert.deepEqual(reader, { open: true, items: ['No. 1'], paper: 'June ', list: true, back: true }, 'the letters can be read again from the Noclip page');
  const buttons = await evaluate(`(() => { liminal.layout.set('3d'); const m = document.querySelector('.modal[aria-label="Noclip"]');
    const out = [...m.querySelectorAll('button')].map((b) => b.textContent.trim()).filter(Boolean); m.querySelector('.btn-accent').click(); return out; })()`);
  assert.ok(buttons.includes('Continue – level 2') && buttons.includes('New run'), `Continue and New run: ${buttons}`);
  // Prestasjonene (core/achievements.js): tjent på turen (gjennom veggen, det første brevet), og en side fra Noclip-siden.
  assert.ok(buttons.some((b) => /^Achievements \(\d+\/\d+\)$/.test(b)), `Achievements on the Noclip page: ${buttons}`);
  const earned = await evaluate(`Object.keys(JSON.parse(localStorage.getItem('liminal.runs.v1')).achievements ?? {})`);
  assert.ok(['NOCLIPPED', 'FIRST_LETTER'].every((id) => earned.includes(id)), `achievements: ${earned}`);
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('liminal.runs.v1')).noclip.intro`), true, 'the hints are done once you go through the wall');
  const t0 = Date.now(); // nivå 2 og naboene (nivå 3 er supermarkedet) bygges: i SwiftShader nærmere et minutt
  await waitFor(() => evaluate('Boolean(liminal.viewer.explorer.noclip.run && liminal.viewer.explorer.depth === 2 && !liminal.viewer.explorer.busy)').catch(() => false), 'continued run', 120000);
  console.log(`  continued run ready in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const continued = await evaluate(`(() => { const v = liminal.viewer, ex = v.explorer, w = v.walk.walker;
    return { theme: v.walk.level.theme, x: w.x, far: Math.round(ex.noclip.zones.distance), extra: ex.noclip.extra() }; })()`);
  assert.equal(continued.theme, over.theme, 'the same area as before (same seed)');
  assert.ok(continued.x > 4 && continued.x < 7, `at the entrance: ${continued.x}`);
  assert.ok(Math.abs(continued.far - resume.distance) < 3, `distance carries on: ${continued.far} vs ${resume.distance}`);
  assert.match(continued.extra, /NOCLIP · LEVEL 2/);
  const west = await cross(false);
  assert.deepEqual([west.depth, west.theme], [1, 'backrooms'], 'the areas before are made on the way back');
  // Kartet fra før man gikk ut er der fortsatt (view3d/zones.js leser resume.maps når området lages).
  const kept = await evaluate(`(() => { const zs = liminal.viewer.explorer.noclip.zones, seen = zs.zone.seen; let n = 0, m = 0;
    for (const s of seen) n += s; for (const part of ${JSON.stringify(resume.maps[0])}.split('.').filter((_, k) => k % 2)) m += parseInt(part, 36);
    return { n, m }; })()`);
  assert.ok(kept.m > 0 && kept.n >= kept.m, `the map of level 1 is kept after Continue: ${kept.n} cells seen, ${kept.m} saved`);
  assert.equal(await evaluate('Boolean(liminal.viewer.walk.level.noclip)'), true, 'with the square back to the store');
  // Lyskart i et område (world/lightmapper.js): bygget på den klippede skyggeleggeren (world/clip.js), og tilbake.
  // Ventes på herfra, ikke inne i én kommando: Level 0 kan ta rundt et halvt minutt i SwiftShader (grensen for én kommando).
  // Naboområdene tas ut av scenen så lenge: lyskartet får 6 ms per bilde (world/frame-budget.js), og i SwiftShader gjør det store
  // kjøpesenteret ved siden av hvert bilde så langt at lyskartet ellers ikke blir ferdig innen grensen.
  // Midt i området, langt fra skjøtene: der legger view3d/zone-show.js (hurry) naboen inn igjen med en gang.
  await evaluate(`(() => { const v = liminal.viewer, zs = v.explorer.noclip.zones; v.walk.walker.x = zs.zone.level.w / 2;
    window.__away = zs.list.filter((z) => z?.world && z !== zs.zone && z.world.group.parent);
    for (const z of window.__away) v.scene.remove(z.world.group);
    // Tegningen står så lenge (tidsbudsjettet går fortsatt hvert bilde, world/frame-budget.js): i SwiftShader tar et bilde nesten et
    // sekund, og lyskartet fikk ellers ikke 6 ms nok ganger innen grensen.
    v.renderer.setAnimationLoop(null);
    v.updateSettings({ lighting: 'detailed' }); window.__lm = v.world.lightmap; })()`);
  await waitFor(() => evaluate(`window.__lm.state === 'ready'`).catch(() => false), 'the lightmap', 120000).catch(() => {});
  const lightmap = await evaluate(`(async () => {
    const v = liminal.viewer, lm = window.__lm;
    let m = null; v.world.group.traverse((o) => { if (!m && o.isMesh && o.name === 'floor') m = o.material; });
    v.world.update(0, [1, 1, 1, 1]); v.postfx.render(0);
    const out = { state: lm.state, lightmapped: 'USE_LIGHTMAP' in m.defines, clipped: m.clipping === true && /clipping_planes_fragment/.test(m.fragmentShader),
      programs: v.renderer.info.programs.every((p) => p.diagnostics?.runnable !== false) };
    v.updateSettings({ lighting: 'standard' });
    v.renderer.setAnimationLoop((t) => v._tick(t));
    for (const z of window.__away) if (z.world) v.scene.add(z.world.group); // kastet imens (for langt unna): ikke tilbake
    return out; })()`);
  assert.deepEqual(lightmap, { state: 'ready', lightmapped: true, clipped: true, programs: true }, 'lightmaps in Noclip, clipped at the seams');
  // Ut av turen: oppsummeringen (view3d/run-summary.js; turen må vare litt, så tiden settes fram).
  const quit = await evaluate(`(async () => { const ex = liminal.viewer.explorer; ex.stats.time = 95; liminal.viewer.exitWalk(false);
    await new Promise((r) => setTimeout(r, 300));
    const m = document.querySelector('.modal[aria-label="Noclip – how far you got"]');
    const out = { resume: JSON.parse(localStorage.getItem('liminal.runs.v1')).noclip.resume, summary: m?.querySelector('.daily-time')?.textContent, facts: m?.textContent ?? '' };
    m?.querySelector('.btn-accent').click();
    return out; })()`);
  assert.equal(quit.resume?.zone, 0, 'saved where you left');
  assert.match(quit.summary ?? '', /^Level \d+ · \d+ m in$/, 'a summary when you leave a run');
  assert.match(quit.facts, /walked · ⏱ 1:35/);

  // For testing: en testtur rett til nivå 42; PageDown går videre, og ingenting lagres.
  const saved = await evaluate(`localStorage.getItem('liminal.runs.v1')`);
  await call('Page.navigate', { url: 'about:blank' });
  // Ctrl+G på Noclip-siden (også i programmet): testsiden med nivået i et felt; app/#noclip=n går rett dit (check-noclip-things.mjs).
  await call('Page.navigate', { url: `${origin}/app/#noclip` });
  await waitFor(() => evaluate(`Boolean(document.querySelector('.modal[aria-label="Noclip"]'))`).catch(() => false), 'the Noclip page');
  const picker = await evaluate(`(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG', key: 'g', ctrlKey: true, bubbles: true, cancelable: true }));
    const field = document.querySelector('.modal[aria-label="Noclip"] .jump-level'); if (!field) return null;
    const focused = document.activeElement === field; field.value = '42'; field.dispatchEvent(new Event('input', { bubbles: true }));
    return { focused, label: field.closest('.modal').querySelector('.btn-accent').textContent }; })()`);
  assert.deepEqual(picker, { focused: true, label: 'Test – level 42' }, 'Ctrl+G: the test run page, with the level in a field');
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate('liminal.viewer.explorer.depth === 42 && !liminal.viewer.explorer.busy').catch(() => false), 'level 42');
  const jumped = await evaluate(`(async () => { const v = liminal.viewer, ex = v.explorer; v.walk.session.resume();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'PageDown', bubbles: true, cancelable: true }));
    for (let i = 0; i < 200 && (ex.busy || ex.depth !== 43); i++) await new Promise((r) => setTimeout(r, 25));
    const out = { depth: ex.depth, theme: v.walk.level.theme, test: ex.noclip.run.test };
    ex.stats.time = 30; v.exitWalk(false); await new Promise((r) => setTimeout(r, 300));
    document.querySelector('.modal[aria-label$="how far you got"] .btn-accent')?.click();
    return { ...out, saved: localStorage.getItem('liminal.runs.v1') }; })()`);
  assert.deepEqual({ depth: jumped.depth, theme: jumped.theme, test: jumped.test }, { depth: 43, theme: 'garage', test: true }, 'PageDown: the next of the hundred levels');
  assert.equal(jumped.saved, saved, 'a test run saves nothing');
  assert.deepEqual(browser.errors, []);
  console.log('PASS noclip: the store, through the square into Level 0, map zoom, a letter picked up and read, over a seam with no doors and back, back to the store, record, letters page, Continue, summary, test run to a level');
}
