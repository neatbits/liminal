// Gallerier i Noclip: i noen nivåer får et rom en etasje til – et galleri (dekke, core/heights.js) langs den lengste veggen, med en
// trapp opp langs veggen og søyler under kanten, og høyere tak i hele rommet. Man ser ned på der man nettopp gikk, og fra gulvet ser
// man rekkverket over seg. Rekkverkene kommer av seg selv (core/railings.js). Hvilke nivåer som får det, er fast (eget frø), og
// endringen angres om den stenger noe inne (gen/safe-change.js). Kalles av makeZone (gen/zones.js) etter gangene. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { fillZone } from '../core/zones.js';
import { ceilingAt, STAIR_DIRS } from '../core/heights.js';
import { objectFits } from '../core/objects.js';
import { getTheme } from '../core/themes.js';
import { mulberry32 } from '../core/rng.js';
import { findRooms } from './specials.js';
import { tryChange } from './safe-change.js';
import { noclipLevel } from './noclip-levels.js';
import { HALLS_THEME } from './concrete-halls.js';
import { rotOf } from './room-tools.js';

export const GALLERY = {
  FROM: 10, // de første nivåene er rolige
  // Så mange av de andre nivåene prøver (der et rom passer). Alle: de fleste nivåene er håndbygde nå og får aldri galleri
  // (gen/zones.js), så med 0,35 ble det bare ett igjen.
  SHARE: 1,
  SEED: 0x6a11,
  DEPTH: 3, // ruter fra veggen: galleriet
  STAIR_W: 2, // trappen langs veggen
  LEN: [10, 18], // ruter langs veggen
  RISE: 0.6, // m per trinn (rute), som en vanlig trapp (core/heights.js STAIR_RISE)
  DECK: [2.8, 3.4], // m: høyden på galleriet
  ABOVE: 2.7, // m under taket oppe
  PILLARS: 4, // ruter mellom søylene under kanten
  AREA: 80, // minste rom (ruter); i store åpne flater (Level 0) blir taket høyere bare i en bukt rundt galleriet
  BAY: 6, // ruter foran galleriet med høyere tak
  NOT: ['mall', HALLS_THEME, 'cistern', 'skybridge', 'atrium', 'bookstacks', 'conservatory', 'cinema'], // har gallerier fra før (kjøpesenteret, betongsalene), eller er spesialnivåer (gen/rare-levels.js)
};

/** Prøver nivå nr. depth å få et galleri? Fast for alle (som resten av planen, gen/noclip-levels.js). */
export function galleryLevel(depth) {
  const l = noclipLevel(depth);
  if (!l || depth < GALLERY.FROM || GALLERY.NOT.includes(l.theme) || getTheme(l.theme).outdoor) return false;
  return mulberry32(GALLERY.SEED + depth)() < GALLERY.SHARE;
}

const plain = (level, i) => level.tiles[i] === TILE.FLOOR && !level.floors[i] && !level.decks[i] && !level.depths[i] && !level.corners[i];

/**
 * Stripene langs veggene i rommet der et galleri passer: { o: [x, z] (første rute ved veggen), u (langs veggen), v (ut fra veggen),
 * len }. Hele stripen og raden foran er vanlig gulv i rommet, og bak er det vegg hele veien (ingen dører). lo, hi: kolonnene
 * galleriet må ligge innenfor (ikke i gangene).
 */
export function strips(level, room, [lo, hi]) {
  const inRoom = new Set(room.cells);
  const ok = (x, z) => x >= lo && x <= hi && inRoom.has(z * level.w + x) && plain(level, z * level.w + x);
  const rows = Array.from({ length: GALLERY.DEPTH + 1 }, (_, t) => t); // galleriet og raden foran
  const out = [];
  for (const v of STAIR_DIRS) {
    const u = [-v[1], v[0]];
    const fits = (x, z) => getTile(level, x - v[0], z - v[1]) === TILE.WALL && rows.every((t) => ok(x + t * v[0], z + t * v[1]));
    for (const i of room.cells) {
      const [x, z] = [i % level.w, Math.floor(i / level.w)];
      if (!fits(x, z) || fits(x - u[0], z - u[1])) continue; // bare fra begynnelsen av en rekke
      let len = 1;
      while (fits(x + len * u[0], z + len * u[1])) len++;
      if (len >= GALLERY.LEN[0]) out.push({ o: [x, z], u, v, len: Math.min(len, GALLERY.LEN[1]) });
    }
  }
  return out.sort((a, b) => b.len - a.len);
}

