// Butikkinnredning for kjøpesenteret, bygget av enkle former: tomme hyllereoler (tosidige, midt i
// rommet), og en butikkskranke med kasseapparat (veggreolen er en modell). Forsiden mot +z.
import { box, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';

const METAL = '#d8d8d2';
const DARK = '#4a4c4e';

/** Tosidig hyllereol, 2 × 0,9 m, 1,6 m høy: midtplate, fire tomme hyller på hver side. */
export function shelf() {
  const tex = propTextures();
  const W = 2;
  const shelves = [];
  for (const y of [0.12, 0.5, 0.88, 1.26]) for (const s of [-1, 1]) shelves.push(box(W, 0.03, 0.38, 0, y, s * 0.23));
  return parts([
    { color: METAL, map: tex.brushedSteel, geoms: [box(W, 1.6, 0.05, 0, 0.8, 0), ...shelves] },
    { color: DARK, map: tex.brushedSteel, geoms: [box(0.05, 1.62, 0.9, -W / 2, 0.81, 0), box(0.05, 1.62, 0.9, W / 2, 0.81, 0), box(W, 0.1, 0.86, 0, 0.05, 0)] },
  ]);
}

// Skranken i butikkene i kjøpesenteret per profil (core/shopfronts.js): kroppen, fyllingene, lista og plata.
const COUNTERS = [
  ['#6d9594', '#e6dcc6', '#b08d4e', '#efe6d2'], ['#66757f', '#8b9aa3', '#9fd6da', '#3c444b'], ['#2f2a42', '#4a3f6b', '#e05fa8', '#24252c'], ['#a5707a', '#f3e8d2', '#c9a05a', '#8b6544'],
  ['#f6e8e3', '#f2cdd5', '#c99f6c', '#fdf6f1'], ['#8db5da', '#f3cb70', '#f7f2e4', '#de6f65'], ['#7a5437', '#8d6646', '#c9a05a', '#5c3d27'], ['#fbf7ef', '#bfe5d8', '#e8717e', '#fdfaf4'],
  ['#382620', '#c86d42', '#d89b44', '#efe3cb'], ['#1f2d4d', '#d8b45c', '#eed284', '#f3eee2'],
];

/** Skranken med tre fyllinger i fronten, list under plata og sokkel. */
function shopCounter(body, panel, trim, top) {
  return parts([
    { color: body, finish: 'paint', geoms: [box(1.8, 0.95, 0.62, 0, 0.475, 0)] },
    { color: panel, finish: 'wood', geoms: [-0.58, 0, 0.58].map((x) => box(0.5, 0.62, 0.02, x, 0.5, 0.312)) },
    { color: trim, finish: 'brass', geoms: [box(1.8, 0.03, 0.02, 0, 0.9, 0.316), box(1.8, 0.03, 0.02, 0, 0.125, 0.316), ...[-0.29, 0.29].map((x) => box(0.02, 0.62, 0.014, x, 0.5, 0.313))] },
    { color: top, finish: 'wood', geoms: [box(1.86, 0.05, 0.72, 0, 0.975, 0)] },
  ]);
}

/** Butikkskranke, 1,8 × 0,7 m: disk med lys front og benkeplate (kasseapparatet er en egen modell). */
export function counter(key) {
  const style = +(key?.split(':')[1] ?? -1);
  if (style >= 0) return shopCounter(...COUNTERS[style % COUNTERS.length]);
  const tex = propTextures();
  return parts([
    { color: '#e8e2d2', map: tex.vinylPad, geoms: [box(1.8, 0.95, 0.66, 0, 0.475, 0)] },
    { color: '#9c8369', map: tex.woodGrain, geoms: [box(1.86, 0.05, 0.72, 0, 0.975, 0)] },
    { color: '#2c2d2f', geoms: [box(1.8, 0.08, 0.05, 0, 0.04, 0.31)] },
  ]);
}
