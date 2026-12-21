// Gymsalen på skolen (rommet «gym», gen/school-layouts.js; del av rommene i gen/furnish-institutions.js): baneoppmerkingen midt på
// idrettsgulvet, frittstående kurver nøyaktig over kurvene i oppmerkingen (veggkurver når banen er for liten), resultattavla på en vegg
// og eksamensdagens pultrader rundt kurvene. Ren logikk.
import { FACING, objectFits, OBJECTS } from '../core/objects.js';
import { FINISH } from '../core/finishes.js';
import { basketSpots } from '../core/court.js';
import { put } from './furnish-sets.js';
import { edges, alongWalls } from './room-tools.js';

const MAX_DESKS = 72; // pulter på eksamensdagen
const middle = (a, b) => Math.floor((a + b) / 2);

export function gym(level, rand, r) {
  const lines = courtLines(level, r);
  if (!(lines && hoopStands(level, lines))) wallHoops(level, r);
  scoreboard(level, r);
  // En basketball inntil veggen ved midtlinjen (view3d/ball-carry.js: E og kast), så banen er fri; ikke på eksamensdagen.
  if (!level.traits?.exam) {
    const spots = [[middle(r.x0, r.x1), r.z0 + 1], [middle(r.x0, r.x1), r.z1 - 1], [r.x0 + 1, middle(r.z0, r.z1)], [r.x1 - 1, middle(r.z0, r.z1)]];
    for (const [x, z] of spots) if (put(level, 'basketball', x, z, 0)) break;
  }
  // Eksamensdagen (gen/variants.js): pultradene settes ut rundt kurvene, som om de bare ble stående.
  if (level.traits?.exam) examRows(level, rand, r);
}

/** Baneoppmerkingen midt på idrettsgulvet (FINISH.COURT); den måler gulvet selv (core/court.js), langs den lengste siden. */
function courtLines(level, r) {
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) {
    if (level.finish[z * level.w + x] !== FINISH.COURT) continue;
    [x0, z0, x1, z1] = [Math.min(x0, x), Math.min(z0, z), Math.max(x1, x), Math.max(z1, z)];
  }
  return x0 <= x1 ? put(level, 'courtlines', middle(x0, x1), middle(z0, z1), z1 - z0 > x1 - x0 ? 1 : 0) : null;
}

/**
 * Frittstående kurver (hoopstand) med ringen rett over kurven i oppmerkingen: fotavtrykket står `rim` meter bak ringen, flyttet
 * innenfor ruten med `off`. Begge eller ingen.
 */
function hoopStands(level, lines) {
  const spots = basketSpots(level, lines);
  const rim = OBJECTS.hoopstand.rim;
  const hoops = spots.map(({ x, z, face }) => {
    const [px, pz] = [x - face[0] * rim, z - face[1] * rim];
    const [cx, cz] = [Math.floor(px), Math.floor(pz)];
    const rot = FACING.findIndex(([fx, fz]) => fx === face[0] && fz === face[1]);
    const off = [px - cx - 0.5, pz - cz - 0.5].map((v) => Math.round(v * 1000) / 1000); // som ved lagring (core/object-tip.js)
    return { id: 'hoopstand', x: cx, z: cz, rot, off };
  });
  if (!hoops.length) return false;
  const next = [...level.objects, ...hoops];
  if (!hoops.every((o) => objectFits({ ...level, objects: next }, o, next))) return false;
  level.objects = next;
  return true;
}

/** Kurver på endeveggene, midt for banen (de gamle, bygde). */
function wallHoops(level, r) {
  const wide = r.x1 - r.x0 >= r.z1 - r.z0;
  const mid = wide ? middle(r.z0, r.z1 - 4) : middle(r.x0, r.x1 - 4);
  if (wide) {
    put(level, 'hoop', r.x0, mid, 3);
    put(level, 'hoop', r.x1, mid, 1);
  } else {
    put(level, 'hoop', mid, r.z0, 0);
    put(level, 'hoop', mid, r.z1, 2);
  }
}

/**
 * Resultattavla på en langvegg, helst den uten tribune (lavest gulv langs veggen), ellers på en endevegg: midt på, eller så nær
 * midten det er en hel vegg bak (ikke en dør eller et vindu).
 */
function scoreboard(level, r) {
  const wide = r.x1 - r.x0 >= r.z1 - r.z0;
  const sides = [
    { cells: (k) => [k, r.z0], rot: 0, a: r.x0, b: r.x1, long: wide },
    { cells: (k) => [k, r.z1], rot: 2, a: r.x0, b: r.x1, long: wide },
    { cells: (k) => [r.x0, k], rot: 3, a: r.z0, b: r.z1, long: !wide },
    { cells: (k) => [r.x1, k], rot: 1, a: r.z0, b: r.z1, long: !wide },
  ];
  const height = (s) => {
    let sum = 0;
    for (let k = s.a; k <= s.b; k++) { const [x, z] = s.cells(k); sum += level.floors[z * level.w + x]; }
    return sum / (s.b - s.a + 1);
  };
  sides.sort((p, q) => (q.long - p.long) || height(p) - height(q));
  for (const s of sides) {
    const mid = middle(s.a, s.b);
    for (let d = 0; d <= Math.min(8, (s.b - s.a) / 2); d++) {
      for (const k of d ? [mid - d, mid + d] : [mid]) if (put(level, 'scoreboard', ...s.cells(k), s.rot)) return;
    }
  }
}

/** Eksamensdagen: pultrader over hele gymsalen, hver med en stol bak, og et ur på veggen. */
function examRows(level, rand, r) {
  let n = 0;
  for (let z = r.z0 + 1; z <= r.z1 - 2 && n < MAX_DESKS; z += 2) {
    for (let x = r.x0 + 1; x <= r.x1 - 1 && n < MAX_DESKS; x += 2) {
      if (r.fronts.has(z * level.w + x) || !put(level, 'desk2', x, z, 0)) continue;
      put(level, 'plasticchair', x, z + 1, 2);
      n++;
    }
  }
  alongWalls(level, rand, edges(level, r, r.fronts), ['clock']);
}
