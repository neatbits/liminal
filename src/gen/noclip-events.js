// Hendelser i nivåene i Noclip: små øyeblikk som gjør at nivåene ikke bare er steder, men noe som skjer – aldri skumle hver for seg,
// og aldri nødvendige for å komme videre. Hvilke nivåer som får hva, er fast (som resten av planen, gen/noclip-levels.js), så alle
// opplever det samme:
//   distant  én lyd langt borte, fra et fast sted, når man er halvveis (en heisklokke, en høyttaler, en dør som går igjen …)
//   radio    en gammel radio som spiller en vals et sted i nivået (audio/radio.js); man hører den gjennom veggene før man finner den
//   brownout lyset dupper og stotrer et par sekunder når man er et stykke inn, og kommer tilbake (ikke et strømbrudd)
//   echo     fottrinnene gjentas like etter, svakere – som om noen går i takt et stykke bak
// Tingene legges inn i området av makeZone (gen/zones.js, eget frø, så nivået ellers er uendret); view3d/noclip-events.js spiller
// dem av. Stemningen man valgte, gjelder: de dystre bare når nivåets stemning er slik (moods). Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { OBJECTS, objectFits, objectsAt } from '../core/objects.js';
import { getTheme } from '../core/themes.js';
import { mulberry32 } from '../core/rng.js';
import { NOCLIP_LEVELS, LAST_LEVEL } from './noclip-levels.js';
import { PHONE_LEVELS } from './noclip-things.js';
import { reachableCells } from './tapes.js';

/** from: første nivå; moods: bare når nivåets stemning (gen/noclip.js noclipMood) er en av disse. */
export const EVENTS = {
  distant: { from: 6 },
  radio: { from: 7 },
  brownout: { from: 9, moods: ['liminal', 'abandoned', 'uncanny'] },
  echo: { from: 16, moods: ['abandoned', 'uncanny'] },
};
const ORDER = ['distant', 'radio', 'brownout', 'echo'];
export const EVENT_SHARE = 0.6; // omtrent så mange av nivåene får en hendelse
export const EVENT_SEED = 0xe7e7;
/** Lydene langt borte, etter tur (audio/eerie.js). Lyder som hører hjemme i et hvilket som helst bygg. */
export const DISTANT_SOUNDS = ['liftding', 'announce', 'doorclose', 'trolley', 'typing', 'keys'];
/** Hvor langt inn (andel av bredden) lyset dupper og lyden langt borte kommer. */
export const TRIGGER = { brownout: 0.42, distant: 0.5 };

/** Planen: nivå → { kind, sound? }. Hver kind etter tur, aldri den samme to ganger etter hverandre, ikke i landskapet. */
function planEvents() {
  const rand = mulberry32(EVENT_SEED);
  const plan = {};
  let turn = 0;
  let last = null;
  let sounds = 0;
  for (const { depth, theme } of NOCLIP_LEVELS) {
    const roll = rand(); // ett tall per nivå, så planen for de andre ikke flytter seg om ett nivå endres
    if (depth >= LAST_LEVEL || roll > EVENT_SHARE || getTheme(theme).outdoor) continue;
    for (let k = 0; k < ORDER.length; k++) {
      const kind = ORDER[(turn + k) % ORDER.length];
      // Telefonen ringer allerede i noen nivåer (gen/noclip-things.js): der spiller ingen radio.
      if (EVENTS[kind].from > depth || kind === last || (kind === 'radio' && PHONE_LEVELS.includes(depth))) continue;
      plan[depth] = kind === 'distant' ? { kind, sound: DISTANT_SOUNDS[sounds++ % DISTANT_SOUNDS.length] } : { kind };
      turn += k + 1;
      last = kind;
      break;
    }
  }
  return plan;
}

export const EVENT_PLAN = planEvents();

/** Hendelsen på nivå depth, med stemningen nivået får (gen/noclip.js noclipMood), eller null. */
export function noclipEvent(depth, mood = null) {
  const event = EVENT_PLAN[depth] ?? null;
  if (!event || (mood && EVENTS[event.kind].moods && !EVENTS[event.kind].moods.includes(mood))) return null;
  return event;
}

/** Rutene man når fra start ([x, z]), mellom gangene (lo ≤ x ≤ hi). */
function reachable(level, start, lo, hi) {
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const out = [];
  for (let i = 0; i < reach.length; i++) {
    const x = i % level.w;
    if (reach[i] && x >= lo && x <= hi && level.tiles[i] === TILE.FLOOR) out.push([x, Math.floor(i / level.w)]);
  }
  return out;
}

// Veggen bak → retningen forsiden får (core/object-pose.js: rot 0–3 er sør, vest, nord, øst).
const BACKS = [[[0, -1], 0], [[1, 0], 1], [[0, 1], 2], [[-1, 0], 3]];

/**
 * Radioen et stykke inn i nivået (rundt 60 % av bredden), på et bord eller en pult man når, ellers på gulvet inntil en vegg med
 * forsiden ut i rommet. Returnerer den, eller null.
 */
export function placeRadio(level, start, [lo, hi]) {
  const cells = reachable(level, start, lo, hi);
  const target = [lo + (hi - lo) * 0.6, level.h / 2];
  const near = (a, b) => Math.hypot(a[0] - target[0], a[1] - target[1]) - Math.hypot(b[0] - target[0], b[1] - target[1]);
  const ok = new Set(cells.map(([x, z]) => z * level.w + x));
  const surfaces = level.objects.filter((o) => OBJECTS[o.id]?.surface && ok.has(o.z * level.w + o.x) && objectsAt(level, o.x, o.z).length === 1);
  const tries = [
    ...surfaces.sort((a, b) => near([a.x, a.z], [b.x, b.z])).map((s) => ({ id: 'radio', x: s.x, z: s.z, rot: s.rot })),
    ...cells.sort(near).flatMap(([x, z]) => {
      if (objectsAt(level, x, z).length) return [];
      const back = BACKS.find(([[dx, dz]]) => getTile(level, x + dx, z + dz) === TILE.WALL);
      return back ? [{ id: 'radio', x, z, rot: back[1] }] : [];
    }),
  ];
  const radio = tries.find((o) => objectFits(level, o, [...level.objects, o])) ?? null;
  if (radio) level.objects = [...level.objects, radio];
  return radio;
}

/** Stedet lyden langt borte kommer fra: den ruten man når som ligger lengst fra inngangen. */
export function distantSpot(level, start, [lo, hi]) {
  let best = null;
  let far = -1;
  for (const [x, z] of reachable(level, start, lo, hi)) {
    const d = Math.hypot(x - start[0], z - start[1]);
    if (d > far) [best, far] = [[x + 0.5, z + 0.5], d];
  }
  return best;
}

/**
 * Legger hendelsen for nivå depth inn i området (fra makeZone): radioen, stedet lyden kommer fra og hvor langt inn det skjer.
 * level.event = { kind, sound?, at?, x? } (x: hvor langt inn, i ruter; view3d/noclip-events.js). inside: [lo, hi] kolonnene
 * mellom gangene. Returnerer hendelsen, eller null.
 */
export function placeEvent(level, depth, start, inside) {
  const plan = EVENT_PLAN[depth];
  if (!plan) return null;
  const event = { ...plan };
  if (TRIGGER[plan.kind]) event.x = Math.round(inside[0] + (inside[1] - inside[0]) * TRIGGER[plan.kind]);
  if (plan.kind === 'radio' && !placeRadio(level, start, inside)) return null;
  if (plan.kind === 'distant' && !(event.at = distantSpot(level, start, inside))) return null;
  level.event = event;
  return event;
}
