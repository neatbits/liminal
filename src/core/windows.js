// Vinduer: en veggrute med `meta` = 1 er et vindu mot rommet på den ene siden (den er fortsatt
// vegg for alt annet – kollisjon, lys, dører). Åpningen går fra SILL til HEAD over gulvet i
// rommet. `level.sky` er tiden på døgnet (SKIES): fargen på himmelen i vinduene, lyset som
// kommer inn, og solflekkene på gulvet. Ren logikk.
import { TILE, getTile, inBounds } from './level.js';
import { topFloorAt, ceilingAt } from './heights.js';
import { getTheme } from './themes.js';
import { outdoorMask } from './houses.js';
import { skyCell } from './sky-cells.js';

export const SILL = 0.9;
export const HEAD = 2.2;
export const FRAME = 0.1; // karm rundt glasset
const WINDOW = 1;
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

/**
 * Tider på døgnet: himmel (topp, bunn), lyset som kommer inn (farge, styrke i forhold til et
 * taklys) og sola (høyde over horisonten, vinkel til siden, farge og styrke) – null om natta.
 */
export const SKIES = {
  day: { label: 'Day', sky: ['#cfe6f7', '#f4f8f8'], light: '#eef6ff', power: 1.15, sun: { elev: 0.75, side: 0.35, color: '#fff6e0', strength: 0.55 } },
  golden: { label: 'Golden hour', sky: ['#f6c98a', '#ffe9c4'], light: '#ffd9a0', power: 1.05, sun: { elev: 0.32, side: -0.45, color: '#ffbe6e', strength: 0.75 } },
  dusk: { label: 'Dusk', sky: ['#4b5d95', '#d99a8e'], light: '#a7a2d6', power: 0.55, sun: { elev: 0.12, side: 0.6, color: '#ff9e7a', strength: 0.35 } },
  night: { label: 'Night', sky: ['#0b1024', '#1d2a4a'], light: '#5a6c9e', power: 0.2, sun: null },
  overcast: { label: 'Overcast', sky: ['#c4c9ce', '#e0e3e5'], light: '#e4e9ee', power: 0.8, sun: null }, // flatt, grått dagslys uten solflekker
};
export const DEFAULT_SKY = 'day';

export function skyOf(level) {
  const b = level.skyBlend; // mellom to tider (Noclip, gen/noclip-sky.js)
  if (b && SKIES[b.from] && SKIES[b.to]) return blendSky(b.from, b.to, b.t);
  return SKIES[level.sky] ?? SKIES[DEFAULT_SKY];
}

const mixHex = (a, b, t) => {
  const [p, q] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
  const ch = (v, k) => (v >> (16 - 8 * k)) & 255;
  return `#${[0, 1, 2].map((k) => Math.round(ch(p, k) + (ch(q, k) - ch(p, k)) * t).toString(16).padStart(2, '0')).join('')}`;
};
const blends = new Map();

/** To tider på døgnet blandet (t = 0: from, 1: to). Sola blekner inn/ut mot en tid uten sol. Samme blanding gir samme objekt. */
export function blendSky(from, to, t) {
  t = Math.min(1, Math.max(0, Math.round(t * 100) / 100));
  if (t === 0 || from === to) return SKIES[from];
  if (t === 1) return SKIES[to];
  const key = `${from}>${to}@${t}`;
  if (blends.has(key)) return blends.get(key);
  const [a, b] = [SKIES[from], SKIES[to]];
  const lerp = (x, y) => x + (y - x) * t;
  const sun = a.sun && b.sun
    ? { elev: lerp(a.sun.elev, b.sun.elev), side: lerp(a.sun.side, b.sun.side), color: mixHex(a.sun.color, b.sun.color, t), strength: lerp(a.sun.strength, b.sun.strength) }
    : a.sun || b.sun ? { ...(a.sun ?? b.sun), strength: (a.sun ?? b.sun).strength * (a.sun ? 1 - t : t) } : null;
  const out = { label: t < 0.5 ? a.label : b.label, sky: [0, 1].map((k) => mixHex(a.sky[k], b.sky[k], t)), light: mixHex(a.light, b.light, t), power: lerp(a.power, b.power), sun };
  blends.set(key, out);
  return out;
}

/**
 * Den åpne siden: [dx, dz] mot rommet, eller null når ruten ikke har nøyaktig én åpen side. I landskapet (core/houses.js) er
 * en husvegg åpen på begge sider – ute og inne: da vender vinduet inn i huset.
 */
function openSide(level, x, z, mask) {
  const open = SIDES.filter(([dx, dz]) => getTile(level, x + dx, z + dz) !== TILE.WALL);
  if (open.length === 1) return open[0];
  if (open.length !== 2 || open[0][0] !== -open[1][0] || open[0][1] !== -open[1][1]) return null;
  // Gulv på begge sider: ute er hagen rundt et hus i landskapet, eller en terrasse under åpen himmel (gen/terraces.js).
  const m = mask === undefined ? outdoorMask(level) : mask;
  const out = (dx, dz) => (m ? m[(z + dz) * level.w + x + dx] : skyCell(level, (z + dz) * level.w + x + dx));
  const inside = open.filter(([dx, dz]) => !out(dx, dz));
  return inside.length === 1 ? inside[0] : null;
}

/** Kan veggruten få et vindu? Vegg med rom på nøyaktig én side (vinduet vender mot det). */
export function canHoldWindow(level, x, z) {
  return inBounds(level, x, z) && getTile(level, x, z) === TILE.WALL && !!openSide(level, x, z);
}

