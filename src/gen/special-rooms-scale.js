// Spesialrommene med feil skala (gen/special-rooms.js tar dem inn i katalogen): et rom med kjempemøbler – et kafébord man går under,
// stoler høyere enn en selv og et krus oppå, nesten oppe ved et vanlig tak (under et høyt tak ble de vanlige møbler i en stor sal) –
// og et dukkehus: en hel stue i miniatyr midt på gulvet – og et rom i falskt perspektiv: en gang som smalner og blir lavere mot døren
// i enden, så den ser mye lengre ut enn den er. Størrelsen (o.scale), beina (o.legs) og plassen i ruten (o.off): core/object-scale.js, core/object-tip.js. Ren logikk.
import { TILE, setTile } from '../core/level.js';
import { STAIR_DIRS, ceilingAt, HEADROOM } from '../core/heights.js';
import { fillZone } from '../core/zones.js';
import { objectFits } from '../core/objects.js';
import { rotOf } from './room-tools.js';

export const GIANT = { SCALE: 2.6, CEILING: 3 }; // bordplaten 1,9 m oppe (undersiden 1,78 m), stolene 2,3 m høye; taket minst 3 m
export const DOLL = 0.3;

/** Det rommene setter inn (gen/special-rooms.js SPECIAL_ITEMS). */
export const SCALE_ITEMS = ['cafetable', 'cafechair', 'mug', 'classicsofa', 'classictable', 'classicarmchair', 'tvbench', 'tv', 'double_bed', 'nightstand', 'tablelamp'];

const free = (level, x, z) => level.tiles[z * level.w + x] === TILE.FLOOR
  && !STAIR_DIRS.some(([dx, dz]) => level.tiles[(z + dz) * level.w + x + dx] === TILE.DOOR);

/** Setter gjenstanden inn når den får plass. */
function place(level, o) {
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return null;
  level.objects = next;
  return o;
}

/**
 * Et avlangt rom med dører bare i endene (minst én i hver): { along, L, W, ends: [[v, …] i starten, [v, …] i enden] }, eller null.
 * u går langs rommet, v på tvers; along: langs x.
 */
function corridorShape(level, r) {
  const along = r.x1 - r.x0 >= r.z1 - r.z0;
  const [L, W] = along ? [r.x1 - r.x0 + 1, r.z1 - r.z0 + 1] : [r.z1 - r.z0 + 1, r.x1 - r.x0 + 1];
  if (!r.enclosed || r.rect < 0.95 || L < 9 || W < 3 || W > 7) return null;
  const tile = (u, v) => (along ? level.tiles[(r.z0 + v) * level.w + r.x0 + u] : level.tiles[(r.z0 + u) * level.w + r.x0 + v]);
  const ends = [[], []];
  for (let v = 0; v < W; v++) for (const [k, u] of [[0, -1], [1, L]]) if (tile(u, v) === TILE.DOOR) ends[k].push(v);
  for (let u = 0; u < L; u++) for (const v of [-1, W]) if (tile(u, v) === TILE.DOOR) return null; // dører langs sidene
  return ends[0].length && ends[1].length ? { along, L, W, ends } : null;
}

/** Et rom mellom vegger, stort nok til et bord på 2 × 2 ruter med en stol på hver side og plass til å gå rundt. */
const roomy = (min, side) => (level, r) => r.enclosed && r.area >= min && r.area <= 220 && r.x1 - r.x0 >= side && r.z1 - r.z0 >= side;

