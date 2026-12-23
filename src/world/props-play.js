// Trampolinene i lekerommet (core/object-catalog-built.js, gen/trampolines.js): en lav polstret ramme med duken i midten, som i en
// trampolinepark – putene i blått, duken i en sterk farge med en lys stripe rundt. Bunnen i y = 0, midt i fotavtrykket.
import { OBJECTS } from '../core/objects.js';
import { box, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';

export const TRAMPOLINE_LOOK = {
  PAD: 0.2, // m: bredden på putene rundt duken
  TOP: 0.14, // m: putene
  MAT: 0.1, // m: duken (core/object-catalog-built.js walk.top)
  PADS: '#2d5fb4',
  MATS: ['#f0582e', '#3fc24a', '#f2c230', '#23324e', '#e8388c'], // oransje, grønn, gul, mørk blå, rosa
  LINES: ['#ffd9a0', '#d8ffb0', '#fff3b0', '#58e070', '#ffd0ea'],
};

/** key = 'trampoline:<id>:<farge>:<lyser>' – lyser: duken og stripene lyser av seg selv (neonrommet). */
export function trampoline(key) {
  const [, id, v = 0, glow = 0] = key.split(':');
  const unlit = Number(glow) === 1;
  const [w, , d] = OBJECTS[id].size;
  const { PAD, TOP, MAT, PADS, MATS, LINES } = TRAMPOLINE_LOOK;
  const k = Number(v) % MATS.length;
  const pads = [box(w, TOP, PAD, 0, TOP / 2, -d / 2 + PAD / 2), box(w, TOP, PAD, 0, TOP / 2, d / 2 - PAD / 2),
    box(PAD, TOP, d - 2 * PAD, -w / 2 + PAD / 2, TOP / 2, 0), box(PAD, TOP, d - 2 * PAD, w / 2 - PAD / 2, TOP / 2, 0)];
  const [mw, md] = [w - 2 * PAD, d - 2 * PAD];
  const line = 0.05; // stripen rundt duken, rett innenfor putene
  const lines = [box(mw, 0.004, line, 0, MAT + 0.002, -md / 2 + line / 2 + 0.03), box(mw, 0.004, line, 0, MAT + 0.002, md / 2 - line / 2 - 0.03),
    box(line, 0.004, md - 0.06, -mw / 2 + line / 2 + 0.03, MAT + 0.002, 0), box(line, 0.004, md - 0.06, mw / 2 - line / 2 - 0.03, MAT + 0.002, 0)];
  const tex = propTextures();
  return parts([
    { color: PADS, map: tex.vinylPad, arm: tex.vinylArm, geoms: pads },
    { color: MATS[k], map: tex.trampolineMesh, unlit, geoms: [box(mw, MAT, md, 0, MAT / 2, 0)] },
    { color: LINES[k], unlit, geoms: lines },
  ]);
}
