// Tester det ferdige bygget i en isolert, hodeløs Chrome/Edge-profil.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { preview } from 'vite';
import { createLevel, TILE } from '../src/core/level.js';
import { levelToJSON } from '../src/core/serialize.js';
import { launchBrowser, waitFor } from './browser-driver.mjs';
import { checkFeedback } from './check-feedback-browser.mjs';
import { checkWater } from './check-water-browser.mjs';
import { checkGraphics } from './check-graphics-browser.mjs';
import { checkUnavailable } from './check-unavailable-browser.mjs';
import { checkEscalatorEditor } from './check-escalator-editor.mjs';
import { checkStoreys } from './check-storeys.mjs';
import { checkStairwells } from './check-stairwells.mjs';
import { checkSlideDrops } from './check-slide-drops.mjs';
import { checkHidden3D } from './check-hidden-3d.mjs';
import { checkSpawnStorey } from './check-spawn-storey.mjs';
import { checkLadders } from './check-ladders.mjs';
import { checkElevator } from './check-elevator.mjs';
import { checkMixedFloors } from './check-mixed-floors.mjs';
import { checkLightsOut } from './check-lights-out.mjs';
import { checkImportedModels } from './check-imported-models.mjs';
import { checkMall } from './check-mall-browser.mjs';
import { checkArcades } from './check-arcades.mjs';
import { checkSoftBlocks } from './check-soft-browser.mjs';
import { checkInteriorPolish } from './check-interior-polish.mjs';
import { checkFigure } from './check-figure.mjs';
import { checkCrawl } from './check-crawl.mjs';
import { checkFlashlight } from './check-flashlight.mjs';
import { checkLightmaps } from './check-lightmaps.mjs';
import { checkLayouts } from './check-layouts.mjs';
import { checkModes } from './check-modes.mjs';
import { checkNoclip } from './check-noclip.mjs';
import { checkNoclipEnding } from './check-noclip-ending.mjs';
import { checkNoclipThings } from './check-noclip-things.mjs';
import { checkShift } from './check-shift.mjs';
import { checkPoolDay } from './check-poolday.mjs';
import { checkNoclipVariety } from './check-noclip-variety.mjs';
import { checkNoclipKinetic } from './check-noclip-kinetic.mjs';
import { checkNoclipCableCar } from './check-noclip-cablecar.mjs';
import { checkNoclipNightmare } from './check-noclip-nightmare.mjs';
import { checkDescentStairs } from './check-descent-stairs.mjs';
import { checkNoclipScenes } from './check-noclip-scenes.mjs';
import { checkTapeHunt } from './check-tape-hunt.mjs';
import { checkHalls } from './check-halls.mjs';
import { checkMeadow } from './check-meadow.mjs';
import { checkRareLevels } from './check-rare-levels.mjs';
import { checkNightmare } from './check-nightmare.mjs';
import { checkGameMode } from './check-game-mode.mjs';
import { checkStartMenu } from './check-start-menu.mjs';
import { checkTutorial } from './check-tutorial.mjs';
import { checkEmptyStart } from './check-empty-start.mjs';
import { checkMobilePlayer } from './check-mobile-player.mjs';
import { checkMallSelection } from './check-mall-selection.mjs';
import { checkPoolPillars } from './check-pool-pillars.mjs';
import { checkPCDisplays } from './check-pc-displays.mjs';
import { checkHalfWalls } from './check-half-walls.mjs';
import { checkManualFinishes } from './check-manual-finishes.mjs';

