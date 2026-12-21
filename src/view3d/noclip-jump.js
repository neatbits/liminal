// Testturen i Noclip (app/#noclip=57, Ctrl+G): rett til et nivå med svart skjerm imellom, og PageDown/PageUp til neste/forrige.
// Brukes av NoclipRun (view3d/noclip.js) og nettlesersjekkene (liminal.viewer.explorer.noclip.jump(57)).
import { waitWhileWalking } from './walk-session.js';
import { LAST_LEVEL } from '../gen/noclip-levels.js';
import { objectsReady } from './objects-ready.js';

/** Rett til nivå depth (1–100) i turen noclip (NoclipRun). */
export async function jumpTo(noclip, depth) {
  const ex = noclip.ex;
  const v = ex.v;
  if (!noclip.run || ex.busy) return;
  const zone = Math.max(1, Math.min(LAST_LEVEL, Math.round(depth))) - 1;
  const transition = {};
  ex._transition = transition;
  const current = () => ex._transition === transition;
  ex.busy = true;
  v.hud.fade(true);
  try {
    if (!(await waitWhileWalking(v, 300, current))) return;
    noclip.intro.stop();
    noclip._resume({ zone, distance: noclip.zones.active ? Math.round(noclip.zones.distance) : 0 }, null);
    await objectsReady(v, 'Loading …'); // svart til gjenstandene er på plass
    if (!current()) return;
    await waitWhileWalking(v, 200, current);
  } finally {
    if (current()) ex._cancelTransition();
  }
}

/** PageDown til neste nivå, PageUp til forrige (fra butikken: nivå 1); gir funksjonen som tar bort lytteren. */
export function testKeys(noclip) {
  const onKey = (e) => {
    if (!noclip.run?.test || noclip.ex.v.walk.paused || (e.code !== 'PageDown' && e.code !== 'PageUp')) return;
    e.preventDefault();
    noclip.jump(Math.max(1, noclip.ex.depth + (e.code === 'PageDown' ? 1 : -1)));
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
