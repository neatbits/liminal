// Under åpen himmel eller inne i et hus (utendørs temaer, core/terrain.js). Utendørs er det som henger sammen med kanten av
// kartet uten å gå gjennom vegger og dører (outdoorMask); resten er inne i et hus. Husene finnes fra det: rutene inne og veggene rundt, som
// et rektangel med saltak over (world/house-roofs.js) – mønet langs den lengste siden. Ingen egne lag: et rom som lagres,
// deles og leses igjen får de samme husene. Brukes av flatene, taket, dagslyset og skyggene. Ren logikk.
import { TILE, DOOR_HEIGHT } from './level.js';
import { ceilingAt, floorAt } from './heights.js';
import { outdoorMask } from './terrain.js';
import { getTheme } from './themes.js';

export { outdoorMask }; // bor i core/terrain.js (høydene trenger den også), men hører til husene

export const ROOF = {
  PITCH: 0.62, // stigning per meter inn mot mønet (ca. 32°)
  RISE: 3.2, // høyst så høyt mønet
  OVERHANG: 0.35, // takutstikk utenfor veggene
  EAVE: 0.05, // takfoten litt over taket inne, så det ikke flimrer
  LINTEL: 0.12, // og alltid så mye over toppen av en dør i huset (karmen, world/doors.js), ellers stakk karmen opp gjennom taket
  MAX_CELLS: 600, // større lukkede områder er en gårdsplass, ikke et hus: ingen tak
};

/**
 * Veggene som ikke synes (1 per rute): ytterveggen, og i Noclip hele kanten utenfor gjerdet (`level.edge` ruter i x, der gangene
 * inn og ut går) – unntatt veggene rundt noe som er inne (gangen er et lite skur). Man ser landskapet videre (world/sky-dome.js).
 */
export function ghostWalls(level, mask = outdoorMask(level)) {
  const { w, h, tiles } = level;
  const out = new Uint8Array(w * h);
  if (!mask) return out;
  const e = Math.max(1, level.edge ?? 0);
  const inside = (x, z) => x >= 0 && z >= 0 && x < w && z < h && !mask[z * w + x] && tiles[z * w + x] !== TILE.WALL;
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      if (tiles[z * w + x] !== TILE.WALL || (z > 0 && z < h - 1 && x >= e && x < w - e)) continue;
      let near = false;
      for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1 && !near; dx++) near = inside(x + dx, z + dz);
      if (!near) out[z * w + x] = 1;
    }
  }
  return out;
}

/**
 * Husene: [{ x0, z0, x1, z1, eave, floor, alongX, rise }] – rektangelet med veggene (x1/z1 eksklusive), takfoten, gulvet inne,
 * om mønet går langs x og hvor høyt det står over takfoten.
 */
export function houses(level, mask = outdoorMask(level)) {
  if (!mask) return [];
  const { w, h, tiles } = level;
  const seen = new Uint8Array(w * h);
  let rects = [];
  for (let start = 0; start < tiles.length; start++) {
    if (mask[start] || seen[start] || tiles[start] === TILE.WALL) continue;
    const cells = [start];
    seen[start] = 1;
    const box = { x0: w, z0: h, x1: -1, z1: -1, eave: 0, floor: Infinity };
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k];
      const x = i % w;
      const z = (i - x) / w;
      // Dørene står i veggene: rommene inne avgjør hvor stort huset er.
      if (tiles[i] !== TILE.DOOR) {
        Object.assign(box, { x0: Math.min(box.x0, x), z0: Math.min(box.z0, z), x1: Math.max(box.x1, x), z1: Math.max(box.z1, z) });
        box.eave = Math.max(box.eave, ceilingAt(level, x, z));
      } else box.eave = Math.max(box.eave, floorAt(level, x, z) + DOOR_HEIGHT + ROOF.LINTEL); // takfoten over døra med karm
      box.floor = Math.min(box.floor, floorAt(level, x, z));
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= tiles.length || seen[j] || mask[j] || tiles[j] === TILE.WALL) continue;
        seen[j] = 1;
        cells.push(j);
      }
    }
    // En dør alene (til ingensteds, i kanten) er ikke et hus; heller ikke et stort, lukket område.
    if (cells.length > ROOF.MAX_CELLS || cells.every((i) => tiles[i] === TILE.DOOR)) continue;
    rects.push({ x0: box.x0 - 1, z0: box.z0 - 1, x1: box.x1 + 2, z1: box.z1 + 2, eave: box.eave || level.height, floor: box.floor });
  }
  // Rom side om side i samme hus (delt vegg) blir ett hus.
  const touch = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
  for (let merged = true; merged; ) {
    merged = false;
    for (let i = 0; i < rects.length && !merged; i++) {
      for (let j = i + 1; j < rects.length && !merged; j++) {
        if (!touch(rects[i], rects[j])) continue;
        const [a, b] = [rects[i], rects[j]];
        rects[i] = { x0: Math.min(a.x0, b.x0), z0: Math.min(a.z0, b.z0), x1: Math.max(a.x1, b.x1), z1: Math.max(a.z1, b.z1),
          eave: Math.max(a.eave, b.eave), floor: Math.min(a.floor, b.floor) };
        rects = rects.filter((_, k) => k !== j);
        merged = true;
      }
    }
  }
  return rects.map((r) => {
    const alongX = r.x1 - r.x0 >= r.z1 - r.z0;
    const half = (alongX ? r.z1 - r.z0 : r.x1 - r.x0) / 2;
    const pitch = getTheme(level.theme).roofPitch ?? ROOF.PITCH; // temaet kan ha flatere tak (butikken på parkeringsplassen)
    return { ...r, eave: r.eave + ROOF.EAVE, alongX, rise: Math.min(ROOF.RISE, half * pitch) };
  });
}

/** Hvor bratt taket er: høydeforskjell per meter på tvers av mønet. */
export function roofSlope(house) {
  const span = house.alongX ? house.z1 - house.z0 : house.x1 - house.x0;
  return house.rise / (span / 2);
}

/**
 * Høyden på taket i punktet (x, z) over huset, også utstikket (null utenfor). Takfoten (eave) ligger der veggen er, mønet midt
 * over; utstikket fortsetter skråningen ned forbi veggen.
 */
export function roofTop(house, x, z) {
  const o = ROOF.OVERHANG;
  if (x < house.x0 - o || x > house.x1 + o || z < house.z0 - o || z > house.z1 + o) return null;
  const [lo, hi, p] = house.alongX ? [house.z0, house.z1, z] : [house.x0, house.x1, x];
  return house.eave + house.rise - Math.abs(p - (lo + hi) / 2) * roofSlope(house);
}

/** Husnummer + 1 per rute (0 = ikke en del av noe hus), for oppslag i skyggene. */
export function houseMap(level, list) {
  const map = new Int16Array(level.w * level.h);
  list.forEach((house, k) => {
    // Innenfor kartet (skuret rundt gangen i Noclip går helt ut til kanten, så rektangelet kan stikke utenfor).
    for (let z = Math.max(0, house.z0); z < Math.min(level.h, house.z1); z++) {
      for (let x = Math.max(0, house.x0); x < Math.min(level.w, house.x1); x++) map[z * level.w + x] = k + 1;
    }
  });
  return map;
}
