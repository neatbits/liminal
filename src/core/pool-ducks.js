// Endene i Pool Day som en samling (view3d/pool-keep.js): 96 sorter – tolv farger i åtte mønstre (den vanlige gule uten mønster er
// ikke med), og den gylne. Endene i bassengene er samlingen; man kan ikke lage flere selv. En ny sort kommer hvert minutt man er i hallen (ekte tid, ikke klokka), og tavla teller
// ned til neste (world/pool-board.js). Rekkefølgen er stokket for hver spiller (seed), med den gylne et stykke ut. Fulle bassenger:
// 96 ender, alle forskjellige. Ren logikk.
import { mulberry32 } from './rng.js';

export const COLORS = Object.freeze([
  { id: 'classic', label: 'Classic', color: '#ffd23a' },
  { id: 'bubblegum', label: 'Bubblegum', color: '#ff7eb3' },
  { id: 'sky', label: 'Sky', color: '#58b8ff' },
  { id: 'pea', label: 'Pea', color: '#7fdc6a' },
  { id: 'tangerine', label: 'Tangerine', color: '#ff8f3d' },
  { id: 'lavender', label: 'Lavender', color: '#b691ff' },
  { id: 'snow', label: 'Snow', color: '#f6f3ea' },
  { id: 'cherry', label: 'Cherry', color: '#ff5050' },
  { id: 'lagoon', label: 'Lagoon', color: '#2fd0c2' },
  { id: 'peach', label: 'Peach', color: '#ffb38a' },
  { id: 'midnight', label: 'Midnight', color: '#3a3a42' },
  { id: 'cocoa', label: 'Cocoa', color: '#8a5a3c' },
]);

/** Mønstrene (pattern er nummeret i andas shader, world/ducks.js). Det første er ensfarget. */
export const PATTERNS = Object.freeze(['', 'Stripes', 'Dots', 'Two-tone', 'Belted', 'Spotted', 'Checks', 'Fade']);

const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
const toHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Den andre fargen i mønsteret: lys på mørke ender, mørk på lyse. */
export function secondColor(color) {
  const c = hex(color);
  const light = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  return toHex(light > 0.72 ? mix(c, hex('#3a3a42'), 0.62) : mix(c, [1, 1, 1], 0.72));
}

const kind = (c, p) => ({ id: p ? `${c.id}-${PATTERNS[p].toLowerCase()}` : c.id, label: p ? `${c.label} ${PATTERNS[p]}` : c.label, color: c.color, second: secondColor(c.color), pattern: p });

/** Den vanlige gule anda: ikke en del av samlingen (andre steder enn Pool Day, world/ducks.js). */
export const PLAIN = Object.freeze(kind(COLORS[0], 0));

/** Sortene: alle farger i alle mønstre utenom den vanlige, og den gylne (rare). 96 til sammen. */
export const KINDS = Object.freeze([
  ...COLORS.flatMap((c) => PATTERNS.map((_, p) => kind(c, p))).filter((k) => k.id !== PLAIN.id),
  { id: 'golden', label: 'Golden', color: '#f2c23a', second: '#fff2b0', pattern: 0, rare: true },
]);

/** EVERY: sekunder i hallen mellom to nye. START: så mange man har fra første besøk. GOLD_AFTER: den gylne kommer ikke før så mange. */
export const COLLECTION = Object.freeze({ EVERY: 60, START: 2, GOLD_AFTER: 40 });

export const kindById = (id) => KINDS.find((k) => k.id === id) ?? null;

/** Rekkefølgen sortene kommer i for frøet seed: stokket, med den gylne et stykke ut (aldri blant de første GOLD_AFTER). */
export function kindOrder(seed) {
  const rand = mulberry32(seed >>> 0);
  const ids = KINDS.map((k) => k.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const g = ids.indexOf('golden');
  if (g < COLLECTION.GOLD_AFTER) {
    const to = COLLECTION.GOLD_AFTER + Math.floor(rand() * (ids.length - COLLECTION.GOLD_AFTER));
    [ids[g], ids[to]] = [ids[to], ids[g]];
  }
  return ids;
}

/** Den neste sorten som kommer (eller null når man har alle). */
export function nextKind(owned, seed) {
  const id = kindOrder(seed).find((k) => !owned.includes(k));
  return id ? kindById(id) : null;
}

/** Sekunder til neste and: presence er sekunder i hallen til sammen, last da forrige kom. */
export function untilNext(presence, last) {
  return Math.max(0, COLLECTION.EVERY - (presence - last));
}

/** Sorten som kommer nå (det har gått EVERY sekunder siden forrige), eller null. */
export function kindDue(owned, seed, presence, last) {
  return untilNext(presence, last) <= 0 ? nextKind(owned, seed) : null;
}

/** Sorten til and nr. i: endene i bassengene er samlingen, i den rekkefølgen de kom (kinds). Ellers den vanlige gule. */
export function kindFor(i, kinds = []) {
  return (kinds[i] && kindById(kinds[i])) || PLAIN;
}

/**
 * Personlighetene (world/duck-traits.js): noen sorter gjør det på sin måte. trait: night (bare fram om natten), hide (under sklien i det
 * store bassenget), against (mot strømmen: aldri til sklien eller båndet), follow (etter den som svømmer i samme basseng). note: det som
 * står når den kommer.
 */
export const TRAITS = Object.freeze({
  midnight: { trait: 'night', note: 'it only comes out at night' },
  'lavender-fade': { trait: 'hide', note: 'it likes it under the slide' },
  'cherry-stripes': { trait: 'against', note: 'it swims against the current' },
  sky: { trait: 'follow', note: 'it follows swimmers' },
});

/** Personligheten til sorten id ('night', 'hide', 'against', 'follow'), eller null. */
export const traitOf = (id) => TRAITS[id]?.trait ?? null;
