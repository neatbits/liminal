// Små ting å gjøre i Noclip, aldri nødvendige for å komme videre: en telefon som ringer når man nærmer seg (E svarer: bare sus og noe
// langt borte), og en låst dør med nøkkelen et annet sted i nivået. Hvilke nivåer som får dem, er fast (som resten av planen):
// tema der det finnes pulter og dører, med god avstand. Den låste døren står aldri på veien videre, og bak den er et rom med en
// stol vendt mot veggen. view3d/noclip-things.js styrer det i gåmodus. Ren logikk.
import { TILE, LIGHT, getTile } from '../core/level.js';
import { OBJECTS, objectFits, objectsAt } from '../core/objects.js';
import { doorInfo, DOOR } from '../core/doors.js';
import { NOCLIP_LEVELS } from './noclip-levels.js';
import { reachableCells } from './tapes.js';
import { SEAM } from './zone-corridor.js';

export const THINGS = {
  PHONE_THEMES: ['office', 'hotel', 'school', 'ward', 'airport', 'basement'],
  LOCK_THEMES: ['hotel', 'school', 'ward', 'basement'], // ekte rom bak dørene (kontorene er mest åpne landskap)
  OPEN: ['nightingale', 'scene-tallhall'], // planløsninger uten rom bak dører (sengeposten på 41, den høye salen på 45): ingen låst dør der
  FROM: 8, // de første nivåene er rolige
  GAP: 10, // minst så mange nivåer mellom to av samme slag
  KEY_NEAR: [6, 30], // m fra døren nøkkelen ligger
  ROOM: [4, 200], // ruter bak døren: et rom, ikke resten av nivået
};

/** Nivåene (dybde) som får noe av slaget: temaene, fra FROM, med GAP imellom, og ikke på et nivå `other` har. */
function pick(themes, offset, other = new Set(), skip = []) {
  const out = [];
  for (const l of NOCLIP_LEVELS) {
    if (l.depth < THINGS.FROM + offset || other.has(l.depth) || !themes.includes(l.theme) || skip.includes(l.layout)) continue;
    if (!out.length || l.depth - out.at(-1) >= THINGS.GAP) out.push(l.depth);
  }
  return out;
}

export const LOCK_LEVELS = pick(THINGS.LOCK_THEMES, 4, new Set(), THINGS.OPEN);
export const PHONE_LEVELS = pick(THINGS.PHONE_THEMES, 0, new Set(LOCK_LEVELS));

const count = (mask) => mask.reduce((n, v) => n + v, 0);

/** Telefonen oppå en pult eller et bord man når, nærmest midt i nivået. Returnerer den ({ id: 'deskphone', ring }), eller null. */
export function placePhone(level, start) {
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const mid = [level.w / 2, level.h / 2];
  // Hold avstand til andre interaktive objekter (plaketter, brev, kassetter, brytere) så E-promptene ikke konkurrerer.
  const crowded = (x, z) => level.objects.some((o) => (o.cityArchive || o.gate || o.moment || o.id === 'letter' || o.id === 'tape') && Math.hypot(o.x - x, o.z - z) < 4);
  const surfaces = level.objects
    .filter((o) => OBJECTS[o.id]?.surface && reach[o.z * level.w + o.x] && objectsAt(level, o.x, o.z).length === 1 && !crowded(o.x, o.z))
    .sort((a, b) => Math.hypot(a.x - mid[0], a.z - mid[1]) - Math.hypot(b.x - mid[0], b.z - mid[1]));
  for (const s of surfaces) {
    const phone = { id: 'deskphone', x: s.x, z: s.z, rot: s.rot, ring: true };
    if (objectFits(level, phone, [...level.objects, phone])) {
      level.objects = [...level.objects, phone];
      return phone;
    }
  }
  // Ingen pult eller bord: et lite bord inntil en vegg, nærmest midten, med telefonen på.
  const floor = [];
  for (let i = 0; i < reach.length; i++) if (reach[i] && level.tiles[i] === TILE.FLOOR) floor.push([i % level.w, Math.floor(i / level.w)]);
  floor.sort((a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) - Math.hypot(b[0] - mid[0], b[1] - mid[1]));
  for (const [x, z] of floor) {
    if (crowded(x, z) || objectsAt(level, x, z).length || ![[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dz]) => getTile(level, x + dx, z + dz) === TILE.WALL)) continue;
    const table = { id: 'table', x, z, rot: 0 };
    if (!objectFits(level, table, [...level.objects, table])) continue;
    const phone = { id: 'deskphone', x, z, rot: 0, ring: true };
    if (!objectFits(level, phone, [...level.objects, table, phone])) continue;
    level.objects = [...level.objects, table, phone];
    return phone;
  }
  return null;
}

/**
 * En dør (med dørblad) inn til et rom som ikke er på veien fra start til goal, låst, med nøkkelen et sted man når uten den. Ingen
 * brev eller ting fra brevene bak døren. Returnerer { door, key } (door: rutenummeret, også i level.locks), eller null.
 */
