// Opplæringen i editoren (core/tutorial.js, ui/tutorial.js) i produksjonsbygget: Help → Editor tutorial, og så hele løpet med
// ekte musedrag i planen og klikk på det som er markert – gulv, et rom til med Rectangle, døråpning, basseng, lys, 3D, gåtur og
// Ctrl+S – til kortet med forslagene. Kortet skjules i gåmodus, og End tutorial fjerner kort og markering.
import assert from 'node:assert/strict';
import { TILE } from '../src/core/level.js';
import { waitFor } from './browser-driver.mjs';

export async function checkTutorial(browser, origin) {
  const { call, evaluate } = browser;
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#example=level0` });
  await waitFor(() => evaluate(`Boolean(window.liminal?.level) && Boolean(liminal.viewer.world)`).catch(() => false), 'tutorial app');
  await evaluate(`liminal.layout.set('split')`);
  assert.equal(await evaluate(`[...document.querySelectorAll('.menu-list button')].some((b) => b.textContent === 'Editor tutorial')`), true, 'Help → Editor tutorial');
  await evaluate(`[...document.querySelectorAll('.menu-list button')].find((b) => b.textContent === 'Editor tutorial').click()`);
  // Eksempelet er uendret: ingen spørsmål, rett inn i det tomme rommet.
  await waitFor(() => evaluate(`liminal.level.name === 'My first room' && liminal.tutorial.active`), 'tutorial room');
  const card = () => evaluate(`(() => { const c = document.querySelector('.tutorial');
    return { hidden: c.hidden, kicker: c.querySelector('.tutorial-kicker')?.textContent, title: c.querySelector('h2')?.textContent,
      target: document.querySelector('.tutorial-target')?.id || document.querySelector('.tutorial-target')?.textContent || null }; })()`);
  const step = (n) => waitFor(async () => (await card()).kicker === `Step ${n} of 8`, `tutorial step ${n}`);
  const pickTarget = () => evaluate(`document.querySelector('.tutorial-target').click()`);
  const drag = async (a, b) => {
    const [p, q] = await evaluate(`(() => { const e = liminal.editor, r = e.canvas.getBoundingClientRect();
      return ${JSON.stringify([a, b])}.map(([x, z]) => { const s = e.view.toScreen(x + .5, z + .5); return { x: s[0] + r.left, y: s[1] + r.top }; }); })()`);
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p });
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', ...p, button: 'left', buttons: 1, clickCount: 1 });
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, button: 'left', buttons: 1 });
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', ...q, button: 'left', buttons: 1 });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', ...q, button: 'left', buttons: 0, clickCount: 1 });
  };

  await step(1);
  assert.match((await card()).target, /Floor/, 'step 1 marks the Floor button');
  await evaluate(`liminal.setBrush(3)`);
  await drag([3, 5], [7, 9]);
  await step(2);
  assert.match((await card()).target, /Rectangle/);
  await pickTarget();
  await drag([11, 5], [15, 9]);
  await step(3);
  await pickTarget(); // Door: den siste typen i familien, Doorway
  assert.equal(await evaluate('liminal.editor.tool.id'), 'door');
  await evaluate(`liminal.setShape('brush'); liminal.setBrush(1); liminal.setTool('floor')`);
  await drag([8, 7], [9, 7]); // en gang fram til veggen mellom rommene
  await evaluate(`liminal.setTool('door')`);
  await drag([10, 7], [10, 7]);
  assert.equal(await evaluate('liminal.level.tiles[7 * 24 + 10]'), TILE.DOOR);
  await step(4);
  await pickTarget();
  await evaluate(`liminal.setBrush(2)`);
  await drag([12, 6], [14, 6]);
  await step(5);
  await pickTarget();
  await evaluate(`liminal.setShape('rect')`);
  await drag([3, 5], [7, 9]);
  await step(6);
  assert.equal((await card()).target, 'viewport3d');
  const view = await evaluate(`(() => { const r = document.querySelector('#viewport3d').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await call('Input.dispatchMouseEvent', { type, ...view, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 });
  await step(7);
  assert.equal((await card()).target, 'btn-walk-top');
  await pickTarget();
  await waitFor(() => evaluate(`liminal.viewer.mode === 'walk'`), 'walking');
  assert.equal((await card()).hidden, true, 'the card hides while walking');
  await evaluate('liminal.viewer.exitWalk(false)');
  await step(8);
  await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true }))`);
  // Første lagring: navnet (ui/dialogs.js nameDialog), så er opplæringen ferdig.
  await waitFor(() => evaluate(`document.activeElement?.getAttribute('aria-label') === 'Room name'`), 'name dialog');
  await evaluate(`(() => { const i = document.activeElement; i.value = 'Pool house'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); })()`);
  await waitFor(async () => (await card()).kicker === 'Done', 'tutorial done');
  assert.equal(await evaluate('liminal.level.name'), 'Pool house', 'the room got its name');
  const done = await evaluate(`({ saved: liminal.level.id !== null, chips: [...document.querySelectorAll('.tutorial-next button')].map((b) => b.textContent),
    setting: liminal.settings.tutorial, marked: document.querySelectorAll('.tutorial-target').length })`);
  assert.deepEqual(done, { saved: true, chips: ['Another floor', 'A water slide', 'Furniture & things', 'Windows'], setting: 'done', marked: 0 });
  await evaluate(`document.querySelector('.tutorial-next button').click()`);
  assert.equal(await evaluate('liminal.editor.tool.id'), 'stairwell', 'a suggestion picks its tool');

  // Igjen, og End tutorial: kortet og markeringen bort.
  await evaluate('liminal.tutorial.start()');
  await waitFor(() => evaluate('liminal.tutorial.active'), 'tutorial again');
  await evaluate(`[...document.querySelectorAll('.tutorial-actions button')].find((b) => b.textContent === 'End tutorial').click()`);
  assert.deepEqual(await evaluate(`[document.querySelector('.tutorial').hidden, document.querySelectorAll('.tutorial-target').length, liminal.tutorial.active]`), [true, 0, false]);
  console.log('PASS editor tutorial: every step with real drags and clicks, hidden while walking, suggestions, end');
}
