// Hendelser i nivåene i Noclip: små øyeblikk som gjør at nivåene ikke bare er steder, men noe som skjer – aldri skumle hver for seg,
// og aldri nødvendige for å komme videre. Hvilke nivåer som får hva, er fast (som resten av planen, gen/noclip-levels.js), så alle
// opplever det samme:
//   distant  én lyd langt borte, fra et fast sted, når man er halvveis (en heisklokke, en høyttaler, en dør som går igjen …)
//   radio    en gammel radio som spiller en vals et sted i nivået (audio/radio.js); man hører den gjennom veggene før man finner den
//   muffled  dempet lyd som om noe spiller bak en vegg (heismusikk, bassengskvulp, spilledåse, klokkespill)
//   duck     én enslig, tørr gummiand på et tørt gulv – malplassert fra Pool Day (E gir et lite pip)
//   brownout lyset dupper og stotrer et par sekunder når man er et stykke inn, og kommer tilbake (ikke et strømbrudd)
//   wave     lysrørene puster rolig ned og opp to ganger i en sakte bølge bortover nivået
//   close    en åpen innerdør glir stille igjen når man nærmer seg (eller en dør som smetter igjen litt lenger inne)
//   echo       fottrinnene gjentas like etter, svakere – som om noen går i takt et stykke bak
//   broadcast  et enslig CRT-TV som står på med en kort, merkelig testmelding (E leser skjermen)
//   lightsOff  en hel rekke lysrør slukker stille med ett klikk når man er halvveis, og blir av resten av rommet
//   silhouette Den Høye står urørlig langt borte i enden av rommet – og er borte når man har sett ham og ser bort (vanish)
// Tingene legges inn i området av makeZone (gen/zones.js, eget frø, så nivået ellers er uendret); view3d/noclip-events.js spiller
// dem av. Stemningen man valgte, gjelder: de dystre bare når nivåets stemning er slik (moods). Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { voidCell } from '../core/sky-cells.js';
import { DOOR, doorInfo, setDoor } from '../core/doors.js';
import { OBJECTS, objectFits, objectsAt } from '../core/objects.js';
import { getTheme } from '../core/themes.js';
import { mulberry32 } from '../core/rng.js';
import { NOCLIP_LEVELS, LAST_LEVEL } from './noclip-levels.js';
import { PHONE_LEVELS } from './noclip-things.js';
import { reachableCells } from './tapes.js';

/** from: første nivå; moods: bare når nivåets stemning (gen/noclip.js noclipMood) er en av disse. */
export const EVENTS = {
  distant: { from: 6 },
  muffled: { from: 6 },
  radio: { from: 7 },
  duck: { from: 8 },
  broadcast: { from: 8 },
  brownout: { from: 9, moods: ['liminal', 'abandoned', 'uncanny'] },
  wave: { from: 10, moods: ['liminal', 'abandoned', 'uncanny'] },
  lightsOff: { from: 11, moods: ['liminal', 'abandoned', 'uncanny'] },
  close: { from: 12, moods: ['liminal', 'abandoned', 'uncanny'] },
  echo: { from: 16, moods: ['abandoned', 'uncanny'] },
  silhouette: { from: 21, moods: ['uncanny'] },
  shadowSteps: { from: 10, moods: ['liminal', 'abandoned', 'uncanny'] },
  pipeKnock: { from: 8 },
};
const ORDER = ['distant', 'muffled', 'radio', 'duck', 'broadcast', 'pipeKnock', 'silhouette', 'brownout', 'wave', 'lightsOff', 'shadowSteps', 'close', 'echo'];
export const EVENT_SHARE = 1; // alle innendørs nivåer fra nivå 6 får en hendelse
export const EVENT_SEED = 0xe7e7;
/** Korte, merkelige TV-meldinger for `broadcast`-hendelsen (vises på HUD når man ser på / bruker TV-en). */
export const BROADCAST_LINES = [
  'PLEASE STAND BY · NO SIGNAL',
  'ATTENTION SHOPPERS · THE STORE CLOSES IN FIVE MINUTES',
  'CHANNEL 0 · DO NOT ADJUST YOUR SET',
  'RECORDING · SP · 03:14:09',
  'WE WILL RETURN SHORTLY',
  'FLOOR 0 · PLEASE KEEP MOVING',
];
/** Lydene langt borte, etter tur (audio/eerie.js). Lyder som hører hjemme i et hvilket som helst bygg. */
export const DISTANT_SOUNDS = ['liftding', 'announce', 'doorclose', 'trolley', 'typing', 'keys'];
/** Dempede lyder bak veggen (audio/eerie.js): høres ut som et annet rom bakenfor. */
export const MUFFLED_SOUNDS = ['muzak', 'splash', 'musicbox', 'chime'];
/** Hvor langt inn (andel av bredden) hendelsen utløses. */
export const TRIGGER = { brownout: 0.42, distant: 0.5, muffled: 0.46, wave: 0.38, close: 0.48, lightsOff: 0.45, pipeKnock: 0.48 };

