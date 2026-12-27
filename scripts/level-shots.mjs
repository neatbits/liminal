// Bilder av bestemte steder i Noclip-nivåer, stilt opp for hånd (i motsetning til check-all-levels.mjs, som velger selv).
// node scripts/level-shots.mjs <mappe> "<nivå>:<x>,<z>,<grader>,<hell>;<x>,<z>,…" … [--hardware]     grader: 0 nord, 90 øst, 180 sør, 270 vest
import fs from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';
import { presetPatch } from '../src/core/graphics.js';

const [dir, ...specs] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!specs.length) throw new Error('Usage: level-shots.mjs <folder> "<level>:x,z,degrees,pitch;…" … [--hardware]');
fs.mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false, hmr: false, watch: null } });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const { call, evaluate, on, errors, close } = await launchBrowser({ hardware: process.argv.includes('--hardware') });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
on('Runtime.consoleAPICalled', (e) => { if (e.type === 'error' || e.type === 'warning') console.log(e.type, e.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300)); });
try {
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const settings = { sound: false, music: false, photosensitivity: true, ...presetPatch(process.env.PRESET ?? 'high'), fpsCap: 60 };
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify(${JSON.stringify(settings)}));` });
  for (const spec of specs) {
    const [depth, places] = [Number(spec.split(':')[0]), spec.split(':')[1].split(';').map((p) => p.split(',').map(Number))];
    await call('Page.navigate', { url: 'about:blank' });
    await call('Page.navigate', { url: `${origin}/app/#noclip=${depth}` });
    await waitFor(() => evaluate(`/Test – level ${depth}/.test(document.querySelector('.modal[aria-label="Noclip"]')?.textContent ?? '')`).catch(() => false), 'test page', 90000);
    await evaluate(`(() => { liminal.layout.set('3d'); document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click(); })()`);
    await waitFor(() => evaluate(`liminal.viewer.explorer.depth === ${depth} && !liminal.viewer.explorer.busy`).catch(() => false), 'level', 90000);
    await evaluate('liminal.viewer.walk.session.resume()');
    await evaluate(`(async () => { window.groundAt = (await import('/src/core/heights.js')).groundAt; window.ready = false; liminal.viewer.explorer.noclip.zones.zone.world.objects.ready.then(() => (window.ready = true)); })()`);
    await waitFor(() => evaluate('window.ready'), 'objects', 30000);
    await sleep(6500); // tittelen er borte og lyskartet ferdig
    for (const [k, [x, z, deg, pitch = 0]] of places.entries()) {
      await evaluate(`(() => { const v = liminal.viewer, w = v.walk.walker, l = v.explorer.noclip.zones.zone.level; w.x = ${x}; w.z = ${z}; w.vy = 0; w.yaw = ${(-deg * Math.PI) / 180}; w.pitch = ${pitch}; w.floorY = groundAt(l, ${x}, ${z}, 99); })()`);
      await sleep(700);
      const { data } = await call('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
      fs.writeFileSync(`${dir}/${String(depth).padStart(3, '0')}-${k + 1}.jpg`, Buffer.from(data, 'base64'));
      const info = await evaluate('JSON.stringify(liminal.viewer.renderer.info.render)');
      console.log(depth, k + 1, info);
    }
  }
} finally {
  if (errors.length) console.log('ERRORS', errors.join(' | '));
  await close();
  await server.close();
}
process.exit(0);
