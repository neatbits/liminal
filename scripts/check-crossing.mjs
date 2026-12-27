// Går østover gjennom skjøten inn i et Noclip-nivå og sjekker at nivået fortsatt står der: skriver ut hva som er synlig, og tar bilder.
// node scripts/check-crossing.mjs <nivå> [mappe til bilder]     (--hardware: ekte GPU)
import fs from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';
import { presetPatch } from '../src/core/graphics.js';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const level = Number(args[0] ?? 19);
const dir = args[1];
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
const browser = await launchBrowser({ hardware: process.argv.includes('--hardware') });
const { call, evaluate, on } = browser;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
on('Runtime.consoleAPICalled', (e) => { if (e.type === 'error' || e.type === 'warning') console.log(e.type, e.args.map((a) => a.value ?? a.description).join(' ').slice(0, 500)); });
const STATE = `(() => { const v = liminal.viewer, zs = v.explorer.noclip.zones, w = v.walk.walker;
  return JSON.stringify({ c: zs.c + 1, glitch: window.__glitch ?? 0, y: +(w.floorY ?? 0).toFixed(2), x: +w.x.toFixed(1), z: +w.z.toFixed(1), calls: v.renderer.info.render.calls, zones: zs.list.map((z, i) => z?.world && { n: i + 1, x: z.world.group.position.x, inScene: !!z.world.group.parent, visible: z.world.group.visible, kids: z.world.group.children.length, shown: z.world.group.children.filter((c) => c.visible).length, reveal: z.reveal ?? null }).filter(Boolean) }); })()`;
// Hva i nivået man står i som faktisk står feil: matrisen mot posisjonen, klippeplanene og skjulte deler.
const DEEP = `(() => { const zs = liminal.viewer.explorer.noclip.zones, z = zs.zone, g = z.world.group, scene = liminal.viewer.scene;
  const kids = g.children.map((o) => [o.name || o.type, o.visible, o.layers.mask, +(o.matrixWorld.elements[12] - o.position.x - g.position.x).toFixed(1), o.geometry?.attributes.position?.count ?? 0, [o.material].flat()[0]?.visible, [o.material].flat()[0]?.type]);
  return JSON.stringify({ pos: g.position.toArray(), worldX: g.matrixWorld.elements[12], auto: g.matrixAutoUpdate, w: z.level.w, planes: z.planes.map((p) => [p.normal.x, +p.constant.toFixed(2)]), offset: z.offset, y: z.y, entry: z.entry, exit: z.exit, last: z.last, cam: liminal.viewer.camera.position.toArray().map((n) => +n.toFixed(1)), kids }); })()`;
// Delene i alle områdene med en annen matrise enn den plassen deres gir (regnet ut på nytt, uten snarveiene).
const OFF = `(() => { const zs = liminal.viewer.explorer.noclip.zones, off = [];
  const V = liminal.viewer.camera.matrixWorld.constructor, m = new V();
  const walk = (o, parent, n) => { if (o.matrixWorldAutoUpdate === false) return; const local = o.matrixAutoUpdate ? new V().compose(o.position, o.quaternion, o.scale) : o.matrix; const mine = new V().multiplyMatrices(parent, local);
    const d = Math.hypot(...[12, 13, 14].map((k) => mine.elements[k] - o.matrixWorld.elements[k])); if (d > 0.5) off.push([n, o.name || o.type, +d.toFixed(1)]); for (const c of o.children) walk(c, mine, n); };
  zs.list.forEach((z, i) => z?.world?.group.parent && walk(z.world.group, new V(), i + 1)); return JSON.stringify(off); })()`;
const shot = async (name) => {
  console.log(name.padEnd(8), await evaluate(STATE));
  if (dir) { const { data } = await call('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(`${dir}/${name}.jpg`, Buffer.from(data, 'base64')); }
};
try {
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const settings = { sound: false, music: false, photosensitivity: true, ...presetPatch(process.env.PRESET ?? 'ultra'), fpsCap: 60 };
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify(${JSON.stringify(settings)}));` });
  await call('Page.navigate', { url: `http://127.0.0.1:${server.httpServer.address().port}/app/#noclip=${level - 1}` });
  await waitFor(() => evaluate(`/Test – level ${level - 1}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), 'test page', 60000);
  await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
  await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${level - 1} && !liminal.viewer.explorer.busy`).catch(() => false), 'level', 60000);
  await evaluate('liminal.viewer.walk.session.resume()');
  await sleep(6000);
  await evaluate(`(() => { const v = liminal.viewer, w = v.walk.walker, u = w.update, z = v.explorer.noclip.zones.zone;
    w.update = function (dt, ...a) { const x = this.x, zz = this.z, r = u.call(this, dt, ...a); if (window.__drive) { this.x = x + window.__drive * dt; this.z = zz; } return r; };
    const g = v.hud.glitch; v.hud.glitch = function () { window.__glitch = (window.__glitch ?? 0) + 1; return g.call(this); }; w.x = z.level.w - 6; w.z = z.exit + 1.5; w.yaw = -Math.PI / 2; w.pitch = 0; window.__drive = 2.5; })()`);
  for (let i = 0; i < 9; i++) { await shot(`walk${i}`); await sleep(1100); }
  await evaluate('window.__drive = 0');
  await sleep(3000);
  await shot('settled');
  const off = JSON.parse(await evaluate(OFF));
  if (process.env.DEEP) console.log(await evaluate(DEEP));
  console.log(off.length || browser.errors.length ? `FAIL level ${level}: ${off.length} parts left behind: ${JSON.stringify(off.slice(0, 5))}` : `PASS level ${level}: everything moved with the level`);
  process.exitCode = off.length || browser.errors.length ? 1 : 0;
  console.log('page errors:', browser.errors);
} finally {
  await browser.close();
  await server.close();
}
process.exit();