export function lockDoor(level, rand, start, goal, depth = 0) {
  const at = ([x, z]) => z * level.w + x;
  const all = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const doors = [];
  for (let i = 0; i < level.tiles.length; i++) {
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    // Ikke i gangene ved kantene (døråpningene og sperrens dør, gen/noclip-gates.js).
    const info = level.tiles[i] === TILE.DOOR && all[i] && x > SEAM.S && x < level.w - SEAM.S - 1 ? doorInfo(level, x, z) : null;
    if (info && !info.oneSided && info.state !== DOOR.NONE) doors.push([x, z]);
  }
  for (let k = doors.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [doors[k], doors[j]] = [doors[j], doors[k]];
  }
  for (const [x, z] of doors) {
    const shut = reachableCells(level, start[0] + 0.5, start[1] + 0.5, new Set([at([x, z])]));
    if (!shut[at(goal)]) continue; // på veien videre
    const behind = count(all) - count(shut) - 1;
    if (behind < THINGS.ROOM[0] || behind > THINGS.ROOM[1]) continue;
    const cut = (o) => !shut[at([o.x, o.z])] && all[at([o.x, o.z])];
    if (level.objects.some((o) => cut(o) && (o.id === 'letter' || o.vanish || o.ring || OBJECTS[o.id]?.build === 'chalk'))) continue;
    const key = keySpot(level, shut, [x, z]);
    if (!key) continue;
    const idx = at([x, z]);
    level.meta[idx] = (level.meta[idx] & ~3) | DOOR.CLOSED; // en låst dør må alltid stå lukket (ikke på gløtt eller åpen)
    level.objects = [...level.objects, key];
    level.locks = [...(level.locks ?? []), idx];
    const kind = Math.max(0, LOCK_LEVELS.indexOf(depth)) % 7;
    secretTableau(level, all, shut, [x, z], kind);
    return { door: idx, key };
  }
  return null;
}

/** Nøkkelen: oppå noe (en pult, et bord) eller på gulvet, et stykke fra døren, der man når uten å gå gjennom den. */
function keySpot(level, shut, [dx, dz]) {
  const far = (x, z) => {
    const d = Math.hypot(x - dx, z - dz);
    return d >= THINGS.KEY_NEAR[0] && d <= THINGS.KEY_NEAR[1];
  };
  const tops = level.objects.filter((o) => OBJECTS[o.id]?.surface && shut[o.z * level.w + o.x] && far(o.x, o.z) && objectsAt(level, o.x, o.z).length === 1);
  const floor = [];
  for (let i = 0; i < shut.length; i++) {
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    if (shut[i] && getTile(level, x, z) === TILE.FLOOR && far(x, z) && !objectsAt(level, x, z).length) floor.push([x, z]);
  }
  for (const [x, z, rot] of [...tops.map((o) => [o.x, o.z, o.rot]), ...floor.map(([x, z]) => [x, z, 0])]) {
    const key = { id: 'key', x, z, rot, opens: dz * level.w + dx };
    if (objectFits(level, key, [...level.objects, key])) return key;
  }
  return null;
}

/** Bak den låste døren: et eget lite tablå per låst rom i reisen (7 ulike, med stolen mot veggen som reserve). */
function secretTableau(level, all, shut, door, kind) {
  const cells = [];
  for (let i = 0; i < all.length; i++) if (all[i] && !shut[i] && i !== door[1] * level.w + door[0] && level.tiles[i] === TILE.FLOOR) cells.push(i);
  if (!cells.length) return;
  const [cx, cz] = cells.reduce(([sx, sz], i) => [sx + (i % level.w), sz + Math.floor(i / level.w)], [0, 0]).map((v) => Math.round(v / cells.length));
  const byCenter = [...cells].sort((a, b) => Math.hypot((a % level.w) - cx, Math.floor(a / level.w) - cz) - Math.hypot((b % level.w) - cx, Math.floor(b / level.w) - cz));
  const add = (id, x, z, more = {}) => {
    for (const rot of more.rot !== undefined ? [more.rot] : [0, 1, 2, 3]) {
      const o = { id, x, z, ...more, rot };
      const next = [...level.objects, o];
      if (getTile(level, x, z) === TILE.FLOOR && objectFits({ ...level, objects: next }, o, next)) {
        level.objects = next;
        return o;
      }
    }
    return null;
  };
  const spot = (k) => [byCenter[k] % level.w, Math.floor(byCenter[k] / level.w)];
  const dimRoom = (state) => { for (const i of cells) if (level.lights[i]) level.lights[i] = state; };
  let placed = false;
  if (kind === 1) {
    // Mørkt rom med bare én tent bordlampe på gulvet og et kaldt krus ved siden av.
    if (add('tablelamplit', ...spot(0))) {
      dimRoom(LIGHT.BROKEN);
      if (byCenter[1] !== undefined) add('mug', ...spot(1));
      placed = true;
    }
  } else if (kind === 2) {
    // En liten flokk tørre gummiender fra Pool Day, alle vendt samme vei.
    let n = 0;
    for (let k = 0; k < Math.min(4, byCenter.length); k++) if (add('dryduck', ...spot(k), { rot: 0 })) n++;
    placed = n > 0;
  } else if (kind === 3) {
    // Et ensomt TV-apparat midt på gulvet, med flakkende lys over.
    if (add('tv', ...spot(0))) {
      dimRoom(LIGHT.FLICKER);
      placed = true;
    }
  } else if (kind === 4) {
    // En gammel koffert og en veltet stol.
    const a = add('suitcase', ...spot(0));
    const b = byCenter[1] !== undefined ? add('woodenchair', ...spot(1), { tip: 0 }) : null;
    placed = !!(a || b);
  } else if (kind === 5) {
    // En enslig pult med skrivemaskin under et flakkende lys.
    const [dx, dz] = spot(0);
    if (add('desk', dx, dz)) {
      add('typewriter', dx, dz);
      dimRoom(LIGHT.FLICKER);
      placed = true;
    }
  } else if (kind === 6) {
    // Et sammenbrettet teppe og en bunke papirer i et stille rom.
    const a = add('blanket', ...spot(0));
    const b = byCenter[1] !== undefined ? add('papers', ...spot(1)) : null;
    placed = !!(a || b);
  }
  if (!placed) add('woodenchair', ...spot(0));
}
