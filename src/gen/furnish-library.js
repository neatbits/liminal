// Møbler etter rommets funksjon i biblioteket (gen/library-layouts.js, se gen/furnish-rooms.js): hyllerader på tvers av en bred
// midtgang i salene, med lenestoler her og der og hyller langs veggene; lange lesebord med lamper og stoler i lesesalene; hyllene
// tett i tett i magasinet; og hyller langs gangen mellom lesesalene. Ren logikk.
import { objectFits } from '../core/objects.js';
import { put } from './furnish-sets.js';
import { edges, alongWalls, shuffled } from './room-tools.js';

export const SHELVING = {
  UNIT: 3, // ruter en hyllereol (librarystack) er lang
  PITCH: 3, // ruter mellom radene i salene (reolen og to ruter gang)
  TIGHT: 2, // i magasinet (reolen og én rute gang)
  AISLE: 1, // halve bredden på midtgangen (ruter på hver side av midten)
  WALL: 2, // ruter fri langs veggene i enden av radene
  CHAIR: 0.25, // sjansen for en lenestol ved enden av en rad
  BUDGET: 200, // reoler i hele bygget: rommet holdes godt under MAX_OBJECTS (core/objects.js), og store nivåer bygges raskt
};

const stackCount = (level) => level.objects.reduce((n, o) => n + (o.id === 'librarystack' ? 1 : 0), 0);

const wideOf = (r) => r.x1 - r.x0 >= r.z1 - r.z0;

/**
 * Rammen langs rommet: a langs rommets retning (r.along: salene, mot åpningen til neste sal, som midtgangen på bildet; ellers den
 * lengste siden), b på tvers; at(a, b) → [x, z]; across: reolen på tvers (lengden langs b).
 */
function axes(r) {
  const wide = r.along ? r.along[0] !== 0 : wideOf(r);
  return {
    a0: wide ? r.x0 : r.z0, a1: wide ? r.x1 : r.z1, b0: wide ? r.z0 : r.x0, b1: wide ? r.z1 : r.x1,
    at: (a, b) => (wide ? [a, b] : [b, a]),
    across: wide ? 1 : 0, // reolen med lengden på tvers
    toward: (s) => (wide ? (s > 0 ? 0 : 2) : (s > 0 ? 3 : 1)), // vendt mot +b (s > 0) eller −b
  };
}

/** En rad reoler langs b fra b fra og utover (step ±1), til den når grensen; hopper over der den ikke får plass. */
function row(level, r, ax, a, from, to, step) {
  let n = 0;
  if (stackCount(level) >= SHELVING.BUDGET) return 0;
  for (let b = from; step > 0 ? b + 1 <= to : b - 1 >= to; b += step * SHELVING.UNIT) {
    const [x, z] = ax.at(a, b);
    if ([-1, 0, 1].some((k) => r.fronts.has(ax.at(a, b + k)[1] * level.w + ax.at(a, b + k)[0]))) continue;
    if (put(level, 'librarystack', x, z, ax.across)) n++;
  }
  return n;
}

/** Salen: rader av reoler på tvers av en bred midtgang, lenestoler ved endene, hyller langs veggene. */
function stacks(level, rand, r) {
  const ax = axes(r);
  const mid = Math.floor((ax.b0 + ax.b1) / 2);
  const edge = SHELVING.AISLE + 2; // midten av den første reolen fra midtgangen
  for (let a = ax.a0 + 2; a <= ax.a1 - 2; a += SHELVING.PITCH) {
    row(level, r, ax, a, mid + edge, ax.b1 - SHELVING.WALL, 1);
    row(level, r, ax, a, mid - edge, ax.b0 + SHELVING.WALL, -1);
    // En lenestol i gangen ved enden av raden, vendt mot midtgangen.
    for (const s of [-1, 1]) {
      if (rand() >= SHELVING.CHAIR) continue;
      const [x, z] = ax.at(a + 1, mid + s * (SHELVING.AISLE + 1));
      put(level, 'libraryarmchair', x, z, ax.toward(-s));
    }
  }
  const walls = shuffled(rand, edges(level, r, r.fronts));
  alongWalls(level, rand, walls, [...Array(Math.min(10, Math.floor(walls.length / 6))).fill('librarybookcase'), 'clock', 'exitsign']);
}

/** Lesesalen: lange lesebord med en bankierlampe og stoler på begge sider, bokskap og et glasskap langs veggene. */
function reading(level, rand, r) {
  const ax = axes(r);
  const along = ax.across ? 0 : 1; // bordene med lengden langs a
  for (let b = ax.b0 + 2; b <= ax.b1 - 2; b += 4) {
    for (let a = ax.a0 + 2; a <= ax.a1 - 2; a += 3) {
      const [x, z] = ax.at(a, b);
      if (r.fronts.has(z * level.w + x) || !put(level, 'librarytable', x, z, along)) continue;
      if (rand() < 0.75) put(level, 'bankerslamp', x, z, along);
      for (const s of [-1, 1]) {
        for (const k of [-0.55, 0.55]) {
          if (rand() < 0.2) continue;
          const [cx, cz] = ax.at(a, b + s);
          const off = ax.across ? [k, 0] : [0, k]; // to stoler langs bordet (across: a langs x)
          const chair = { id: 'librarychair', x: cx, z: cz, rot: ax.toward(-s), off };
          const next = [...level.objects, chair];
          if (objectFits({ ...level, objects: next }, chair, next)) level.objects = next;
        }
      }
    }
  }
  const walls = edges(level, r, r.fronts);
  alongWalls(level, rand, walls, [...(rand() < 0.4 ? ['librarycabinet'] : []), 'librarybookcase', 'librarybookcase', 'librarybookcase', 'clock', 'pottedplant']);
}
/** Magasinet: reolene tett i tett, med en gang langs veggene og en på tvers midt i. */
function closedstacks(level, rand, r) {
  const ax = axes(r);
  const mid = Math.floor((ax.b0 + ax.b1) / 2);
  for (let a = ax.a0 + 1; a <= ax.a1 - 1; a += SHELVING.TIGHT) {
    row(level, r, ax, a, mid + 2, ax.b1 - 1, 1);
    row(level, r, ax, a, mid - 2, ax.b0 + 1, -1);
  }
  alongWalls(level, rand, edges(level, r, r.fronts), ['fusebox', 'extinguisher']);
}

/** Gangen mellom lesesalene: hyller langs veggene, med plass imellom. */
function bookhall(level, rand, r) {
  const spots = edges(level, r, r.fronts).filter(([x, z]) => (x + z) % 3 === 0);
  alongWalls(level, rand, spots, [...Array(Math.min(12, spots.length)).fill('librarybookcase'), 'clock']);
}

export const LIBRARY_ROOMS = { stacks, reading, closedstacks, bookhall };
