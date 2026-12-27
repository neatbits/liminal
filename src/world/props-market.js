// Innredningen i supermarkedet med varer i (core/object-catalog-market.js): den tosidige reolen, kjølereolen, frysedørene og
// frukt- og grøntdisken. Varene: props-market-goods.js. Lageret, vognene og skiltene: props-market-more.js. Forsiden mot +z.
import { box, cylinder, parts } from './props-geo.js';
import { label, plane, rod, seeded } from './props-seam-kit.js';
import { sphere } from './props-boutique.js';
import { GOODS, goodsAtlas, shelfOf, turned } from './props-market-goods.js';

export const variantOf = (key) => +key.split(':')[1] || 0;
export const goods = (kind, geoms) => ({ color: '#ffffff', map: goodsAtlas(kind), geoms });

/** Avdelingene reolen kan ha varer fra (o.v). */
export const AISLE_GOODS = ['cereal', 'tins', 'drinks', 'household', 'snacks', 'baking'];

/** Den tosidige reolen, 2 m lang: fire hyller og et bunnbrett på hver side, prislister langs kantene og en hette i avdelingens farge. */
export function marketaisle(key) {
  const v = variantOf(key), kind = AISLE_GOODS[v % AISLE_GOODS.length], rand = seeded(17 + v * 7);
  const [W, H, D] = [1.98, 1.86, 0.96];
  const tall = GOODS[kind].size[1] > 0.2;
  const ys = tall ? [0.16, 0.52, 0.87, 1.21, 1.52] : [0.16, 0.5, 0.82, 1.13, 1.45];
  const steel = [box(W, H - 0.06, 0.04, 0, H / 2, 0), box(W, 0.13, D - 0.06, 0, 0.065, 0)], rails = [], tags = [], front = [], back = [];
  ys.forEach((y, k) => {
    const deep = k === 0 ? 0.46 : 0.4 - k * 0.015; // hyllene blir smalere oppover
    const room = (ys[k + 1] ?? H + 0.12) - y - 0.05;
    for (const s of [-1, 1]) {
      steel.push(box(W, 0.02, deep, 0, y - 0.01, (s * deep) / 2));
      rails.push(box(W, 0.045, 0.012, 0, y - 0.018, s * (deep + 0.004)));
      for (let x = -0.84; x < 0.9; x += 0.28) tags.push(box(0.07, 0.034, 0.004, x + rand() * 0.06, y - 0.018, s * (deep + 0.012)));
    }
    front.push(...shelfOf(kind, rand, [-0.96, 0.96], y, deep - 0.015, room));
    back.push(...shelfOf(kind, rand, [-0.96, 0.96], y, deep - 0.015, room));
  });
  const accent = ['#c8443d', '#2f7f7a', '#2c6fa8', '#5a8f4d', '#e0962f', '#7a5a8f'][v % 6];
  return parts([
    { color: '#dfe3e0', geoms: steel },
    { color: '#4b5254', geoms: [box(W, 0.1, D - 0.02, 0, 0.05, 0)] },
    { color: accent, geoms: [...rails, box(W, 0.05, 0.1, 0, H - 0.025, 0)] },
    { color: '#fbfaf2', geoms: tags },
    goods(kind, [...front, ...turned(back)]),
  ]);
}

const CHILL = [['DAIRY', 'dairy', '#2c6fa8'], ['COLD DRINKS', 'drinks', '#2f7f7a'], ['FRESH MILK', 'dairy', '#c8443d']];

/** Kjølereolen mot veggen: åpen, med lys over hver hylle og avdelingen på frontpanelet øverst. */
export function chillerwall(key) {
  const v = variantOf(key), [text, kind, color] = CHILL[v % CHILL.length], rand = seeded(41 + v * 5);
  const [W, H, D] = [1.98, 2.16, 0.86];
  const [bz, fz] = [-D / 2, D / 2];
  const ys = [0.42, 0.79, 1.13, 1.46], shelves = [], lights = [], stock = [];
  ys.forEach((y, k) => {
    const front = fz - 0.08 - k * 0.09;
    if (k) {
      shelves.push(box(W - 0.08, 0.02, front - bz - 0.06, 0, y - 0.01, (front + bz) / 2));
      lights.push(box(W - 0.14, 0.012, 0.03, 0, y - 0.028, front - 0.04));
    }
    stock.push(...shelfOf(kind, rand, [-0.93, 0.93], y, front - 0.03, (ys[k + 1] ?? 1.8) - y - 0.05));
  });
  const sign = label(`chill:${v % CHILL.length}`, 1.94, 0.24, color, [{ text, size: 0.6, y: 0.54, color: '#ffffff' }]);
  return parts([
    { color: '#eef1f0', geoms: [box(W, 0.4, D, 0, 0.2, 0), box(W, 0.32, 0.6, 0, H - 0.16, bz + 0.3), box(0.04, H, D - 0.16, -W / 2 + 0.02, H / 2, -0.08), box(0.04, H, D - 0.16, W / 2 - 0.02, H / 2, -0.08), ...shelves] },
    { color: '#2b3032', geoms: [box(W - 0.02, 0.1, 0.01, 0, 0.06, fz + 0.002), box(W - 0.1, 0.02, 0.08, 0, 0.405, fz - 0.05)] },
    { color: '#c8443d', geoms: [box(W, 0.05, 0.02, 0, 0.3, fz + 0.004)] },
    { color: '#a9bcc2', unlit: true, geoms: [plane(W - 0.08, 1.42, 0, 1.12, bz + 0.05)] },
    { color: '#f1fbff', unlit: true, geoms: [...lights, box(W - 0.14, 0.02, 0.05, 0, H - 0.33, bz + 0.52)] },
    { color: '#ffffff', map: sign, unlit: true, geoms: [plane(1.94, 0.24, 0, H - 0.16, bz + 0.604)] },
    goods(kind, stock),
  ]);
}

