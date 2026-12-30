// Utsikten fra butikken i Noclip (gen/noclip.js): parkeringsplassen, veien og husene gjennom butikkvinduene, sett fra
// innsiden av den ekte butikken. Bilder: node_modules/.cache/store-view-*.png. --hardware: maskinens grafikkdriver.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { launchBrowser, waitFor } from './browser-driver.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
let browser;
try {
  browser = await launchBrowser({ hardware: process.argv.includes('--hardware') });
  const { call, evaluate, on } = browser, errors = [];
  on('Runtime.consoleAPICalled', (e) => { if (e.type === 'error') errors.push(e.args.map((a) => a.value ?? a.description).join(' ')); });
  await call('Emulation.setDeviceMetricsOverride', { width: 1200, height: 750, deviceScaleFactor: 1, mobile: false });
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem('liminal.settings.v1', JSON.stringify({sound:false,music:false,mood:'normal',grain:false,effects:'full',waterReflections:false}));` });
  await call('Page.navigate', { url: `http://127.0.0.1:${server.httpServer.address().port}/app/#example=office` });
  await waitFor(() => evaluate('Boolean(window.liminal?.viewer.world)').catch(() => false), 'viewer');
  await evaluate(`liminal.viewer.renderer.setAnimationLoop(null); liminal.layout.set('3d')`);
  // Fra utsiden av Home & Home, fra hjørnet, fra baksiden av lageret og innenfra ut gjennom utstillingsvinduene.
  const shots = {
    outside: [[30.5, 1.7, 7.5], [30.5, 2.3, 21]],
    corner: [[7.0, 1.7, 13.0], [26.0, 2.2, 26.0]],
    back: [[24.0, 1.7, 52.0], [31.0, 2.0, 44.0]],
    inside: [[38.0, 1.7, 26.0], [32.0, 1.6, 15.0]],
  };
  await evaluate(`(async () => {
    const [{ storeLevel }] = await Promise.all([import('/src/gen/noclip.js')]);
    liminal.setLevel(storeLevel());
    const v = liminal.viewer; await v.world.objects.ready;
    v.mode = 'walk'; v.overview.enabled = false; v._applyLook();
  })()`);
  const parts = await evaluate(`({
    ext: Boolean(liminal.viewer.world.group.getObjectByName('storeExterior')),
    hood: Boolean(liminal.viewer.world.group.getObjectByName('groundFar')),
    cars: liminal.viewer.walk.level.objects.filter((o) => o.id === 'sedan' || o.id === 'smallcar').length,
  })`);
  assert.deepEqual(parts, { ext: true, hood: true, cars: 7 }, 'walkable Home & Home exterior, neighborhood and 7 parked cars');
  for (const [name, [eye, target]] of Object.entries(shots)) {
    await evaluate(`(() => { const v = liminal.viewer;
      v.camera.position.set(${eye}); v.camera.lookAt(${target}); v.world.update(0, [1,1,1,1], v.camera); v.postfx.render(0); })()`);
    assert.equal(await evaluate('liminal.viewer.renderer.getContext().isContextLost()'), false, 'live graphics context');
    const { data } = await call('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`node_modules/.cache/store-view-${name}.png`, Buffer.from(data, 'base64'));
    console.log(`PASS store view ${name}`);
  }
  assert.equal(await evaluate('liminal.viewer.renderer.info.programs.every(p => p.diagnostics?.runnable !== false)'), true, 'shaders link');
  assert.deepEqual(errors.filter((e) => /shader|webgl|glsl/i.test(e)), [], 'no shader errors');
} finally {
  await browser?.close();
  await server.close();
}
