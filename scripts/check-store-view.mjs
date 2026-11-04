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
  // Fra kassen mot vinduene, langs vinduene og helt inntil glasset.
  const shots = { checkout: [[24, 1.65, 6], [20, 1.4, 0]], along: [[4, 1.65, 3.5], [14, 1.3, 0]], glass: [[16, 1.65, 1.6], [16.5, 1.1, 0]],
    classic: [[23.5, 1.7, 8.5], [20, 0.5, 4]] }; // det klassiske settet ved vinduene
  await evaluate(`(async () => {
    const [{ storeLevel }] = await Promise.all([import('/src/gen/noclip.js')]);
    liminal.setLevel(storeLevel());
    const v = liminal.viewer; await v.world.objects.ready; await v.world.parked.ready;
    v.mode = 'walk'; v.overview.enabled = false; v._applyLook();
  })()`);
  assert.equal(await evaluate(`liminal.viewer.world.group.getObjectByName('windowGlass')?.material.userData.windowView ?? null`), 'store');
  // Bilmodellene står utenfor (world/parked-cars.js): begge modellene og en skygge under hver bil.
  const parked = await evaluate(`(() => { const g = liminal.viewer.world.group.getObjectByName('parkedCars');
    return { meshes: g.children.filter((m) => m.name.startsWith('parkedCar_')).map((m) => m.name), shadows: g.getObjectByName('parkedCarShadows')?.count ?? 0 }; })()`);
  assert.ok(parked.meshes.some((n) => n.endsWith('sedan')) && parked.meshes.some((n) => n.endsWith('smallcar')), `car models: ${parked.meshes}`);
  assert.ok(parked.shadows > 30, `shadows under the cars: ${parked.shadows}`);
  for (const [name, [eye, target]] of Object.entries(shots)) {
    await evaluate(`(() => { const v = liminal.viewer;
      v.camera.position.set(${eye}); v.camera.lookAt(${target}); v.world.update(0, [1,1,1,1]); v.postfx.render(0); })()`);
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
