// Brevene i Noclip: hundre korte brev (letters-text-1.js og -2.js) som ligger igjen på gulvet i områdene. De er én
// historie og legges ut i rekkefølge – neste brev man ikke har plukket opp – så den henger sammen også over mange forsøk.
// De er sjeldne: omtrent hvert tredje område har ett, et stykke inn fra gangen man kom fra. Ren logikk.
import { TILE } from '../core/level.js';
import { objectFits, objectsAt } from '../core/objects.js';
import { reachableCells } from './tapes.js';
import { LETTERS_1 } from './letters-text-1.js';
import { LETTERS_2 } from './letters-text-2.js';

export const LETTERS = [...LETTERS_1, ...LETTERS_2];
export const LETTER = {
  ID: 'letter',
  CHANCE: 0.35, // sjansen for et brev i et område
  NEAR: [4, 12], // m fra der man kommer inn: like innenfor, rett etter at man er kommet inn i et nytt tema
  ROUTE: 6, // ruter: høyst så mye lenger blir veien gjennom området om man går innom brevet
  REACH: 1.4, // m: så nær man må stå for å plukke det opp (view3d/letters.js)
};

/** Avstanden i ruter fra (x, z) til hver rute man når (reach), eller −1. */
function steps(level, reach, x, z) {
  const out = new Int32Array(level.w * level.h).fill(-1);
  const start = z * level.w + x;
  if (!reach[start]) return out;
  out[start] = 0;
  const queue = [start];
  for (let k = 0; k < queue.length; k++) {
    const c = queue[k];
    const [cx, cz] = [c % level.w, Math.floor(c / level.w)];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [nx, nz] = [cx + dx, cz + dz];
      const j = nz * level.w + nx;
      if (nx < 0 || nz < 0 || nx >= level.w || nz >= level.h || !reach[j] || out[j] >= 0) continue;
      out[j] = out[c] + 1;
      queue.push(j);
    }
  }
  return out;
}

/** Rutene nær veien fra `from` til `to` (ROUTE ruter omvei), eller null når veien ikke finnes. */
function nearRoute(level, reach, from, to) {
  const a = steps(level, reach, Math.floor(from[0]), Math.floor(from[1]));
  const b = steps(level, reach, Math.floor(to[0]), Math.floor(to[1]));
  const best = a[Math.floor(to[1]) * level.w + Math.floor(to[0])];
  if (best < 0) return null;
  return (i) => a[i] >= 0 && b[i] >= 0 && a[i] + b[i] <= best + LETTER.ROUTE;
}

/**
 * Hvilket brev neste område får, eller null: det første man verken har plukket opp (picked, alle forsøk) eller som ligger
 * ute i dette forsøket (placed). Et brev man gikk forbi, kommer igjen senere, så historien ikke får hull. Det aller første
 * ligger alltid i det første området (first), så man oppdager at brevene finnes.
 */
export function nextLetter(rand, { picked, placed, first = false }) {
  let n = 0;
  while (n < LETTERS.length && (picked.has(n) || placed.has(n))) n++;
  if (n >= LETTERS.length) return null;
  if (first && picked.size === 0 && placed.size === 0) return n;
  return rand() < LETTER.CHANCE ? n : null;
}

/**
 * Legger brev nr. n (0 = det første) på gulvet: en rute man når til fots fra `from`, ikke i gangene ved kantene (margin
 * ruter), uten noe annet i ruten. Helst like innenfor (NEAR) og nær veien videre (til `to`, gangen ut) – i en avkrok
 * ingen går forbi, finner man dem aldri. Returnerer gjenstanden, eller null.
 */
export function placeLetter(level, rand, n, from, margin = 0, to = null) {
  const reach = reachableCells(level, Math.floor(from[0]), Math.floor(from[1]));
  const route = to && nearRoute(level, reach, from, to);
  const free = ([near, far], onRoute) => {
    const out = [];
    for (let z = 1; z < level.h - 1; z++) {
      for (let x = Math.max(1, margin); x < level.w - Math.max(1, margin); x++) {
        const i = z * level.w + x;
        if (!reach[i] || level.tiles[i] !== TILE.FLOOR || objectsAt(level, x, z).length || (onRoute && !route(i))) continue;
        const d = Math.hypot(x + 0.5 - from[0], z + 0.5 - from[1]);
        if (d >= near && d <= far) out.push([x, z]);
      }
    }
    return out;
  };
  const tries = [...(route ? [[LETTER.NEAR, true], [[0, Infinity], true]] : []), [LETTER.NEAR, false], [[0, Infinity], false]];
  for (const [range, onRoute] of tries) {
    const cells = free(range, onRoute);
    for (let k = 0; k < 30 && cells.length; k++) {
      const [x, z] = cells.splice(Math.floor(rand() * cells.length), 1)[0];
      const o = { id: LETTER.ID, x, z, rot: Math.floor(rand() * 4), n, off: [(rand() - 0.5) * 0.4, (rand() - 0.5) * 0.4] };
      if (!objectFits(level, o)) continue;
      level.objects = [...level.objects, o];
      return o;
    }
  }
  return null;
}

/** Teksten til brev nr. n (0 = det første). */
export const letterText = (n) => LETTERS[n] ?? '';

/** Brevene man har plukket opp, fra Noclip-rekorden (`loadRuns().noclip.letters`): en mengde med gyldige numre. */
export function pickedLetters(records) {
  const list = Array.isArray(records?.letters) ? records.letters : [];
  return new Set(list.filter((n) => Number.isInteger(n) && n >= 0 && n < LETTERS.length));
}

/** Rekorden med brev nr. n plukket opp (sortert liste, ingen dubletter). */
export function withLetter(records = {}, n) {
  return { ...records, letters: [...pickedLetters(records).add(n)].sort((a, b) => a - b) };
}
