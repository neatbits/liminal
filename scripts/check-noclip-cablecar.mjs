// Nettlesersjekk av de ni nivåene i byen som tok plassen til halvparten av utsiktsnivåene (gen/city-levels.js): hvert bygges på en
// testtur (app/#noclip=n) uten feil og gir et bilde som ikke er svart, og på 91 går taubanen (view3d/cable-car.js): man står ved
// kanten av perrongen i vest, E tar en inn, den går over kløften med en selv i, gulvet i kabinen bærer (walker.carry), og E slipper en ut i øst.
// På 56 (takbanen) plukker E opp en basketball (view3d/ball-carry.js), den følger med i hånda, og et kast sender den av gårde.
// Bilder: node_modules/.cache/noclip-city-level-<n>.jpg.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { waitFor } from './browser-driver.mjs';
import { checkMetro } from './check-noclip-metro.mjs';

const NEW_CITY = [3, 33, 38, 44, 56, 75, 77, 91, 93, 95]; // 3: T-banen inn til byen (check-noclip-metro.mjs)

async function openLevel(browser, origin, depth) {
  const { call, evaluate } = browser;
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#noclip=${depth}` });
  await waitFor(() => evaluate(`/Test – level ${depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${depth}`);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${depth}`, 120000);
  await evaluate('liminal.viewer.walk.session.resume()'); // uten muselås står gåmodus på pause
}

// Et bilde fra der man begynner, og hvor lyst det er i snitt (et svart bilde = noe feilet i tegningen).
const shoot = (browser, depth) => browser.evaluate(`(() => { const v = liminal.viewer; v.renderer.setAnimationLoop(null);
    for (let i = 0; i < 4; i++) { v.walk.world.update(i * 0.016, [1, 1, 1, 1]); v.walk.walker.applyToCamera(v.camera); v.postfx.render(0.016); }
    const c = document.createElement('canvas'); [c.width, c.height] = [64, 40];
    const g = c.getContext('2d'); g.drawImage(v.renderer.domElement, 0, 0, 64, 40);
    const px = g.getImageData(0, 0, 64, 40).data; let sum = 0;
    for (let i = 0; i < px.length; i += 4) sum += px[i] + px[i + 1] + px[i + 2];
    const jpg = v.renderer.domElement.toDataURL('image/jpeg', 0.8).split(',')[1];
    v.renderer.setAnimationLoop((t) => v._tick(t));
    return { light: sum / (px.length / 4) / 3, jpg, scene: v.explorer.noclip.zones.zone.level.scene }; })()`).then((r) => {
  writeFileSync(`node_modules/.cache/noclip-city-level-${depth}.jpg`, Buffer.from(r.jpg, 'base64'));
  return r;
});

// 56: ved en ball på banen gir E «pick up» (WalkMode.useDoor spør play.hands først), ballen følger hånda når man snur seg, og et kast sender den bort fra en.
async function checkBasketball(browser) {
  const here = 'const v = liminal.viewer, w = v.walk.walker, hands = v.walk.play.hands, soft = v.walk.play.soft;';
  await waitFor(() => browser.evaluate(`(() => { ${here} return !!soft.phys; })()`).catch(() => false), 'ball physics', 60000);
  const r = await browser.evaluate(`(() => { ${here}
    const i = hands._balls()[0], b = soft.bodyPose(i);
    [w.x, w.z, w.vx, w.vz, w.yaw, w.pitch] = [b.x + 1, b.z, 0, 0, Math.PI / 2, 0.2];
    const step = (n) => { for (let k = 0; k < n; k++) v.walk.play.update(0.05, w, false); };
    step(1);
    const out = { prompt: hands.prompt(), used: hands.use(), held: hands.held === i };
    w.yaw = 0; step(5);
    const h = soft.bodyPose(i);
    out.inHand = Math.hypot(h.x - w.x, h.z - (w.z - 0.5)) < 0.3; // THROW.HAND[0] foran
    out.dropPrompt = hands.prompt();
    hands.charge = 0.5; hands._throw();
    step(6);
    const t = soft.bodyPose(i);
    out.flew = w.z - t.z;
    out.free = hands.held == null;
    return out; })()`);
  assert.match(String(r.prompt), /pick up the ball/, `E by the basketball: pick it up (${JSON.stringify(r)})`);
  assert.ok(r.used && r.held && r.inHand, `the ball follows the hand (${JSON.stringify(r)})`);
  assert.match(String(r.dropPrompt), /throw/, 'holding the ball: the prompt says how to throw');
  assert.ok(r.free && r.flew > 1.5, `a throw sends the ball away (${r.flew?.toFixed(2)} m)`);
}

/** levels: bare disse av bynivåene (--levels i check-browser.mjs); andre nivåer hoppes over med en melding. */
export async function checkNoclipCableCar(browser, origin, picked = null) {
  const { evaluate } = browser;
  const levels = picked?.length ? NEW_CITY.filter((d) => picked.includes(d)) : NEW_CITY;
  const skipped = (picked ?? []).filter((d) => !NEW_CITY.includes(d));
  if (skipped.length) console.log(`Not city levels (skipped): ${skipped.join(', ')}; city levels: ${NEW_CITY.join(', ')}`);
  assert.ok(levels.length, 'no city levels to check');
  const seen = [];
  for (const depth of levels) {
    await openLevel(browser, origin, depth);
    const shot = await shoot(browser, depth);
    assert.ok(shot.light > 8, `level ${depth} is not black (${shot.light.toFixed(1)})`);
    assert.ok(String(shot.scene).startsWith('city-'), `level ${depth} is a city level (${shot.scene})`);
    seen.push(`${depth}:${shot.light.toFixed(0)}`);
    if (depth === 56) await checkBasketball(browser);
    if (depth === 3) await checkMetro(browser, shoot);
    if (depth !== 91) continue;
    // Ved kanten av perrongen i vest: E tar en inn, kabinen går (i bolker – et langt kall tar for lang tid i SwiftShader), og E slipper
    // en ut på perrongen i øst.
    const here = 'const v = liminal.viewer, ex = v.explorer, zone = ex.noclip.zones.zone, w = v.walk.walker, l = zone.level, spec = l.cable;'
      + 'const cab = () => zone.world.objects.items.find((it) => it?.userData.object?.cable);';
    const ride = await evaluate(`(() => { ${here}
      window.__cab = cab().position.x;
      [w.x, w.z, w.vx, w.vz] = [spec.lane[0] - 1, spec.z, 0, 0];
      ex.update(0.05);
      const prompt = v.walk.interact.prompt();
      const used = v.walk.interact.use();
      return { prompt, used, seated: w.seated, start: w.x, floor: [] }; })()`);
    for (let k = 0; k < 13; k++) {
      ride.floor.push(await evaluate(`(() => { ${here}
        for (let i = 0; i < 20; i++) ex.update(0.1);
        return +w.ground(l).y.toFixed(2); })()`));
      if (k === 6) { // midt over kløften, fra kabinen: ut gjennom vinduet på langsiden
        await evaluate('(() => { const w = liminal.viewer.walk.walker; [w.yaw, w.pitch] = [Math.PI, -0.25]; })()');
        await shoot(browser, '91-ride');
      }
    }
    Object.assign(ride, await evaluate(`(() => { ${here}
      const out = { end: w.x, cab: cab().position.x - window.__cab, phase: ex.noclip.rides.cable.st?.phase, exit: v.walk.interact.prompt() };
      out.out = v.walk.interact.use();
      out.off = w.x;
      out.free = !w.seated;
      out.ground = +w.ground(l).y.toFixed(2);
      return out; })()`));
    const [d0, d1] = await evaluate('liminal.viewer.explorer.noclip.zones.zone.level.cable.dock');
    assert.match(String(ride.prompt), /step into the cable car/, 'E at the edge of the platform: step in');
    assert.ok(ride.used && ride.seated, 'E takes one into the cabin');
    assert.ok(Math.abs(ride.end - d1) < 0.5, `the cable car carries one across (${ride.start.toFixed(1)} → ${ride.end.toFixed(1)}, dock ${d1})`);
    assert.ok(Math.abs(ride.cab - (d1 - d0)) < 0.5, `the cabin itself goes along (${ride.cab.toFixed(1)} m)`);
    assert.ok(ride.floor.every((y) => y > 1.5), `the floor in the cabin holds one up the whole way (${ride.floor})`);
    assert.equal(ride.phase, 'dock');
    assert.match(String(ride.exit), /step out/, 'at the other station: E to step out');
    assert.ok(ride.out && ride.free && ride.off > d1 + 1 && ride.ground > 1.5, `E lets one out onto the east platform (${JSON.stringify(ride)})`);
    await shoot(browser, '91-east');
  }
  assert.deepEqual(browser.errors, [], 'no errors on the new city levels');
  await evaluate('liminal.viewer.exitWalk(false)');
  const also = [[56, 'the basketball on 56 is picked up and thrown'], [91, 'the cable car on 91 carries one across'], [3, 'the metro on 3 takes one through the dark into the city']]
    .filter(([d]) => levels.includes(d)).map(([, text]) => `; ${text}`).join('');
  console.log(`PASS noclip city levels: ${seen.join(' ')} build and draw${also}`);
}
