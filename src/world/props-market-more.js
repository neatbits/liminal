// Resten av supermarkedet (core/object-catalog-market.js): pallreolene og pallene på lageret, handlevognene, tårnet av ferskenbokser
// og de store skiltene som henger i lange stag fra taket. Reolene med varer: props-market.js.
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture } from './props-story.js';
import { label, plane, rod, seeded } from './props-seam-kit.js';
import { packet, tin } from './props-market-goods.js';
import { goods, variantOf } from './props-market.js';

let cartons = null;
/** Siden av en pall med esker: fire lag med teip, og litt ulik farge på hver eske. */
function cartonMap() {
  return (cartons ??= canvasTexture(1, 1, (g, W, H) => {
    const rand = seeded(5);
    for (let r = 0; r < 4; r++) for (let c = -1; c < 4; c++) {
      const [w, h] = [W / 3, H / 4], x = (c + (r % 2) * 0.5) * w, y = r * h, tone = 0.9 + rand() * 0.14;
      g.fillStyle = `rgb(${178 * tone},${137 * tone},${92 * tone})`;
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(226,204,160,0.75)';
      g.fillRect(x, y + h * 0.42, w, h * 0.12);
      g.fillStyle = 'rgba(70,45,25,0.6)';
      g.fillRect(x + w * 0.62, y + h * 0.66, w * 0.24, h * 0.18);
      g.strokeStyle = 'rgba(60,38,20,0.7)';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }));
}

/** En trepall med bunnen i y; toppen er 0,14 m høyere. */
function pallet(x, y, z) {
  const out = [];
  for (const dz of [-0.42, -0.21, 0, 0.21, 0.42]) out.push(box(1.15, 0.022, 0.13, x, y + 0.129, z + dz));
  for (const dx of [-0.5, 0, 0.5]) out.push(box(0.1, 0.118, 0.95, x + dx, y + 0.059, z));
  return out;
}

/** Pallreolen, 2,9 m bred: blå stolper, oransje bjelker og to paller i hver høyde; noen plasser er tomme, noen paller er plastet inn. */
function rack(v, levels) {
  const rand = seeded(97 + v * 11 + levels), [W, D, STEP] = [2.9, 1.1, 1.3];
  const H = STEP * levels - 0.1;
  const blue = [], beams = [], wood = [], boxes = [], wrap = [];
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) {
    for (const z of [-D / 2 + 0.05, D / 2 - 0.05]) blue.push(box(0.09, H, 0.08, x, H / 2, z));
    for (let y = 0.2, s = 1; y + 0.6 < H; y += 0.6, s = -s) blue.push(rod(0.016, [x, y, -s * 0.46], [x, y + 0.6, s * 0.46], 5));
  }
  for (let l = 0; l < levels; l++) {
    const y = l * STEP;
    if (l) for (const z of [-D / 2 + 0.03, D / 2 - 0.03]) beams.push(box(W - 0.1, 0.11, 0.05, 0, y - 0.055, z));
    for (const x of [-0.68, 0.68]) {
      if (rand() < 0.14) continue;
      wood.push(...pallet(x, y, 0));
      const h = 0.62 + rand() * 0.36;
      (rand() < 0.28 ? wrap : boxes).push(box(1.08, h, 0.92, x, y + 0.14 + h / 2, 0));
    }
  }
  return parts([
    { color: '#2d568c', finish: 'paint', geoms: blue },
    { color: '#dd6f28', finish: 'paint', geoms: beams },
    { color: '#a98354', geoms: wood },
    ...(boxes.length ? [{ color: '#ffffff', map: cartonMap(), geoms: boxes }] : []),
    ...(wrap.length ? [{ color: '#c4d2d6', map: cartonMap(), finish: 'paint', geoms: wrap }] : []),
  ]);
}
export const palletrack = (key) => rack(variantOf(key), 3);
export const palletracktall = (key) => rack(variantOf(key), 4);

/** En pall på gulvet med esker i flere høyder. */
export function palletstack(key) {
  const v = variantOf(key), rand = seeded(131 + v);
  const h = [1.05, 0.7, 0.38][v % 3];
  const loose = v % 3 === 2 ? [box(0.4, 0.3, 0.36, -0.3, 0.14 + h + 0.15, 0.1, rand() * 0.5)] : [];
  return parts([
    { color: '#a98354', geoms: pallet(0, 0, 0) },
    { color: '#ffffff', map: cartonMap(), geoms: [box(1.06, h, 0.9, 0, 0.14 + h / 2, 0), ...loose] },
  ]);
}