// --only graphics,mall: bare delsjekkene med de navnene (en del av navnet holder, f.eks. noclip), etter grunnsjekkene
// (oppstart, import, lagring, deling, pause). Underveis i et arbeid; hele sjekken én gang til slutt.
// --levels 3,91: bare de Noclip-nivåene i sjekken av bynivåene (check-noclip-cablecar.mjs); uten --only er det den eneste delsjekken.
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const levels = arg('--levels')?.split(',').map(Number).filter((n) => n > 0);
const onlyArg = arg('--only') ?? (levels?.length ? 'noclipcablecar' : null);
const only = onlyArg?.toLowerCase().split(',').filter(Boolean);
const wanted = (name) => !only || only.some((o) => name.toLowerCase().includes(o));
if (only) console.log(`Only: ${only.join(', ')}`);
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit' });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
let browser;
try {
  console.log('Starting headless browser…');
  browser = await launchBrowser({ hardware: process.argv.includes('--hardware') });
  const { call, evaluate } = browser;
  const consoleErrors = [];
  browser.on('Runtime.consoleAPICalled', (e) => {
    if (e.type === 'error') consoleErrors.push(e.args.map(a => a.value ?? a.description).join(' '));
  });
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  const ready = () => waitFor(() => evaluate('Boolean(window.liminal?.level && window.liminal?.viewer.world)').catch(() => false), 'app ready');
  const key = async (keyName, code, modifiers = 0) => {
    for (const type of ['keyDown', 'keyUp']) await call('Input.dispatchKeyEvent', { type, key: keyName, code, modifiers });
  };
  const openMenuItem = (name) => evaluate(`(() => {
    const button = [...document.querySelectorAll('.menu-list button')].find(b => b.textContent.includes(${JSON.stringify(name)}));
    if (!button) throw new Error('Menu item missing');
    button.click();
  })()`);
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:' && !localStorage.getItem('liminal.settings.v1')) localStorage.setItem('liminal.settings.v1', JSON.stringify({sound:false,music:false,mood:'normal',effects:'reduced',renderScale:0.5,waterReflections:false,fpsCap:30}));` });
  console.log('Opening app…');
  await call('Page.navigate', { url: `${origin}/app/` });
  await ready();
  assert.equal(await evaluate(`document.querySelector('.modal-head h2')?.textContent`), 'New room');
  await evaluate(`(() => {
    const selects = document.querySelectorAll('.modal-body select');
    selects[1].value = '16'; selects[2].value = '16';
    document.querySelector('.modal .btn-accent').click();
  })()`);
  await waitFor(() => evaluate(`!document.querySelector('.modal') && liminal.level.name === 'New room' && liminal.level.w === 16`), 'new room on startup');
  console.log('PASS startup New room dialog and creation');
  console.log('Importing high-zone fixture…');

  const level = createLevel({ name: 'Browser regression', w: 8, h: 8, height: 20 });
  for (let z = 1; z < 7; z++) for (let x = 1; x < 7; x++) level.tiles[z * 8 + x] = TILE.FLOOR;
  level.ceilings[9] = 200;
  level.floors[10] = 100;
  level.decks[11] = 100;
  const fixture = join(browser.profile, 'high-room.liminal.json');
  writeFileSync(fixture, JSON.stringify(levelToJSON(level)));
  await call('Page.setInterceptFileChooserDialog', { enabled: true });
  await openMenuItem('Import file');
  const { root } = await call('DOM.getDocument');
  const { nodeId } = await call('DOM.querySelector', { nodeId: root.nodeId, selector: '#file-input' });
  await call('DOM.setFileInputFiles', { nodeId, files: [fixture] });
  await waitFor(() => evaluate(`window.liminal.level.name === 'Browser regression'`), 'import');
  assert.deepEqual(await evaluate('[liminal.level.ceilings[9],liminal.level.floors[10],liminal.level.decks[11]]'), [200, 100, 100]);
  await key('s', 'KeyS', 2);
  // Første lagring spør om navnet (forslaget er rommets eget, Enter lagrer).
  await waitFor(() => evaluate(`document.querySelector('.modal-head h2')?.textContent === 'Save room'`), 'name dialog');
  assert.equal(await evaluate(`document.activeElement.value`), 'Browser regression');
  await evaluate(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))`);
  assert.equal(await evaluate('Boolean(liminal.level.id) && !liminal.dirty && !document.querySelector(".modal-backdrop")'), true);
  // Siste endring rekker ikke 600 ms-timeren; pagehide skal likevel bevare den.
  await evaluate(`liminal.rename('Last edit before reload')`);
  await call('Page.reload');
  await ready();
  assert.equal(await evaluate('liminal.level.name'), 'Last edit before reload');
  assert.equal(await evaluate(`document.querySelector('.modal-head h2')?.textContent`), 'New room');
  // Med et utkast er «Continue “navn”» hovedvalget (Enter).
  assert.equal(await evaluate(`document.querySelector('.modal-foot .btn-accent').textContent`), 'Continue “Last edit before reload”');
  assert.equal(await evaluate(`document.activeElement.textContent`), 'Continue “Last edit before reload”');
  await evaluate(`document.querySelector('.modal-foot .btn-accent').click()`);
  assert.equal(await evaluate('liminal.level.name'), 'Last edit before reload');
  assert.deepEqual(await evaluate('[liminal.level.ceilings[9],liminal.level.floors[10],liminal.level.decks[11]]'), [200, 100, 100]);
  console.log('PASS import, save and immediate reload with high zones');

  await openMenuItem('Share link');
  await waitFor(() => evaluate(`Boolean(document.querySelector('.share-link'))`), 'share dialog');
  const shared = await evaluate(`document.querySelector('.share-link').value`);
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: shared });
  await ready();
  assert.equal(await evaluate(`Boolean(document.querySelector('.modal'))`), false, 'shared links skip startup dialog');
  assert.deepEqual(await evaluate('[liminal.level.ceilings[9],liminal.level.floors[10],liminal.level.decks[11]]'), [200, 100, 100]);
  console.log('PASS shared room round-trip');

  await evaluate(`document.querySelector('#btn-fit').focus()`);
  await openMenuItem('Settings');
  assert.equal(await evaluate(`document.querySelector('.modal').contains(document.activeElement)`), true);
  await evaluate(`document.querySelector('.modal .btn-accent').focus()`);
  await key('Tab', 'Tab');
  assert.equal(await evaluate(`document.activeElement.classList.contains('modal-close')`), true);
  await key('Tab', 'Tab', 8);
  assert.equal(await evaluate(`document.activeElement.classList.contains('btn-accent')`), true);
  await evaluate(`document.querySelector('#btn-fit').focus()`);
  assert.equal(await evaluate(`document.querySelector('.modal').contains(document.activeElement)`), true);
  await key('Escape', 'Escape');
  assert.equal(await evaluate(`!document.querySelector('.modal') && document.activeElement.id === 'btn-fit'`), true);
  console.log('PASS modal focus trap and focus restoration');

  await evaluate(`liminal.viewer.walkFullscreen()`);
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.hud-walkbar')).display`), 'none', 'desktop walking hides toolbar');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('#view-settings')).display`), 'none', 'editor controls stay hidden while walking');
  await evaluate(`window.dispatchEvent(new Event('blur'))`);
  assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('.hud-walkbar')).display`), 'none', 'pause shows usable controls');
  const position = await evaluate(`({x:liminal.viewer.walk.walker.x,z:liminal.viewer.walk.walker.z,time:liminal.viewer.time})`);
  await key('w', 'KeyW');
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(await evaluate('liminal.viewer.walk.paused && !liminal.viewer.walk.input.enabled'), true);
  assert.deepEqual(await evaluate(`({x:liminal.viewer.walk.walker.x,z:liminal.viewer.walk.walker.z,time:liminal.viewer.time})`), position);
  // Esc på pause lukker menyen (om nettleseren gir musa tilbake), men går aldri ut av spillet – heller ikke to ganger.
  for (let k = 0; k < 2; k++) { await new Promise((r) => setTimeout(r, 350)); await key('Escape', 'Escape'); }
  assert.equal(await evaluate('liminal.viewer.mode'), 'walk', 'Esc on the pause menu never leaves the game');
  await evaluate(`window.dispatchEvent(new Event('blur'))`);
  // Stemningsvelgeren på pause: alle fem som knapper, valget merkes, pausen står. Lyd viser tilstanden.
  const mood = await evaluate(`(() => { const m = liminal.viewer.settings.mood, bar = document.querySelector('.hud-walkbar');
    const to = m === 'uncanny' ? 'abandoned' : 'uncanny';
    bar.querySelector('[data-pick="' + to + '"]').click();
    return { from: m, to, now: liminal.viewer.settings.mood, buttons: bar.querySelectorAll('[data-pick]').length,
      pressed: bar.querySelector('[data-pick][aria-pressed="true"]')?.dataset.pick,
      cycleHidden: getComputedStyle(bar.querySelector('.hud-mood')).display === 'none',
      sound: bar.querySelector('[data-act="sound"]').getAttribute('aria-pressed') === String(!!liminal.viewer.settings.sound),
      help: getComputedStyle(bar.querySelector('.hud-help')).display !== 'none', paused: liminal.viewer.walk.paused }; })()`);
  assert.deepEqual({ ...mood, from: null }, { from: null, to: mood.to, now: mood.to, buttons: 5, pressed: mood.to, cycleHidden: true, sound: true, help: true, paused: true });
  await evaluate(`liminal.viewer.setMood(${JSON.stringify(mood.from)})`);
  // Settings på pause (view3d/pause-settings.js): dialogen åpnes over spillet, Esc lukker bare den, og pausen står.
  await evaluate(`document.querySelector('[data-act="settings"]').click()`);
  assert.equal(await evaluate(`Boolean(document.querySelector('.modal select')) && liminal.viewer.walk.paused`), true, 'Settings opens from the pause menu');
  await key('Escape', 'Escape');
  assert.equal(await evaluate(`!document.querySelector('.modal') && liminal.viewer.mode === 'walk' && liminal.viewer.walk.paused`), true, 'Esc closes Settings, the pause stays');
  await evaluate(`document.querySelector('[data-act="resume"]').click()`);
  assert.equal(await evaluate('!liminal.viewer.walk.paused && liminal.viewer.walk.input.enabled'), true);
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.hud-walkbar')).display`), 'none', 'resuming hides desktop toolbar again');
  await evaluate('liminal.viewer.exitWalk()');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.hud-walkbar')).display`), 'none');
  assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('#view-settings')).display`), 'none', 'editor controls return on exit');
  console.log('PASS pause and resume in the running renderer');
  await checkFeedback(browser, 'simulator');

  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#example=corridor` });
  await ready();
  assert.equal(await evaluate('liminal.level.name'), 'The Endless Corridor');
  assert.equal(await evaluate(`Boolean(document.querySelector('.modal'))`), false, 'examples skip startup dialog');
  console.log('PASS example links skip startup dialog');
  if (wanted('Water')) await checkWater(browser, origin);
  if (wanted('Graphics')) await checkGraphics(browser, origin, { hardware: process.argv.includes('--hardware') });
  if (wanted('EscalatorEditor')) await checkEscalatorEditor(browser, origin);
  if (wanted('Storeys')) await checkStoreys(browser, origin);
  if (wanted('Stairwells')) await checkStairwells(browser, origin);
  if (wanted('SlideDrops')) await checkSlideDrops(browser, origin);
  if (wanted('Hidden3D')) await checkHidden3D(browser, origin);
  if (wanted('SpawnStorey')) await checkSpawnStorey(browser, origin);
  if (wanted('Ladders')) await checkLadders(browser, origin);
  if (wanted('Elevator')) await checkElevator(browser, origin);
  if (wanted('MixedFloors')) await checkMixedFloors(browser, origin);
  if (wanted('LightsOut')) await checkLightsOut(browser, origin);
  if (wanted('ImportedModels')) await checkImportedModels(browser, origin);
  if (wanted('PCDisplays')) await checkPCDisplays(browser, origin);
  if (wanted('Mall')) await checkMall(browser, origin);
  if (wanted('Arcades')) await checkArcades(browser, origin);
  if (wanted('SoftBlocks')) await checkSoftBlocks(browser, origin);
  if (wanted('InteriorPolish')) await checkInteriorPolish(browser, origin);
  if (wanted('Figure')) await checkFigure(browser, origin);
  if (wanted('Crawl')) await checkCrawl(browser, origin);
  if (wanted('Flashlight')) await checkFlashlight(browser, origin);
  if (wanted('Lightmaps')) await checkLightmaps(browser, origin);
  if (wanted('Layouts')) await checkLayouts(browser, origin);
  if (wanted('Modes')) await checkModes(browser, origin);
  if (wanted('Noclip')) await checkNoclip(browser, origin);
  if (wanted('NoclipEnding')) await checkNoclipEnding(browser, origin);
  if (wanted('NoclipThings')) await checkNoclipThings(browser, origin);
  if (wanted('Shift')) await checkShift(browser, origin);
  if (wanted('PoolDay')) await checkPoolDay(browser, origin);
  if (wanted('NoclipVariety')) await checkNoclipVariety(browser, origin);
  if (wanted('NoclipKinetic')) await checkNoclipKinetic(browser, origin);
  if (wanted('NoclipCableCar')) await checkNoclipCableCar(browser, origin, levels);
  if (wanted('NoclipNightmare')) await checkNoclipNightmare(browser, origin);
  if (wanted('DescentStairs')) await checkDescentStairs(browser, origin);
  if (wanted('NoclipScenes')) await checkNoclipScenes(browser, origin);
  if (wanted('TapeHunt')) await checkTapeHunt(browser, origin);
  if (wanted('Halls')) await checkHalls(browser, origin);
  if (wanted('Meadow')) await checkMeadow(browser, origin);
  if (wanted('RareLevels')) await checkRareLevels(browser, origin);
  if (wanted('Nightmare')) await checkNightmare(browser, origin);
  if (wanted('GameMode')) await checkGameMode(browser, origin);
  if (wanted('StartMenu')) await checkStartMenu(browser, origin);
  if (wanted('Tutorial')) await checkTutorial(browser, origin);
  if (wanted('EmptyStart')) await checkEmptyStart(browser, origin);
  if (wanted('PoolPillars')) await checkPoolPillars(browser, origin);
  if (wanted('HalfWalls')) await checkHalfWalls(browser, origin);
  if (wanted('ManualFinishes')) await checkManualFinishes(browser, origin);
  if (wanted('MallSelection')) await checkMallSelection(browser, origin);

  for (const [path, page] of [['/', 'home'], ['/about/', 'about']]) {
    await call('Page.navigate', { url: origin + path });
    await waitFor(() => evaluate(`Boolean(document.querySelector('[data-feedback]')) && document.readyState === 'complete'`).catch(() => false), `${page} ready`);
    assert.equal(await evaluate(`Boolean(document.querySelector('a[href="mailto:hello@liminalsimulator.com"]'))`), true);
    if (wanted('Feedback')) await checkFeedback(browser, page);
    if (page === 'home') {
      await evaluate(`document.querySelector('a[href="about/#changelog"]').click()`);
      await waitFor(() => evaluate(`location.hash === '#changelog' && Boolean(document.querySelector('#changelog time'))`).catch(() => false), 'public changelog link');
      assert.equal(await evaluate(`document.querySelector('#changelog time').dateTime`), '2026-11-23');
      assert.equal(await evaluate(`document.querySelectorAll('#changelog .l-release time').length`), 8);
      console.log('PASS public changelog navigation and release status');
    }
  }

  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await evaluate(`document.querySelector('[data-feedback]').click()`);
  assert.equal(await evaluate(`(() => {
    const rect = document.querySelector('.modal').getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth;
  })()`), true, 'mobile dialog and header fit without horizontal scrolling');
  const { data: screenshot } = await call('Page.captureScreenshot', { format: 'png' });
  writeFileSync('node_modules/.cache/feedback-mobile.png', Buffer.from(screenshot, 'base64'));
  console.log('PASS mobile feedback layout');

  if (wanted('MobilePlayer')) await checkMobilePlayer(browser, origin);

  assert.deepEqual(browser.errors, [], 'Uncaught browser errors');
  assert.deepEqual(consoleErrors, [], 'Browser/shader console errors');
  if (wanted('Unavailable')) await checkUnavailable(browser, origin);
  console.log('Browser checks passed.');
} catch (e) {
  console.error('Browser check failed:', e);
  if (browser?.log) console.error(browser.log.slice(-2500));
  if (browser?.errors.length) console.error('Page errors:', browser.errors);
  process.exitCode = 1;
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => server.httpServer.close((e) => e ? reject(e) : resolve()));
}
