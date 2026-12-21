// Byen rundt områdene i Noclip (view3d/zone-city.js): på en testtur (app/#noclip=n) står områdene med vinduer i den samme byen,
// plassert slik de står ved siden av hverandre, og byen synes fra et vindu før og etter skjøten. Naboene er kledd inn som bygg (ikke
// sett inn i gjennom veggene), og byen vet om alle naboene som er laget. Bilder: node_modules/.cache/noclip-city-*.png.
// node scripts/check-noclip-city.mjs [--hardware] [nivå]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';

const args = process.argv.slice(2);
const PITCH = Number(process.env.PITCH ?? 0.05); // ned mot terrassen: PITCH=-0.5
const TURN = Number(process.env.TURN ?? 0); // dreid bort fra vinduet (radianer), mot naboene
const WIN = Number(process.env.WIN ?? 0.5); // hvilket vindu (andel av lista)
const depth = Number(args.find((a) => /^\d+$/.test(a)) ?? 46);
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await launchBrowser({ hardware: args.includes('--hardware') });
try {
  const { call, evaluate } = browser;
  await call('Emulation.setDeviceMetricsOverride', { width: 1400, height: 850, deviceScaleFactor: 1, mobile: false });
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify({sound:false,music:false,mood:'normal',grain:false,effects:'full',waterReflections:false,photosensitivity:true}));` });
  await call('Page.navigate', { url: `${origin}/app/#noclip=${depth}` });
  await waitFor(() => evaluate(`/Test – level ${depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), `test page ${depth}`);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy`).catch(() => false), `level ${depth}`, 120000);
  await evaluate('liminal.viewer.walk.session.resume()');
  const built = (i) => `(() => { const zs = liminal.viewer.explorer.noclip.zones; zs._settle?.(); return Boolean(zs.list[zs.c + ${i}]?.world); })()`;
  await waitFor(() => evaluate(built(1)).catch(() => false), 'the next level built', 180000);

  // Byen i hvert område: plassen i byen følger plassen områdene står på.
  const zones = await evaluate(`(() => { const zs = liminal.viewer.explorer.noclip.zones, here = zs.list[zs.c];
    return zs.list.map((z, i) => z?.world && { i, city: Boolean(z.world.city), at: z.city?.at, off: z.offset, here: z === here }).filter(Boolean); })()`);
  const here = zones.find((z) => z.here);
  for (const z of zones) {
    assert.deepEqual(z.at.map((v, k) => v - here.at[k]), z.off.map((v, k) => v - here.off[k]), `level ${z.i + 1}: in the city where it stands`);
  }
  console.log('zones', JSON.stringify(zones.map(({ i, city, at }) => ({ level: i + 1, city, at }))));

  // Fra et vindu i ytterveggen i området man står i.
  const look = (name) => evaluate(`(async () => {
    const [{ windows }, { exterior }] = await Promise.all([import('/src/core/windows.js'), import('/src/gen/windows.js')]);
    const v = liminal.viewer, zs = v.explorer.noclip.zones, l = zs.zone.level, w = v.walk.walker;
    const { skyCell } = await import('/src/core/sky-cells.js');
    const out = (o) => exterior(l, o.x, o.z) || skyCell(l, (o.z - o.n[1]) * l.w + o.x - o.n[0]); // også vinduene mot en terrasse
    const ws = windows(l).filter(out);
    if (!ws.length) return { none: true, city: Boolean(v.walk.world?.city) };
    const win = ws[Math.min(ws.length - 1, Math.floor(ws.length * ${WIN}))];
    let back = 1;
    while (back < 5 && l.tiles[(win.z + win.n[1] * (back + 1)) * l.w + win.x + win.n[0] * (back + 1)] === 1) back++;
    [w.x, w.z] = [win.x + 0.5 + win.n[0] * (back - 0.7), win.z + 0.5 + win.n[1] * (back - 0.7)];
    w.floorY = win.floor; w.yaw = Math.atan2(win.n[0], win.n[1]) + ${TURN}; w.pitch = ${PITCH}; w.applyToCamera(v.camera);
    const gl = v.renderer.getContext(), px = new Uint8Array(4);
    for (let i = 0; i < 30; i++) { liminal.viewer.explorer.update(0.016); v.walk.world.update(i * 0.016, [1, 1, 1, 1]); v.postfx.render(0.016); }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t = performance.now();
    for (let i = 0; i < 60; i++) { v.walk.world.update(i * 0.016, [1, 1, 1, 1]); v.postfx.render(0.016); }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return { level: zs.c + 1, frame: +((performance.now() - t) / 60).toFixed(2), city: Boolean(zs.zone.world.city), png: v.renderer.domElement.toDataURL('image/png') };
  })()`).then((r) => {
    if (r.png) writeFileSync(`node_modules/.cache/noclip-city-${name}.png`, Buffer.from(r.png.split(',')[1], 'base64'));
    delete r.png;
    return r;
  });
  // Naboene: byen rundt området man står i, kjenner dem (view3d/zone-city.js), og den forrige sett utenfra (kledningen).
  const near = await evaluate(`(() => { const zs = liminal.viewer.explorer.noclip.zones, z = zs.zone;
    const made = [zs.c - 1, zs.c + 1].filter((j) => zs.list[j]?.level).length;
    return { city: Boolean(z.world.city), near: z.cityNear, made, clad: z.world.city ? true : null }; })()`);
  if (near.city) assert.equal(near.near, near.made, 'the city knows the neighbours');
  const outside = await evaluate(`(() => { const v = liminal.viewer, zs = v.explorer.noclip.zones, prev = ${process.env.SELF ? 1 : 0} ? zs.zone : ${process.env.NEXT ? 1 : 0} ? zs.list[zs.c + 1] : zs.list[zs.c - 1] ?? zs.list[zs.c + 1];
    if (!prev?.world) return null;
    const [x, z] = [prev.offset[0] + prev.level.w / 2, prev.offset[1] + prev.level.h / 2];
    v.camera.position.set(x - 10, (prev.y ?? 0) + 30, z - prev.level.h / 2 - 45); v.camera.lookAt(x, prev.y ?? 0, z);
    for (let i = 0; i < 20; i++) { zs.update(0.016, () => {}); v.walk.world.update(i * 0.016, [1, 1, 1, 1]); v.postfx.render(0.016); }
    return v.renderer.domElement.toDataURL('image/png'); })()`);
  if (outside) writeFileSync('node_modules/.cache/noclip-city-neighbour.png', Buffer.from(outside.split(',')[1], 'base64'));
  console.log('near', JSON.stringify(near));
  const before = await look('before');
  console.log('before', JSON.stringify(before));

  // Over skjøten og inn i neste område.
  const crossed = await evaluate(`(async () => { const { seamEast } = await import('/src/gen/zones.js');
    const v = liminal.viewer, ex = v.explorer, zs = ex.noclip.zones, l = zs.zone.level, w = v.walk.walker, c = zs.c;
    [w.x, w.z] = [seamEast(l) + 0.5, zs.zone.exit + 1.5]; w.floorY = 0; w.yaw = -Math.PI / 2;
    for (let i = 0; i < 20 && zs.c === c; i++) ex.update(0.05);
    return zs.c === c + 1; })()`);
  assert.equal(crossed, true, 'into the next level');
  const after = await look('after');
  console.log('after', JSON.stringify(after));
  assert.deepEqual(browser.errors, []);
  console.log(`PASS noclip city: the levels around ${depth} stand in one city`);
} finally {
  await browser.close();
  await server.close();
}