/** En handlevogn i stål, kjøreretningen mot +z: skrå kurv av tråd, ramme, hjul og rødt håndtak. */
function cart(steel, red, dark, dz = 0) {
  const at = (x, y, z) => [x, y, z + dz];
  const ring = (y, w, z0, z1) => {
    const c = [at(-w, y, z0), at(w, y, z0), at(w, y, z1), at(-w, y, z1)];
    c.forEach((p, k) => steel.push(rod(0.007, p, c[(k + 1) % 4], 4)));
  };
  ring(0.52, 0.19, -0.24, 0.34);
  ring(0.68, 0.225, -0.32, 0.4);
  ring(0.94, 0.265, -0.4, 0.46);
  for (let k = -3; k <= 3; k++) {
    const f = k / 3.5;
    steel.push(rod(0.004, at(f * 0.19, 0.52, 0.34), at(f * 0.265, 0.94, 0.46), 3), rod(0.004, at(f * 0.19, 0.52, -0.24), at(f * 0.265, 0.94, -0.4), 3), rod(0.004, at(f * 0.19, 0.52, -0.24), at(f * 0.19, 0.52, 0.34), 3));
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 7; k++) steel.push(rod(0.004, at(s * 0.19, 0.52, -0.24 + k * 0.083), at(s * 0.265, 0.94, -0.4 + k * 0.123), 3));
    steel.push(rod(0.012, at(s * 0.25, 0.12, 0.38), at(s * 0.2, 0.2, -0.36), 6), rod(0.012, at(s * 0.2, 0.2, -0.36), at(s * 0.255, 1.0, -0.47), 6), rod(0.01, at(s * 0.24, 0.13, 0.3), at(s * 0.19, 0.52, 0.2), 5));
    for (const z of [-0.36, 0.38]) dark.push(cylinder(0.055, 0.028, 0, 0, 0, 12).rotateZ(Math.PI / 2).translate(s * 0.23, 0.056, z + dz));
  }
  red.push(rod(0.016, at(-0.27, 1.0, -0.47), at(0.27, 1.0, -0.47), 8));
}

function carts(n) {
  const [steel, red, dark] = [[], [], []];
  for (let k = 0; k < n; k++) cart(steel, red, dark, (k - (n - 1) / 2) * 0.3);
  return parts([{ color: '#c3c8ca', finish: 'chrome', geoms: steel }, { color: '#c8342c', geoms: red }, { color: '#26292b', geoms: dark }]);
}
export const shoppingcart = () => carts(1);
export const cartrow = () => carts(5);

/** Kampanjetårnet: en pyramide av ferskenbokser på en rød sokkel (v 1: esker med kjeks), like pakker hele veien opp. */
export function promostack(key) {
  const v = variantOf(key) % 2, out = [], R = 0.055, H = 0.14;
  for (let l = 0; l < 6; l++) {
    const n = 8 - l;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      if (a && b && a < n - 1 && b < n - 1) continue; // bare de ytterste synes
      const [x, z, y] = [(a - (n - 1) / 2) * 0.125, (b - (n - 1) / 2) * 0.125, 0.22 + l * H];
      if (v === 0) out.push(...tin(R, H - 0.004, x, y, z, 3, true));
      else for (let q = 0; q < 4; q++) out.push(packet(0.115, H - 0.004, 0.0575, 0, 0, 0.0575, 1).rotateY((q * Math.PI) / 2).translate(x, y, z));
    }
  }
  const text = label(`promo:${v}`, 0.6, 0.34, '#f6d23c', [{ text: v ? 'CORN' : 'PEACHES', size: 0.36, y: 0.32, color: '#b5281f' }, { text: '2 FOR 1', size: 0.36, y: 0.72, color: '#1f2628' }]);
  return parts([
    { color: '#c8342c', geoms: [box(1.1, 0.2, 1.1, 0, 0.1, 0)] },
    { color: '#f3efe2', geoms: [box(1.12, 0.025, 1.12, 0, 0.21, 0)] },
    { color: '#8d9497', geoms: [cylinder(0.01, 0.5, 0, 1.25, 0, 6)] },
    { color: '#ffffff', map: text, geoms: [plane(0.6, 0.34, 0, 1.55, 0.012), plane(0.6, 0.34, 0, 1.55, -0.012, Math.PI)] },
    goods(v ? 'cereal' : 'tins', out),
  ]);
}

/** Skiltene over avdelingene (o.v): teksten og bunnfargen. 0–5 følger varene i reolene (AISLE_GOODS). */
export const DEPARTMENTS = [
  ['CEREAL', '#c8443d'], ['TINNED FOOD', '#2f7f7a'], ['SOFT DRINKS', '#2c6fa8'], ['HOUSEHOLD', '#5a8f4d'], ['SNACKS', '#c97a1e'], ['BAKING', '#7a5a8f'],
  ['FRUIT & VEG', '#3f7f4c'], ['DAIRY', '#2c6fa8'], ['FROZEN', '#22415c'], ['CHECKOUTS', '#c8342c'], ['WHOLESALE', '#3b4448'], ['THANK YOU', '#c8342c'],
];

/** Avdelingsskiltet: en lyskasse i to lange stag, lest fra begge sider. */
export function deptsign(key) {
  const [text, color] = DEPARTMENTS[variantOf(key) % DEPARTMENTS.length];
  const map = label(`dept:${text}`, 2.4, 0.5, color, [{ text, size: 0.56, y: 0.54, color: '#fdfaf0' }]);
  return parts([
    { color: '#d5dad8', geoms: [box(2.46, 0.56, 0.1, 0, 0.28, 0), ...[-1, 1].map((s) => cylinder(0.012, 1.8, s, 1.46, 0, 6))] },
    { color: '#ffffff', map, unlit: true, geoms: [plane(2.4, 0.5, 0, 0.28, 0.053), plane(2.4, 0.5, 0, 0.28, -0.053, Math.PI)] },
  ]);
}