/**
 * Vinduet i (x, z): { x, z, n: [dx, dz] inn i rommet, floor, sill, head, through } – sill/head er
 * høyder i meter (åpningen krymper under lave tak), eller null. through: på den andre siden er en terrasse (gen/terraces.js) man
 * kan gå ut på – åpningen går gjennom hele veggen, og den synes fra begge sider (world/surfaces.js, world/windows.js).
 */
function basicWindow(level, x, z, mask) {
  if (!inBounds(level, x, z) || level.tiles[z * level.w + x] !== TILE.WALL || !(level.meta[z * level.w + x] & WINDOW)) return null;
  const n = openSide(level, x, z, mask);
  if (!n) return null;
  const floor = topFloorAt(level, x + n[0], z + n[1]);
  const style = getTheme(level.theme).window;
  const sill = floor + (style?.sill ?? SILL);
  const head = Math.min(floor + (style?.head ?? HEAD), ceilingAt(level, x + n[0], z + n[1]) - 0.25);
  if (head - sill < 0.4) return null;
  const m = mask === undefined ? outdoorMask(level) : mask;
  const outIdx = (z - n[1]) * level.w + x - n[0];
  const outside = m ? m[outIdx] : skyCell(level, outIdx);
  const through = !!outside && getTile(level, x - n[0], z - n[1]) !== TILE.WALL;
  return { x, z, n, floor, sill, head, through };
}

/** Bare vinduer med samme retning og åpning kan dele glassflate. */
export function sameWindow(a, b) {
  return !!a && !!b && a.n[0] === b.n[0] && a.n[1] === b.n[1]
    && Math.abs(a.sill - b.sill) < 1e-6 && Math.abs(a.head - b.head) < 1e-6
    && Math.abs(a.floor - b.floor) < 1e-6;
}

export function windowInfo(level, x, z, mask) {
  const m = mask === undefined ? outdoorMask(level) : mask;
  const win = basicWindow(level, x, z, m);
  if (!win) return null;
  const style = getTheme(level.theme).window;
  const inset = style?.inset ?? FRAME / 2;
  const [ux, uz] = [-win.n[1], win.n[0]];
  const joined = (sign) => style?.merge && sameWindow(win, basicWindow(level, x + ux * sign, z + uz * sign, m));
  return { ...win, left: joined(-1) ? 0 : inset, right: joined(1) ? 0 : inset };
}

/** Alle vinduene i rommet. */
export function windows(level) {
  const out = [];
  const mask = outdoorMask(level);
  for (let z = 0; z < level.h; z++) for (let x = 0; x < level.w; x++) if (level.meta[z * level.w + x] & WINDOW) {
    const w = windowInfo(level, x, z, mask);
    if (w) out.push(w);
  }
  return out;
}

/** Vinduverktøyet: setter inn (on) eller fjerner vinduer i rutene. Returnerer antall endringer. */
export function paintWindows(level, cells, on) {
  let n = 0;
  for (const [x, z] of cells) {
    if (!inBounds(level, x, z) || getTile(level, x, z) !== TILE.WALL) continue;
    const i = z * level.w + x;
    if (on && !canHoldWindow(level, x, z)) continue;
    const next = on ? level.meta[i] | WINDOW : level.meta[i] & ~WINDOW;
    if (next !== level.meta[i]) {
      level.meta[i] = next;
      n++;
    }
  }
  return n;
}

/**
 * Solflekken fra et vindu: fire hjørner [x, z] på gulvet (nede-venstre, nede-høyre, oppe-høyre,
 * oppe-venstre sett fra glasset, så uv følger vinduets ruter), eller null når sola ikke står
 * på eller flekken ville havnet i en vegg. Flekken kortes ned om den når en vegg.
 */
export function sunPatch(level, win, sun) {
  if (!sun) return null;
  const [nx, nz] = win.n;
  const [ux, uz] = [-nz, nx]; // langs veggen
  // Veggflaten mot rommet, og punktet midt i den nederst.
  const face = [win.x + 0.5 + nx * 0.5, win.z + 0.5 + nz * 0.5];
  const reach = 1 / Math.tan(sun.elev); // vannrett forskyvning per meter høyde
  const dir = [nx * Math.cos(sun.side) + ux * Math.sin(sun.side), nz * Math.cos(sun.side) + uz * Math.sin(sun.side)];
  // Flekken ligger bare på vanlig gulv i samme høyde som rommet ved vinduet.
  const open = (x, z) => {
    const [cx, cz] = [Math.floor(x), Math.floor(z)];
    return getTile(level, cx, cz) === TILE.FLOOR && Math.abs(topFloorAt(level, cx, cz) - win.floor) < 0.05;
  };
  const margin = getTheme(level.theme).window?.inset ?? FRAME;
  const a = (win.width ?? 1) / 2 - margin;
  const low = win.sill - win.floor;
  const across = Math.max(4, Math.ceil(2 * a / 0.2));
  for (let top = win.head - win.floor; top > low + 0.25; top -= 0.2) {
    const at = (s, h) => [face[0] + ux * s + dir[0] * h * reach, face[1] + uz * s + dir[1] * h * reach];
    const pts = [at(-a, low), at(a, low), at(a, top), at(-a, top)];
    // Hele flekken må ligge på åpent gulv: et rutenett av punkter hvert ~20 cm, så den aldri går
    // gjennom en innervegg og inn i rommet ved siden av (ikke bare hjørnene og midten).
    const n = Math.ceil(((top - low) * reach) / 0.2) + 1;
    let ok = true;
    for (let i = 0; i <= across && ok; i++) {
      for (let j = 0; j <= n && ok; j++) ok = open(...at(-a + (2 * a * i) / across, low + ((top - low) * j) / n));
    }
    if (ok) return { points: pts, top: (top - low) / (win.head - win.sill) };
  }
  return null;
}