/**
 * Bygger galleriet på stripen: høyere tak i bukten rundt (galleriet, BAY ruter foran og to ruter forbi endene, innenfor rommet), trappen langs veggen (fra rute 1: rute 0 er reposet ved foten, så trappen ikke
 * begynner i et hjørne), dekket og søylene.
 */
function build(level, room, { o, u, v, len }, deck) {
  const at = (s, t) => (o[1] + s * u[1] + t * v[1]) * level.w + o[0] + s * u[0] + t * v[0];
  const top = Math.round((deck + GALLERY.ABOVE) * 10) / 10;
  const bay = room.cells.filter((i) => {
    const [dx, dz] = [(i % level.w) - o[0], Math.floor(i / level.w) - o[1]];
    const [s, t] = [dx * u[0] + dz * u[1], dx * v[0] + dz * v[1]];
    return s >= -2 && s <= len + 1 && t >= 0 && t < GALLERY.DEPTH + GALLERY.BAY && ceilingAt(level, i % level.w, Math.floor(i / level.w)) < top;
  });
  fillZone(level, 'ceiling', bay, top);
  const steps = Math.ceil(deck / GALLERY.RISE);
  const dir = STAIR_DIRS.findIndex(([dx, dz]) => dx === u[0] && dz === u[1]);
  for (let s = 0; s < len; s++) {
    for (let t = 0; t < GALLERY.DEPTH; t++) {
      const i = at(s, t);
      if (s >= 1 && s <= steps && t < GALLERY.STAIR_W) {
        level.tiles[i] = TILE.STAIRS;
        level.meta[i] = dir; // opp langs veggen, mot galleriet
        level.floors[i] = Math.round(((deck * s) / steps) * 10);
      } else if (s > steps) {
        if (t === GALLERY.DEPTH - 1 && (s - steps) % GALLERY.PILLARS === 3 && s < len - 1) level.tiles[i] = TILE.PILLAR; // under kanten
        level.decks[i] = Math.round(deck * 10);
      }
    }
  }
}

/**
 * Et galleri i det største rommet (eller den største åpne flaten) det passer i (fra nivå depth, om det er et av dem). inside: [lo, hi] kolonnene mellom gangene.
 * Returnerer true når det står.
 */
export function addGallery(level, depth, inside) {
  if (!galleryLevel(depth)) return false;
  const rand = mulberry32(GALLERY.SEED ^ (depth * 7919));
  const rooms = findRooms(level).filter((r) => r.area >= GALLERY.AREA).sort((a, b) => b.area - a.area);
  const margin = [inside[0] + 2, inside[1] - 2];
  for (const room of rooms.slice(0, 4)) {
    for (const strip of strips(level, room, margin).slice(0, 3)) {
      const deck = Math.round((GALLERY.DECK[0] + rand() * (GALLERY.DECK[1] - GALLERY.DECK[0])) * 10) / 10;
      const cells = [];
      for (let s = 0; s < strip.len; s++) for (let t = 0; t < GALLERY.DEPTH; t++) cells.push((strip.o[1] + s * strip.u[1] + t * strip.v[1]) * level.w + strip.o[0] + s * strip.u[0] + t * strip.v[0]);
      // Tømmes for gjenstander (de sto under platen eller i trappen); angres om noe stenges inne.
      if (tryChange(level, rand, { cells }, () => build(level, room, strip, deck))) {
        perch(level, strip, deck, depth);
        return true;
      }
    }
  }
  return false;
}

/** En liten utkikkspost oppe på galleriet (lift: deck), vendt ut over rekkverket. */
function perch(level, { o, u, v, len }, deck, depth) {
  const s = len - 2; // nær den rolige enden av galleriet, godt forbi toppen av trappen
  const x = o[0] + s * u[0] + 1 * v[0];
  const z = o[1] + s * u[1] + 1 * v[1];
  const x2 = o[0] + (s - 1) * u[0] + 1 * v[0];
  const z2 = o[1] + (s - 1) * u[1] + 1 * v[1];
  const rot = rotOf(v); // vendt ut mot salen over rekkverket
  const add = (id, px, pz, r = rot) => {
    const item = { id, x: px, z: pz, rot: r, lift: deck };
    const next = [...level.objects, item];
    if (objectFits({ ...level, objects: next }, item, next)) {
      level.objects = next;
      return item;
    }
    return null;
  };
  const kind = depth % 4;
  if (kind === 0) {
    add('woodenchair', x, z);
    add('mug', x2, z2);
  } else if (kind === 1) {
    if (add('sidetable', x, z)) add('tablelamplit', x, z);
  } else if (kind === 2) {
    add('woodenchair', x, z);
    add('suitcase', x2, z2);
  } else {
    add('woodenchair', x, z);
    add('dryduck', x2, z2);
  }
}
