// Møblene i husene i landskapet (gen/meadow-houses.js): stue og soverom, langs veggene og midt i rommet, aldri foran en dør –
// og det som stenger veien rundt i huset, tas ut igjen. Ting i hagene. Ren logikk.
import { TILE } from '../core/level.js';
import { FINISH } from '../core/zones.js';
import { objectFits, OBJECTS } from '../core/objects.js';
import { FACING, footprintCells } from '../core/object-pose.js';
import { walkReach, blocked } from './zone-paths.js';

export const ROOMS = {
  living: { wall: ['classicsofa', 'woodstove', 'tvbench', 'bookshelf', 'classicarmchair', 'pottedplant', 'woodenchair'], middle: ['classictable'], hang: ['clock'] },
  bedroom: { wall: ['double_bed', 'nightstand', 'smallbookshelf', 'pottedplant'], middle: [], hang: [] },
};

// Det som står oppå (core/object-pose.js: på flaten under): lampe eller vekkerklokke på nattbordet, vase eller figur på bordet.
const ON_TOP = { nightstand: ['homelamp', 'alarmclock'], classictable: ['vase', 'figurine'] };
const onTop = (level, rand, o) => {
  const ids = ON_TOP[o.id];
  if (ids && rand() < 0.7) tryPlace(level, { id: ids[Math.floor(rand() * ids.length)], x: o.x, z: o.z, rot: o.rot });
};

/** Legger gjenstanden inn om den får plass. */
export function tryPlace(level, o) {
  if (!objectFits(level, o)) return false;
  level.objects = [...(level.objects ?? []), o];
  return true;
}

export const facingIndex = (dx, dz) => FACING.findIndex(([fx, fz]) => fx === dx && fz === dz);

/** Står gjenstanden (noen del av den) i ruten rett innenfor eller utenfor en dør? */
function byDoor(level, o) {
  const near = (i) => [1, -1, level.w, -level.w].some((d) => level.tiles[i + d] === TILE.DOOR);
  return [...footprintCells({ ...level, objects: [o] })].some(near);
}

/** Kommer man til alle gulvrutene i huset som ikke er møblert, fra døra? */
export function walkable(level, house) {
  const [x, z] = [house.door[0] - house.face[0], house.door[1] - house.face[1]];
  // Bare det som står i huset (og gjerdet utenfor kan ikke stenge noe inne), så sjekken går fort.
  const inside = (o) => o.x > house.x0 && o.x < house.x1 && o.z > house.z0 && o.z < house.z1;
  const stop = blocked({ ...level, objects: level.objects.filter(inside) });
  const reach = walkReach(level, x + 0.5, z + 0.5, stop);
  for (let cz = house.z0 + 1; cz < house.z1; cz++) {
    for (let cx = house.x0 + 1; cx < house.x1; cx++) {
      const i = cz * level.w + cx;
      if (level.tiles[i] === TILE.FLOOR && !stop.has(i) && !reach[i]) return false;
    }
  }
  return true;
}

/** Møbler i rommet: langs veggene (vendt inn), midt i rommet og på veggen – aldri foran en dør. */
export function furnishRoom(level, rand, r, plan) {
  const { w } = level;
  const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]]; // veggen bak: nord, sør, vest, øst
  const atWall = (id, mount) => {
    for (let k = 0; k < 80; k++) {
      const [bx, bz] = sides[Math.floor(rand() * 4)];
      const x = bx < 0 ? r.x0 : bx > 0 ? r.x1 : r.x0 + Math.floor(rand() * (r.x1 - r.x0 + 1));
      const z = bz < 0 ? r.z0 : bz > 0 ? r.z1 : r.z0 + Math.floor(rand() * (r.z1 - r.z0 + 1));
      if (level.tiles[(z + bz) * w + x + bx] !== TILE.WALL) continue;
      if (level.meta[(z + bz) * w + x + bx] & 1 && !mount && OBJECTS[id].size[1] > 1.2) continue; // ikke høye møbler foran vinduene
      const o = { id, x, z, rot: facingIndex(-bx, -bz) };
      if (byDoor(level, o)) continue;
      if (tryPlace(level, o)) {
        if (id === 'tvbench') tryPlace(level, { id: 'tv', x, z, rot: o.rot }); // TV-en på benken
        onTop(level, rand, o);
        return;
      }
    }
  };
  for (const id of plan.wall) atWall(id, false);
  for (const id of plan.hang) atWall(id, true);
  for (const id of plan.middle) {
    for (let k = 0; k < 20; k++) {
      const x = r.x0 + 1 + Math.floor(rand() * Math.max(1, r.x1 - r.x0 - 1));
      const z = r.z0 + 1 + Math.floor(rand() * Math.max(1, r.z1 - r.z0 - 1));
      const o = { id, x, z, rot: Math.floor(rand() * 4) };
      if (!byDoor(level, o) && tryPlace(level, o)) { onTop(level, rand, o); break; }
    }
  }
}

/** En solstol, en plante, av og til en klessnor og et søppelspann i hagen, ikke på stien (etter gjerdet, så de ikke står i veien for det). */
export function yardThings(level, rand, house) {
  for (const id of ['deckchair', 'pottedplant', rand() < 0.5 ? 'clothesline' : null, rand() < 0.4 ? 'trashcan' : null].filter(Boolean)) {
    for (let k = 0; k < 20; k++) {
      const x = house.fx0 + Math.floor(rand() * (house.fx1 - house.fx0 + 1));
      const z = house.fz0 + Math.floor(rand() * (house.fz1 - house.fz0 + 1));
      const i = z * level.w + x;
      if (level.tiles[i] !== TILE.FLOOR || level.finish[i] === FINISH.TILES) continue;
      if (x >= house.x0 - 1 && x <= house.x1 + 1 && z >= house.z0 - 1 && z <= house.z1 + 1) continue; // ikke inntil veggen
      const o = { id, x, z, rot: Math.floor(rand() * 4) };
      const onPath = [...footprintCells({ ...level, objects: [o] })].some((j) => level.tiles[j] !== TILE.FLOOR || level.finish[j] === FINISH.TILES);
      if (!onPath && tryPlace(level, o)) break;
    }
  }
}
