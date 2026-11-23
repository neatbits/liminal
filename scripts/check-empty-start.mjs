// Spillene trenger ikke gulv i rommet i editoren (app.walk game, view3d/walkmode.js enter anywhere): fra det tomme rommet i
// opplæringen (Help → Editor tutorial) starter Noclip rett i butikken, uten meldingen om at rommet mangler gulv.
import assert from 'node:assert/strict';
import { waitFor } from './browser-driver.mjs';

export async function checkEmptyStart(browser, origin) {
  const { call, evaluate } = browser;
  await call('Page.navigate', { url: 'about:blank' });
  await call('Page.navigate', { url: `${origin}/app/#example=level0` });
  await waitFor(() => evaluate(`Boolean(window.liminal?.level) && Boolean(liminal.viewer.world)`).catch(() => false), 'empty start app');
  await evaluate(`liminal.layout.set('split')`);
  await evaluate(`[...document.querySelectorAll('.menu-list button')].find((b) => b.textContent === 'Editor tutorial').click()`);
  await waitFor(() => evaluate(`liminal.level.name === 'My first room' && liminal.tutorial.active`), 'empty tutorial room');
  assert.equal(await evaluate(`liminal.level.tiles.some((t) => t === 1)`), false, 'the tutorial room starts without floor');
  await evaluate(`[...document.querySelectorAll('.menu-list button')].find((b) => /^Noclip/.test(b.textContent)).click()`);
  await waitFor(() => evaluate(`Boolean(document.querySelector('.modal[aria-label="Noclip"] .btn-accent'))`).catch(() => false), 'noclip page');
  await evaluate(`document.querySelector('.modal[aria-label="Noclip"] .btn-accent').click()`);
  await waitFor(() => evaluate(`liminal.viewer.mode === 'walk' && liminal.viewer.explorer.noclip.active && liminal.viewer.walk.level.theme === 'store'`).catch(() => false), 'noclip from an empty room', 60000);
  const toasts = await evaluate(`[...document.querySelectorAll('.toast')].map((t) => t.textContent)`);
  assert.ok(!toasts.some((t) => /no floor/.test(t)), `no "no floor" message: ${JSON.stringify(toasts)}`);
  console.log('PASS games start from an empty editor room (the tutorial): Noclip in the store');
}
