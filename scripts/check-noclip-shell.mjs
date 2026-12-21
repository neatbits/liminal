// Nivåene i Noclip sett utenfra i byen (world/city-shell.js, kledningen i world/city-around.js): for hvert nivå med byen rundt tas
// bilder fra fire hjørner høyt over, med naboene på begge sider. Der skal ikke synes rom, ganger eller naboer gjennom veggene, og
// ingen sprekker ved skjøtene. Bildene ses på for hånd: node_modules/.cache/noclip-shell-<nivå>-<hjørne>.png.
// node scripts/check-noclip-shell.mjs [--hardware] [nivå …] (uten nivåer: alle med byen rundt)
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';

const args = process.argv.slice(2);
const ALL = [3, 7, 8, 11, 12, 14, 18, 19, 20, 27, 29, 36, 41, 46, 49, 59, 61, 63, 82, 86];
const picked = args.filter((a) => /^\d+$/.test(a)).map(Number);
const levels = picked.length ? picked : ALL;
const CORNERS = { sw: [-1, -1], se: [1, -1], nw: [-1, 1], ne: [1, 1] };
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
try {
  for (const depth of levels) await sweep(depth);
  console.log(`PASS noclip shell: ${levels.length} levels seen from outside`);
} finally {
  await server.close();
}

/** Ett nivå, i en egen nettleser (en ny side i den samme mistet forbindelsen). */
async function sweep(depth) {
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
    const built = `(() => { const zs = liminal.viewer.explorer.noclip.zones; zs._settle?.(); return Boolean(zs.list[zs.c + 1]?.world || zs.zone.last); })()`;
    await waitFor(() => evaluate(built).catch(() => false), 'the next level built', 180000);
    for (const [name, [sx, sz]] of Object.entries(CORNERS)) {
      const png = await evaluate(`(() => { const v = liminal.viewer, zs = v.explorer.noclip.zones, z = zs.zone, l = z.level;
        const [x, y, c] = [z.offset[0] + l.w / 2, (z.y ?? 0) + 2, z.offset[1] + l.h / 2];
        const r = Math.max(l.w, l.h) * 0.75 + 20;
        v.camera.position.set(x + ${sx} * r, y + r * 0.6, c + ${sz} * r); v.camera.lookAt(x, y, c);
        for (let i = 0; i < 20; i++) { zs.update(0.016, () => {}); v.walk.world.update(i * 0.016, [1, 1, 1, 1]); v.postfx.render(0.016); }
        return v.renderer.domElement.toDataURL('image/png'); })()`);
      writeFileSync(`node_modules/.cache/noclip-shell-${depth}-${name}.png`, Buffer.from(png.split(',')[1], 'base64'));
    }
    console.log(`level ${depth}: 4 views`);
    assert.deepEqual(browser.errors, [], `level ${depth}`);
  } finally {
    await browser.close();
  }
}
