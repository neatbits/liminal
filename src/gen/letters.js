// Brevene i Noclip: hundre korte brev (letters-text-1.js og -2.js) som Ellis har stiftet opp, én lapp ved inngangen til
// hvert nivå – på veggen i gangen man kommer inn gjennom, i øyehøyde, så man går rett forbi den. De er én historie, og brev
// nr. n henger alltid på nivå n (gen/noclip-levels.js), så historien følger veien. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { objectFits, objectsAt } from '../core/objects.js';
import { LETTERS_1 } from './letters-text-1.js';
import { LETTERS_2 } from './letters-text-2.js';
import { translatedLetter } from './letters-lang/index.js';

export const LETTERS = [...LETTERS_1, ...LETTERS_2];
export const LETTER = {
  ID: 'letter',
  REACH: 1.9, // m: så nær man må stå for å ta den ned (view3d/letters.js); fra midt i gangen når man veggen
  SEARCH: 400, // ruter man leter gjennom etter en vegg i det første området (uten gang inn)
};

const FACE = [[0, 1], [-1, 0], [0, -1], [1, 0]]; // forsiden for rot 0–3 (FACING i core/object-pose.js); veggen er bak

/** Den første av plassene [x, z, rot] der lappen får plass: gulv foran, vanlig vegg bak (ikke vindu), ingenting i ruten. */
function pinFirst(level, n, spots) {
  for (const [x, z, rot] of spots) {
    const [bx, bz] = [x - FACE[rot][0], z - FACE[rot][1]];
    if (getTile(level, x, z) !== TILE.FLOOR || getTile(level, bx, bz) !== TILE.WALL || level.meta[bz * level.w + bx] || objectsAt(level, x, z).length) continue;
    const o = { id: LETTER.ID, x, z, rot, n };
    if (!objectFits(level, o, [...level.objects, o])) continue;
    level.objects = [...level.objects, o];
    return o;
  }
  return null;
}

/**
 * Stifter brev nr. n (0 = det første) opp ved inngangen. entry: { row, rows, x0, x1 } – gangen inn (rad `row`, `rows` rader
 * bred) mellom kolonnene x0 og x1: lappen henger på nordveggen nærmest åpningen inn i området, ellers sørveggen. Uten gang
 * inn (det første området): på den nærmeste veggen fra `from`, der man står. Returnerer gjenstanden, eller null.
 */
export function pinLetter(level, n, { entry = null, from = null } = {}) {
  const spots = [];
  if (entry) {
    for (let x = entry.x1; x >= entry.x0; x--) spots.push([x, entry.row, 0], [x, entry.row + entry.rows - 1, 2]);
  } else if (from) {
    // Bredde først fra der man står: rutene med vegg ved siden av, de nærmeste først.
    const start = [Math.floor(from[0]), Math.floor(from[1])];
    const seen = new Set([start.join()]);
    const queue = [start];
    for (let k = 0; k < queue.length && k < LETTER.SEARCH; k++) {
      const [x, z] = queue[k];
      if (getTile(level, x, z) !== TILE.FLOOR) continue;
      FACE.forEach(([fx, fz], rot) => { if (getTile(level, x - fx, z - fz) === TILE.WALL) spots.push([x, z, rot]); });
      for (const [dx, dz] of FACE) {
        const key = `${x + dx},${z + dz}`;
        if (!seen.has(key)) { seen.add(key); queue.push([x + dx, z + dz]); }
      }
    }
  }
  return pinFirst(level, n, spots);
}

/** Teksten til brev nr. n (0 = det første) på aktivt språk (core/i18n.js). */
export const letterText = (n, lang) => translatedLetter(n, lang) ?? LETTERS[n] ?? '';

/** Brevene man har plukket opp, fra Noclip-rekorden (`loadRuns().noclip.letters`): en mengde med gyldige numre. */
export function pickedLetters(records) {
  const list = Array.isArray(records?.letters) ? records.letters : [];
  return new Set(list.filter((n) => Number.isInteger(n) && n >= 0 && n < LETTERS.length));
}

/** Rekorden med brev nr. n plukket opp (sortert liste, ingen dubletter). */
export function withLetter(records = {}, n) {
  return { ...records, letters: [...pickedLetters(records).add(n)].sort((a, b) => a - b) };
}