/** Planen: nivå → { kind, sound? }. Hver kind etter tur, aldri den samme to ganger etter hverandre, ikke i landskapet. */
function planEvents() {
  const rand = mulberry32(EVENT_SEED);
  const plan = {};
  let turn = 0;
  let last = null;
  let sounds = 0;
  let muffled = 0;
  let broadcasts = 0;
  for (const { depth, theme } of NOCLIP_LEVELS) {
    const roll = rand(); // ett tall per nivå, så planen for de andre ikke flytter seg om ett nivå endres
    if (depth >= LAST_LEVEL || roll > EVENT_SHARE || getTheme(theme).outdoor) continue;
    for (let k = 0; k < ORDER.length; k++) {
      const kind = ORDER[(turn + k) % ORDER.length];
      // Telefonen ringer allerede i noen nivåer (gen/noclip-things.js): der spiller ingen radio. Gummianden bare på tørt sted.
      if (EVENTS[kind].from > depth || kind === last || (kind === 'radio' && PHONE_LEVELS.includes(depth))) continue;
      if (kind === 'duck' && (theme === 'pool' || theme === 'cistern')) continue;
      plan[depth] = kind === 'distant' ? { kind, sound: DISTANT_SOUNDS[sounds++ % DISTANT_SOUNDS.length] }
        : kind === 'muffled' ? { kind, sound: MUFFLED_SOUNDS[muffled++ % MUFFLED_SOUNDS.length] }
          : kind === 'broadcast' ? { kind, text: BROADCAST_LINES[broadcasts++ % BROADCAST_LINES.length] }
            : { kind };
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

/** En enslig gummiand midt på et tørt gulv (rundt 55 % inn), malplassert fra Pool Day. Returnerer den, eller null. */
export function placeDuck(level, start, [lo, hi]) {
  const cells = reachable(level, start, lo, hi);
  const target = [lo + (hi - lo) * 0.55, level.h / 2];
  const near = (a, b) => Math.hypot(a[0] - target[0], a[1] - target[1]) - Math.hypot(b[0] - target[0], b[1] - target[1]);
  for (const [x, z] of cells.sort(near)) {
    if (objectsAt(level, x, z).length) continue;
    const duck = { id: 'dryduck', x, z, rot: (x + z) % 4, wrongDuck: true };
    if (objectFits(level, duck, [...level.objects, duck])) {
      level.objects = [...level.objects, duck];
      return duck;
    }
  }
  return null;
}

/** En innerdør man når et stykke inn i nivået, satt på gløtt (DOOR.OPEN) så den kan gli igjen når man nærmer seg. */
function pickClosingDoor(level, start, [lo, hi]) {
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const locked = new Set([...(level.locks ?? []), ...(level.gate ? [level.gate.door] : [])]);
  const targetX = lo + (hi - lo) * 0.55;
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < level.tiles.length; i++) {
    if (level.tiles[i] !== TILE.DOOR || locked.has(i)) continue;
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    if (x <= lo + 2 || x >= hi - 2 || !reach[i]) continue;
    const info = doorInfo(level, x, z);
    if (!info || info.oneSided) continue;
    const d = Math.abs(x - targetX) + Math.abs(z - level.h / 2) * 0.4;
    if (d < bestD) [best, bestD] = [i, d];
  }
  if (best !== null) setDoor(level, best % level.w, Math.floor(best / level.w), DOOR.OPEN);
  return best;
}

/** Et enslig CRT-TV rundt 55 % inn i nivået med en merkelig testmelding (`broadcast: true`). */
export function placeBroadcast(level, start, [lo, hi], text) {
  const cells = reachable(level, start, lo, hi);
  const target = [lo + (hi - lo) * 0.55, level.h / 2];
  const near = (a, b) => Math.hypot(a[0] - target[0], a[1] - target[1]) - Math.hypot(b[0] - target[0], b[1] - target[1]);
  const ok = new Set(cells.map(([x, z]) => z * level.w + x));
  const surfaces = level.objects.filter((o) => OBJECTS[o.id]?.surface && ok.has(o.z * level.w + o.x) && objectsAt(level, o.x, o.z).length === 1);
  const tries = [
    ...surfaces.sort((a, b) => near([a.x, a.z], [b.x, b.z])).map((s) => ({ id: 'tv', x: s.x, z: s.z, rot: s.rot, broadcast: text })),
    ...cells.sort(near).flatMap(([x, z]) => {
      if (objectsAt(level, x, z).length) return [];
      const back = BACKS.find(([[dx, dz]]) => getTile(level, x + dx, z + dz) === TILE.WALL);
      return back ? [{ id: 'tv', x, z, rot: back[1], broadcast: text }] : [];
    }),
  ];
  const tv = tries.find((o) => objectFits(level, o, [...level.objects, o])) ?? null;
  if (tv) level.objects = [...level.objects, tv];
  return tv;
}

/** Den Høye langt borte (helst utilgjengelig) med `vanish: true`, så spilleren aldri kan gå bort til ham. */
export function placeSilhouette(level, start, [lo, hi]) {
  if (level.objects.some((o) => o.id === 'tallone')) return true;
  const reachMask = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const unreachable = [];
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = lo + 4; x < hi - 2; x++) {
      const i = z * level.w + x;
      if (!reachMask[i] && level.tiles[i] === TILE.FLOOR && !voidCell(level, i)) unreachable.push([x, z]);
    }
  }
  const far = (a, b) => Math.hypot(b[0] - start[0], b[1] - start[1]) - Math.hypot(a[0] - start[0], a[1] - start[1]);
  const pool = [...unreachable.sort(far), ...reachable(level, start, lo + 8, hi - 2).sort(far)];
  for (const [x, z] of pool) {
    if (objectsAt(level, x, z).length) continue;
    const figure = { id: 'tallone', x, z, rot: 1, vanish: true };
    if (objectFits(level, figure, [...level.objects, figure])) {
      level.objects = [...level.objects, figure];
      return figure;
    }
  }
  return null;
}

