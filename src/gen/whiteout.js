// Snøfeltet (et sjeldent nivå, gen/rare-levels.js; temaet `whiteout` i core/themes-rare-more.js): myk, hvit snø i slake drev
// under en overskyet himmel, i så tett tåke at man bare ser den neste lykten. En rekke tente gatelykter (snowlamp) går i en slak bue
// over feltet, som langs en vei under snøen, og der de slutter, står et busskur. Snødekte furuer står spredt i tåken, bort fra veien. Utgangene er dører i den usynlige kanten, som i
// dynene. Høydene formes som der (gen/terrain-shape.js): aldri brattere enn man går opp. Ren logikk.
import { createLevel, TILE } from '../core/level.js';
import { yawFromDir } from '../core/spawn.js';
import { mulberry32 } from '../core/rng.js';
import { objectFits } from '../core/objects.js';
import { fillInterior } from './util.js';
import { scaled } from './sizes.js';
import { edgeExits } from './edge-exits.js';
import { capSlope, smooth, limitSlope, writeHeights, edgeFade } from './terrain-shape.js';

export const WHITEOUT_THEME = 'whiteout';
export const LAMP_GAP = 11; // m mellom lyktene: i tåken ser man den neste, knapt den etter
// Furuene i tåken (snowpine*, core/object-catalog-packs.js): én per EVERY m², minst ROAD m fra veien, GAP m fra hverandre og EDGE m
// fra kanten (der utgangene er).
export const PINES = { EVERY: 110, ROAD: 6, GAP: 5, EDGE: 6, KINDS: ['snowpine', 'snowpine', 'snowpinewide', 'snowpinetall'] };
const FADE = [3, 14]; // flatt ved kanten, så stiger drevene
const ROUND = 0.1; // m per rute: brattest (slake drev)
const EXITS = 3;

/**
 * Snøfeltet, med startpunkt i vest der lyktene begynner. scale: gen/sizes.js. edge: ruter i hver ende (x) som er kant (Noclip: gangene
 * står der, gen/zone-own.js) – da er det ingen utganger her.
 */
export function whiteoutLevel(rand, name, scale = 1, { edge = 0 } = {}) {
  const w = scaled(72 + Math.floor(rand() * 3) * 8, scale, 48);
  const h = scaled(52 + Math.floor(rand() * 3) * 8, scale, 40);
  const level = createLevel({ theme: WHITEOUT_THEME, w, h, name });
  fillInterior(level);
  level.sky = 'overcast'; // himmelen er bare dis (world/sky-dome.js)
  if (edge) level.edge = edge;
  writeHeights(level, shape(level, rand));
  const road = lampRoad(level, rand);
  pines(level, road);
  level.spawn = { x: road[0][0] - 3.5, z: road[0][1] + 0.5, a: yawFromDir(1, 0) };
  if (!edge) edgeExits(level, rand, EXITS);
  return level;
}

/** Slake drev: to sett lange bølger på skrå, flatt mot kanten og senket til den bratteste skråningen er ROUND. */
function shape(level, rand) {
  const { w, h } = level;
  const wind = rand() * Math.PI;
  const [ux, uz] = [Math.cos(wind), Math.sin(wind)];
  const p = Array.from({ length: 3 }, () => rand() * 6.3);
  const H = new Float32Array(w * h);
  const fixed = new Uint8Array(w * h);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const { d, f } = edgeFade(level, x, z, FADE, level.edge ?? 0);
      const [a, b] = [x * ux + z * uz, -x * uz + z * ux];
      const drift = (0.5 + 0.5 * Math.sin(a / 9 + 0.6 * Math.sin(b / 17 + p[0]))) ** 2;
      const swell = 0.5 + 0.5 * Math.sin(b / 23 + p[1]) * Math.sin(a / 31 + p[2]);
      H[z * w + x] = (1.4 * drift + 0.8 * swell) * f;
      if (d <= FADE[0]) fixed[z * w + x] = 1;
    }
  }
  capSlope(level, H, ROUND);
  limitSlope(level, H, fixed);
  smooth(level, H, fixed, 2);
  limitSlope(level, H, fixed);
  return H;
}

/**
 * Lyktene: hver LAMP_GAP meter langs en slak bue fra vest til øst, annenhver på hver side av «veien», og busskuret der de slutter,
 * vendt tilbake mot dem. Returnerer veiens punkter ([[x, z]], ruter), det første der man starter.
 */
function lampRoad(level, rand) {
  const { w, h } = level;
  const e = level.edge ?? 0;
  const [x0, x1] = [e + 8, w - e - 12];
  const [mid, amp, phase] = [h / 2, Math.min(8, h / 6), rand() * Math.PI];
  const zAt = (x) => Math.round(mid + amp * Math.sin(((x - x0) / (x1 - x0)) * Math.PI * 1.3 + phase));
  const road = [];
  for (let x = x0; x <= x1; x += LAMP_GAP) road.push([x, zAt(x)]);
  road.forEach(([x, z], k) => put(level, { id: 'snowlamp', x, z: z + (k % 2 ? 2 : -2), rot: k % 2 ? 2 : 0 }));
  const [ex, ez] = road[road.length - 1];
  put(level, { id: 'busshelter', x: ex + 5, z: ez, rot: 1 }); // forsiden mot vest, der lyktene kommer fra
  // Snøballer langs veien man kan plukke opp og kaste på lykter, trær og busskur.
  for (let k = 0; k < Math.min(5, road.length); k++) {
    const [x, z] = road[Math.floor((k * road.length) / Math.min(5, road.length))];
    put(level, { id: 'snowball', x: x + 1, z: z + (k % 2 ? -1 : 1), rot: 0 });
  }
  return road;
}

/**
 * Furuer spredt i tåken, ikke nær veien (lyktene, busskuret og der man starter) eller kanten, og ikke tett i tett. Eget frø, fra veien:
 * resten av feltet (og Noclip 96) trekker de samme tallene som før.
 */
function pines(level, road) {
  const { w, h } = level;
  const e = (level.edge ?? 0) + PINES.EDGE;
  const rand = mulberry32(road[0][1] * 7919 + w * 131 + h);
  const line = [[road[0][0] - 4, road[0][1]], ...road, [road.at(-1)[0] + 6, road.at(-1)[1]]];
  const fromRoad = (x, z) => Math.min(...line.slice(1).map(([bx, bz], k) => {
    const [ax, az] = line[k];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
  }));
  const want = Math.round((w * h) / PINES.EVERY);
  const placed = [];
  for (let tries = 0; tries < want * 8 && placed.length < want; tries++) {
    const [x, z] = [e + Math.floor(rand() * (w - 2 * e)), e + Math.floor(rand() * (h - 2 * e))];
    const kind = PINES.KINDS[Math.floor(rand() * PINES.KINDS.length)];
    const rot = Math.floor(rand() * 4);
    if (fromRoad(x + 0.5, z + 0.5) < PINES.ROAD || placed.some(([a, b]) => Math.hypot(a - x, b - z) < PINES.GAP)) continue;
    if (put(level, { id: kind, x, z, rot })) placed.push([x, z]);
  }
}

/** Setter gjenstanden der det er snø og den passer (ellers står den ikke). */
function put(level, o) {
  if (level.tiles[o.z * level.w + o.x] !== TILE.FLOOR) return false;
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}