/** Fryseskapet med to glassdører: lysrør i stolpene og esker bak glasset. */
export function freezerdoors(key) {
  const v = variantOf(key), rand = seeded(61 + v * 3);
  const [W, H, D] = [1.98, 2.16, 0.8];
  const [bz, fz] = [-D / 2, D / 2];
  const stock = [], shelves = [], steel = [], tubes = [];
  for (const c of [-0.495, 0.495]) {
    for (const y of [0.32, 0.64, 0.96, 1.28, 1.6]) {
      shelves.push(box(0.88, 0.015, 0.5, c, y - 0.008, -0.02));
      stock.push(...shelfOf('frozen', rand, [c - 0.42, c + 0.42], y, 0.2, 0.26));
    }
    // Dørkarmen, håndtaket og lysrørene innenfor.
    steel.push(box(0.95, 0.05, 0.04, c, 0.255, fz - 0.02), box(0.95, 0.05, 0.04, c, 1.915, fz - 0.02));
    for (const s of [-1, 1]) {
      steel.push(box(0.045, 1.7, 0.04, c + s * 0.452, 1.085, fz - 0.02));
      tubes.push(box(0.02, 1.6, 0.02, c + s * 0.42, 1.08, fz - 0.09));
    }
    steel.push(rod(0.012, [c + 0.4, 0.8, fz + 0.03], [c + 0.4, 1.4, fz + 0.03]));
  }
  const sign = label('freezerdoors', 1.94, 0.18, '#22415c', [{ text: 'FROZEN', size: 0.68, y: 0.54, color: '#dff3ff' }]);
  return parts([
    { color: '#e8edee', geoms: [box(W, 0.22, D, 0, 0.11, 0), box(W, 0.22, D, 0, H - 0.11, 0), box(0.035, H, D - 0.04, -W / 2 + 0.018, H / 2, -0.02), box(0.035, H, D - 0.04, W / 2 - 0.018, H / 2, -0.02), ...shelves] },
    { color: '#c9cfd2', finish: 'steel', geoms: steel },
    { color: '#8fb0be', unlit: true, geoms: [plane(W - 0.08, 1.72, 0, 1.08, bz + 0.04)] },
    { color: '#f0fbff', unlit: true, geoms: tubes },
    { color: '#ffffff', map: sign, unlit: true, geoms: [plane(1.94, 0.18, 0, H - 0.11, fz + 0.003)] },
    goods('frozen', stock),
    { color: '#cfe6ee', glass: 0.1, geoms: [-0.495, 0.495].map((c) => plane(0.86, 1.62, c, 1.085, fz - 0.015)) },
  ]);
}

const FRUIT = [
  [['#ef8a2c', 0.05], ['#c8372d', 0.048], ['#f0d24a', 0.042], ['#8fbf45', 0.048]],
  [['#6f9f4a', 0.085], ['#d9483b', 0.045], ['#a06a3c', 0.05], ['#5f3a6f', 0.055]],
];

/** Frukt- og grøntdisken: to rader med skrå trekasser, fulle, med prislapp på pinne. */
export function producestand(key) {
  const v = variantOf(key), rand = seeded(83 + v), kinds = FRUIT[v % FRUIT.length];
  const wood = [], fruit = new Map(), signs = [];
  const heap = (color, geom) => (fruit.has(color) ? fruit.get(color).push(geom) : fruit.set(color, [geom]));
  for (let row = 0; row < 2; row++) for (let c = 0; c < 2; c++) {
    const [x, y, z] = [c ? 0.47 : -0.47, row ? 0.82 : 0.58, row ? -0.26 : 0.24];
    wood.push(box(0.9, 0.03, 0.46, x, y, z), box(0.9, 0.13, 0.025, x, y + 0.05, z + 0.23), box(0.9, 0.13, 0.025, x, y + 0.05, z - 0.23), box(0.025, 0.13, 0.46, x - 0.44, y + 0.05, z), box(0.025, 0.13, 0.46, x + 0.44, y + 0.05, z));
    const [color, r] = kinds[row * 2 + c];
    for (let lx = -0.41 + r; lx < 0.42 - r / 2; lx += r * 1.9) for (let lz = -0.2 + r; lz < 0.22 - r / 2; lz += r * 1.9) {
      heap(color, sphere(r, x + lx + (rand() - 0.5) * 0.012, y + 0.05 + r * 0.8 + rand() * 0.035, z + lz, 0.95, 8));
    }
    signs.push(box(0.16, 0.1, 0.006, x, y + 0.3, z - 0.18));
    wood.push(cylinder(0.005, 0.16, x, y + 0.2, z - 0.185, 5));
  }
  return parts([
    { color: '#3f6b4c', geoms: [box(1.84, 0.5, 0.9, 0, 0.3, 0), box(1.84, 0.26, 0.42, 0, 0.67, -0.26)] },
    { color: '#2a3230', geoms: [box(1.8, 0.06, 0.84, 0, 0.03, 0)] },
    { color: '#b48a58', geoms: wood },
    { color: '#fbf6e6', geoms: signs },
    ...[...fruit].map(([color, geoms]) => ({ color, geoms })),
  ]);
}