export const SCALE_SPECIALS = [
  // Kjempemøbler (GIANT): man går under bordplaten, og stolene er høyere enn en selv. Er taket lavere enn 3 m, heves det så vidt.
  { id: 'giantroom', not: ['pool', 'playroom'], fits: roomy(36, 5), apply(level, rand, r) {
    const K = GIANT.SCALE;
    const [cx, cz] = [Math.floor((r.x0 + r.x1) / 2) - 1, Math.floor((r.z0 + r.z1) / 2) - 1]; // bordet dekker cx..cx+1, cz..cz+1
    if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dz]) => free(level, cx + dx, cz + dz))) return false;
    fillZone(level, 'ceiling', r.cells.filter((i) => ceilingAt(level, i % level.w, Math.floor(i / level.w)) < GIANT.CEILING), GIANT.CEILING);
    const table = place(level, { id: 'cafetable', x: cx, z: cz, rot: 0, off: [0.5, 0.5], scale: K, legs: 'center' });
    if (!table) return false;
    place(level, { id: 'mug', x: cx, z: cz, rot: Math.floor(rand() * 4), off: [0.5, 0.5], scale: K }); // oppå bordet
    // En stol på hver side, vendt mot bordet (litt skjeve: noen har nettopp reist seg).
    let chairs = 0;
    for (const [x, z, dx, dz] of [[cx - 1, cz, 1, 0], [cx + 2, cz + 1, -1, 0], [cx + 1, cz - 1, 0, 1], [cx, cz + 2, 0, -1]]) {
      if (free(level, x, z) && place(level, { id: 'cafechair', x, z, rot: rotOf([dx, dz]), off: [-dx * 0.15 + (rand() - 0.5) * 0.1, -dz * 0.15 + (rand() - 0.5) * 0.1], scale: K })) chairs++;
    }
    return chairs >= 2;
  } },
  // Falskt perspektiv: gangen smalner fra full bredde til én rute foran døren i den andre enden, og taket synker til så vidt over hodet.
  { id: 'perspective', not: ['pool', 'playroom'], fits: (level, r) => !!corridorShape(level, r), apply(level, rand, r) {
    const shape = corridorShape(level, r);
    const { along, L, W } = shape;
    const flip = rand() < 0.5; // hvilken ende som er den brede
    const ends = flip ? [shape.ends[1], shape.ends[0]] : shape.ends;
    const vEnd = ends[1][0];
    const at = (u, v) => { const uu = flip ? L - 1 - u : u; return along ? [r.x0 + uu, r.z0 + v] : [r.x0 + v, r.z0 + uu]; };
    const top = Math.max(...r.cells.map((i) => ceilingAt(level, i % level.w, Math.floor(i / level.w))));
    if (top < HEADROOM + 0.4) return false; // allerede lavt: ingenting å senke
    const kept = new Set();
    for (let u = 0; u < L; u++) {
      const t = u / (L - 1);
      const width = Math.max(1, Math.round(W - (W - 1) * t));
      const c = (W - 1) / 2 + (vEnd - (W - 1) / 2) * t;
      const lo = Math.round(c - (width - 1) / 2);
      for (let v = 0; v < W; v++) {
        const [x, z] = at(u, v);
        const i = z * level.w + x;
        if (v >= lo && v < lo + width) {
          kept.add(i);
          level.ceilings[i] = Math.round((top - (top - HEADROOM - 0.05) * t) * 10);
        } else {
          setTile(level, x, z, TILE.WALL);
          level.lights[i] = 0;
        }
      }
    }
    // Gangen må henge sammen fra den brede enden til døren i den smale.
    const start = at(0, ends[0][0]);
    const goal = at(L - 1, vEnd);
    const seen = new Set([start[1] * level.w + start[0]]);
    const queue = [...seen];
    while (queue.length) {
      const i = queue.pop();
      for (const d of [1, -1, level.w, -level.w]) if (kept.has(i + d) && !seen.has(i + d)) (seen.add(i + d), queue.push(i + d));
    }
    return seen.has(goal[1] * level.w + goal[0]);
  } },
  // Dukkehuset: en stue i miniatyr (en tredel av størrelsen) på tre ruter midt i rommet – sofa, lenestol, bord, TV på benk, seng.
  { id: 'dollhouse', not: ['pool'], fits: roomy(16, 3), apply(level, rand, r) {
    const K = DOLL;
    const [cx, cz] = [Math.floor((r.x0 + r.x1) / 2), Math.floor((r.z0 + r.z1) / 2)];
    if (![[0, 0], [1, 0], [0, 1]].every(([dx, dz]) => free(level, cx + dx, cz + dz))) return false;
    const set = [
      ['classicsofa', 0, 0, 3, [-0.32, 0]], // mot øst, mot TV-en
      ['classictable', 0, 0, 0, [0.02, 0.02]],
      ['classicarmchair', 0, 0, 0, [0.05, -0.36]],
      ['tvbench', 1, 0, 1, [-0.2, 0]], // mot vest
      ['tv', 1, 0, 1, [-0.2, 0]], // oppå benken
      ['tablelamp', 1, 0, 0, [0.25, -0.35]],
      ['double_bed', 0, 1, 0, [-0.1, 0.05]],
      ['nightstand', 0, 1, 0, [0.25, -0.3]],
    ];
    let n = 0;
    for (const [id, dx, dz, rot, off] of set) if (place(level, { id, x: cx + dx, z: cz + dz, rot, off, scale: K })) n++;
    return n >= 5;
  } },
];
