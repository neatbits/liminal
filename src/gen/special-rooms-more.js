// Flere spesialrom (spres inn i SPECIALS i gen/special-rooms.js), så færre typer må gjentas over de hundre nivåene i Noclip.
// Hvert rom følger samme kontrakt: { id, not?, themes?, fits(level, room), apply(level, rand, room) }. Ren logikk.
import { TILE, LIGHT, canHaveLight } from '../core/level.js';
import { STAIR_DIRS } from '../core/heights.js';
import { fillZone } from '../core/zones.js';
import { put } from './furnish-sets.js';
import { rotOf } from './room-tools.js';

export const MORE_SPECIAL_ITEMS = ['walldoor', 'desk', 'officechair', 'tablelamplit', 'woodenchair', 'plasticchair', 'typewriter', 'dryduck'];

const xz = (level, i) => [i % level.w, Math.floor(i / level.w)];
const room = (min, max = 260) => (level, r) => r.enclosed && r.area >= min && r.area <= max;
const area = (min, max = 260) => (level, r) => r.area >= min && r.area <= max;
const centre = (r) => [Math.floor((r.x0 + r.x1) / 2), Math.floor((r.z0 + r.z1) / 2)];

function away(level, r) {
  return r.cells.filter((i) => {
    const [x, z] = xz(level, i);
    return level.tiles[i] === TILE.FLOOR && !STAIR_DIRS.some(([dx, dz]) => level.tiles[(z + dz) * level.w + x + dx] === TILE.DOOR);
  });
}

function byWalls(level, r) {
  const out = [];
  for (const i of away(level, r)) {
    const [x, z] = xz(level, i);
    for (const [dx, dz] of STAIR_DIRS) if (level.tiles[(z + dz) * level.w + x + dx] === TILE.WALL) { out.push([x, z, dx, dz]); break; }
  }
  return out;
}

function lights(level, r, state) {
  for (const i of r.cells) if (level.lights[i] || state !== LIGHT.BROKEN) level.lights[i] = canHaveLight(level.tiles[i]) ? state : 0;
}

function lightAt(level, [x, z], state) {
  const i = z * level.w + x;
  if (canHaveLight(level.tiles[i])) level.lights[i] = state;
}

export const MORE_SPECIALS = [
  // Falske dører langs alle veggene – ingen av dem går noen steder.
  { id: 'doorwall', not: ['pool'], fits: room(16, 220), apply(level, rand, r) {
    let n = 0;
    for (const [x, z, dx, dz] of byWalls(level, r)) {
      if ((x + z) % 2 === 0 && n < 14 && put(level, 'walldoor', x, z, rotOf([-dx, -dz]))) n++;
    }
    return n >= 4;
  } },
  // Én pult med tent bordlampe midt i et stort, mørklagt rom.
  { id: 'lonedesk', not: ['pool', 'playroom'], fits: room(25, 220), apply(level, rand, r) {
    const [cx, cz] = centre(r);
    if (!put(level, 'desk', cx, cz, 0)) return false;
    put(level, 'tablelamplit', cx, cz, 0);
    put(level, 'officechair', cx, cz + 1, 2);
    lights(level, r, LIGHT.BROKEN);
    lightAt(level, [cx, cz], LIGHT.ON);
  } },
  // Stoler i en lukket ring vendt inn mot et tomt midtpunkt.
  { id: 'chaircircle', not: ['pool'], fits: area(30), apply(level, rand, r) {
    const [cx, cz] = centre(r);
    const id = level.theme === 'office' ? 'officechair' : level.theme === 'hotel' || level.theme === 'backrooms' ? 'woodenchair' : level.theme === 'pool' ? 'plasticchair' : 'foldingchair';
    const ring = [[0, -2], [2, -2], [2, 0], [2, 2], [0, 2], [-2, 2], [-2, 0], [-2, -2]];
    const skip = Math.floor(rand() * ring.length);
    let n = 0;
    ring.forEach(([ox, oz], k) => {
      if (k === skip) return;
      const face = Math.abs(ox) >= Math.abs(oz) ? [-Math.sign(ox), 0] : [0, -Math.sign(oz)];
      if (put(level, id, cx + ox, cz + oz, rotOf(face))) n++;
    });
    for (const i of r.cells) if (level.lights[i] && rand() < 0.5) level.lights[i] = LIGHT.BROKEN;
    return n >= 5;
  } },
  // En høy lyssjakt midt i rommet: lyspaneler høyt oppe i midten og mørke rundt kantene.
  { id: 'skylight', not: ['mall'], fits: room(25, 220), apply(level, rand, r) {
    const [cx, cz] = centre(r);
    const well = r.cells.filter((i) => {
      const [x, z] = xz(level, i);
      return Math.abs(x - cx) <= 1 && Math.abs(z - cz) <= 1 && canHaveLight(level.tiles[i]);
    });
    if (well.length < 4) return false;
    lights(level, r, LIGHT.BROKEN);
    fillZone(level, 'ceiling', well, 7.5 + Math.floor(rand() * 25) / 10);
    for (const i of well) {
      level.lights[i] = LIGHT.NONE;
      level.panels[i] = 1;
    }
  } },
  // Skrivestuen: rader med pulter og skrivemaskiner, alle vendt samme vei.
  { id: 'typewriters', not: ['pool', 'playroom'], fits: room(25, 220), apply(level, rand, r) {
    let n = 0;
    for (const i of away(level, r)) {
      const [x, z] = xz(level, i);
      if ((x - r.x0) % 3 === 1 && (z - r.z0) % 3 === 1 && put(level, 'desk', x, z, 0)) {
        put(level, 'typewriter', x, z, 0);
        put(level, 'officechair', x, z + 1, 2);
        n++;
      }
    }
    return n >= 3;
  } },
  // En håndfull gummiender fra Pool Day på tørt gulv, alle vendt mot samme vegg.
  { id: 'ducksroom', not: ['pool'], fits: area(20), apply(level, rand, r) {
    const rot = Math.floor(rand() * 4);
    let n = 0;
    for (const i of away(level, r)) {
      const [x, z] = xz(level, i);
      if ((x + z) % 2 === 0 && rand() < 0.35 && n < 12 && put(level, 'dryduck', x, z, rot)) n++;
    }
    return n >= 5;
  } },
];