/**
 * Legger hendelsen for nivå depth inn i området (fra makeZone): radioen, gummianden, TV-meldingen, silhuetten, døren som glir igjen,
 * lyden langt borte / bak veggen, eller lyshendelsene. Uten tilfeldige tall.
 * level.event = { kind, sound?, text?, at?, x?, door? } (view3d/noclip-events.js). inside: [lo, hi] kolonnene mellom gangene.
 */
export function placeEvent(level, depth, start, inside) {
  const plan = EVENT_PLAN[depth];
  if (!plan) return null;
  const event = { ...plan };
  if (TRIGGER[plan.kind]) event.x = Math.round(inside[0] + (inside[1] - inside[0]) * TRIGGER[plan.kind]);
  if (plan.kind === 'radio' && !placeRadio(level, start, inside)) return null;
  if (plan.kind === 'duck' && !placeDuck(level, start, inside)) return null;
  if (plan.kind === 'broadcast' && !placeBroadcast(level, start, inside, plan.text)) return null;
  if (plan.kind === 'silhouette' && !placeSilhouette(level, start, inside)) return null;
  if ((plan.kind === 'distant' || plan.kind === 'muffled' || plan.kind === 'pipeKnock') && !(event.at = distantSpot(level, start, inside))) return null;
  if (plan.kind === 'pipeKnock') event.sound = depth % 2 === 0 ? 'knocks' : 'phone';
  if (plan.kind === 'close') {
    const door = pickClosingDoor(level, start, inside);
    if (door !== null) event.door = door;
    else event.at = distantSpot(level, start, inside);
  }
  level.event = event;
  return event;
}
