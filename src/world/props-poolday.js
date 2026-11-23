// Båndet i Pool Day (gen/pool-day.js): et transportbånd som tar endene fra det store bassenget opp til terrassen og slipper dem i det
// øvre. Rammen, beltet og beina er en gjenstand (bakt lys, kollisjon); skovlene som går rundt og endene på beltet tegnes av
// view3d/pool-day.js langs samme linje. Forsiden mot +z, bunnen i y = 0 (gulvet i hallen), midt i ruten (19, 12).
import * as THREE from 'three';
import { box, parts } from './props-geo.js';

/** Linjen langs beltets overflate i gjenstandens koordinater: [x, y] (x fra midten av ruten). */
export const BELT_LINE = [[-5.1, -0.5], [1.5, 2.1], [4.2, 2.1]]; // fra under vannet i det store bassenget
export const BELT_WIDTH = 0.5;
const TERRACE_X = 1.5; // terrassekanten (x = 21 i hallen): bortenfor står beina på terrassen, 1,8 m opp
const TERRACE_Y = 1.8;
const POOL_X = -3.5; // bassengkanten (x = 16 i hallen): før den står beinet på bunnen
const POOL_Y = -1.52; // bunnen i det store bassenget

/** Høyden på beltet i x (lokalt). */
export function beltY(x) {
  for (let k = 1; k < BELT_LINE.length; k++) {
    const [[x0, y0], [x1, y1]] = [BELT_LINE[k - 1], BELT_LINE[k]];
    if (x <= x1 || k === BELT_LINE.length - 1) return y0 + ((y1 - y0) * (Math.min(x1, Math.max(x0, x)) - x0)) / (x1 - x0);
  }
  return 0;
}

/** En bjelke fra a til b ([x, y]) med tverrsnitt h × d, i z. */
function beam([ax, ay], [bx, by], h, d, z) {
  const len = Math.hypot(bx - ax, by - ay);
  return new THREE.BoxGeometry(len, h, d).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, z);
}

export function duckbelt() {
  const segs = BELT_LINE.slice(1).map((p, k) => [BELT_LINE[k], p]);
  const under = ([x, y]) => [x, y - 0.06];
  const belt = segs.map(([a, b]) => beam(under(a), under(b), 0.05, BELT_WIDTH, 0));
  const rails = segs.flatMap(([a, b]) => [-1, 1].map((s) => beam([a[0], a[1] + 0.04], [b[0], b[1] + 0.04], 0.16, 0.04, s * (BELT_WIDTH / 2 + 0.03))));
  const frame = segs.map(([a, b]) => beam([a[0], a[1] - 0.2], [b[0], b[1] - 0.2], 0.22, BELT_WIDTH + 0.06, 0));
  const legs = [];
  for (const x of [-4.5, -2.4, -0.4, 2.9]) {
    const top = beltY(x) - 0.3;
    const floor = x > TERRACE_X ? TERRACE_Y : x < POOL_X ? POOL_Y : 0;
    for (const s of [-1, 1]) legs.push(box(0.06, top - floor, 0.06, x, (top + floor) / 2, s * (BELT_WIDTH / 2 - 0.02)));
  }
  // Alt er overhang: gjenstanden sentreres ikke (world/objects.js center), så linjen ligger nøyaktig der BELT_LINE sier.
  return parts([
    { color: '#2a2b2d', geoms: belt, overhang: true },
    { color: '#c9cdd0', geoms: rails, overhang: true },
    { color: '#8c949a', geoms: [...frame, ...legs], overhang: true },
  ]);
}

/**
 * Kontrollbordet ved det store bassenget (view3d/control-desk.js tegner skjermene på platen): en sokkel og en bred, skrå plate mot den
 * som står foran (+z). PANEL er platen: bredde og dybde, helning og høyde midt på.
 */
export const PANEL = { w: 1.5, d: 0.6, tilt: 0.5, top: 0.98 };
export function controldesk() {
  const { w, d, tilt, top } = PANEL;
  const plate = new THREE.BoxGeometry(w, 0.05, d).rotateX(tilt).translate(0, top, 0.02);
  const rim = new THREE.BoxGeometry(w + 0.04, 0.02, d + 0.04).rotateX(tilt).translate(0, top - 0.03, 0.02);
  return parts([
    { color: '#cfc9bd', geoms: [box(w - 0.12, top - 0.12, 0.4, 0, (top - 0.12) / 2, -0.05), box(w - 0.04, 0.06, 0.48, 0, 0.03, -0.05)] },
    { color: '#24272b', geoms: [plate] },
    { color: '#9aa1a6', geoms: [rim] },
  ]);
}