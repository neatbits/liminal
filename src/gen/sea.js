// Havet (et sjeldent nivå bare i Noclip, nivå 78; temaet `sea` i core/themes-rare-more.js): to kaier i disen med åpent hav mellom.
// Gangen inn kommer ut på den vestre kaien, der en båt ligger fortøyd ved bryggen; over vannet, i det fjerne, står et lys over den
// østre kaien – havnen, der gangen videre går. Båten styres over (view3d/sea-boat.js), bølgene er de største (world/swell.js
// SWELL.SEA), og havet går videre forbi kartet til horisonten (world/sea.js seaRing). Kaiene er korte stykker midt på kartet (resten
// er hav), og gangene inn og ut kommer på dem (level.seamBand, gen/zones.js addSeams). Ren logikk.
import { createLevel, TILE } from '../core/level.js';
import { yawFromDir } from '../core/spawn.js';
import { objectFits } from '../core/objects.js';
import { fillInterior } from './util.js';

export const SEA_THEME = 'sea';
export const SEA = {
  W: 120, // ruter: kartet, øst–vest (overfarten er ~90 m)
  H: 60,
  QUAY: 7, // m kai mellom gangene (level.edge) og vannet, i hver ende
  BAND: 26, // m: kaiene er så lange (nord–sør), midt på; resten av kanten er hav
  DEPTH: 60, // dm: havet (bunnen synes ikke)
  LAMP_GAP: 6, // m mellom lyktene langs kaikanten (ikke ved bryggen, der båten ligger)
  MOOR: 2.15, // m fra bryggekanten til midt i båten (halve bredden og fendrene)
  LIGHTHOUSE: [0.42, 13], // fyret: andel av bredden (x) og rad (z), nord for overfarten
  SOUTH_QUAY: 54, // rad (z): lang betongkai langs hele høyre side (+z) av overfarten, med byen rett bak
};

/**
 * Havet, med startpunkt på den vestre kaien. edge: ruter i hver ende (x) som er kant (Noclip: gangene står der, gen/zone-own.js).
 * level.sea = { boat: { x, z, yaw }, beacon: [x, y, z] } – båten fortøyd ved bryggen (baugen mot havnen), og lyset over havnen.
 */
export function seaLevel(rand, name, { edge = 0 } = {}) {
  const { W, H, QUAY, BAND, DEPTH } = SEA;
  const level = createLevel({ theme: SEA_THEME, w: W, h: H, name });
  fillInterior(level);
  level.sky = 'overcast'; // himmelen er bare dis (world/sky-dome.js)
  if (edge) level.edge = edge;
  const [z0, z1] = [Math.round((H - BAND) / 2), Math.round((H + BAND) / 2) - 1];
  const [west, east] = [edge + QUAY, W - edge - QUAY]; // første havrute fra vest, første kairute i øst
  for (let z = 1; z < H - 1; z++) {
    for (let x = 1; x < W - 1; x++) {
      if ((x < west || x >= east) && z >= z0 && z <= z1) continue; // vestre og østre kai
      if (z >= SEA.SOUTH_QUAY && x >= edge && x < W - edge) continue; // lang betongkai langs høyre siden (+z)
      level.tiles[z * W + x] = TILE.WATER;
      level.depths[z * W + x] = DEPTH;
    }
  }
  level.seamBand = [z0 + 3, z1 - 2]; // gangene kommer ut på kaiene, et stykke fra endene
  const mid = Math.floor(H / 2);
  // Bryggene: ut fra hver kai midt på (sju ruter lange, tre brede), og båten langs den vestre, på sørsiden.
  put(level, { id: 'pier', x: west + 3, z: mid, rot: 3 });
  put(level, { id: 'pier', x: east - 4, z: mid, rot: 1 });
  const boat = { x: west + 3.9, z: mid + 0.5 + 1.41 + SEA.MOOR, yaw: Math.PI / 2 };
  lamps(level, west - 1, z0, z1, 3, mid);
  lamps(level, east, z0, z1, 1, mid);
  // Havnen: en høy mast med lyset ved roten av bryggen – det man ser over vannet, langt borte.
  put(level, { id: 'lotlamp', x: east + 1, z: mid - 3, rot: 1 });
  // Fyret på en holme nord for overfarten: man ser lyset gå rundt i disen underveis (world/lighthouse.js).
  put(level, { id: 'lighthouse', x: Math.round(W * SEA.LIGHTHOUSE[0]), z: SEA.LIGHTHOUSE[1], rot: 0 });
  // Detaljer langs høyre kai (sørsiden, mot byen): tomt busskur, benker og søppelkasser (slukkede gatelys i byen bak).
  const sq = SEA.SOUTH_QUAY;
  put(level, { id: 'busshelter', x: 44, z: sq + 2, rot: 2 });
  put(level, { id: 'busshelter', x: 84, z: sq + 2, rot: 2 });
  for (const x of [24, 56, 70, 96]) put(level, { id: 'gardenbench', x, z: sq + 1, rot: 2 });
  for (const x of [36, 62, 88]) put(level, { id: 'trashcan', x, z: sq + 1, rot: 0 });
  level.sea = { boat, beacon: [east + 1.5, 6.4, mid - 2.5], waterfront: true };
  level.spawn = { x: west - 3.5, z: mid + 3.5, a: yawFromDir(1, 0) };
  // Små kastesteiner langs kaikanten ved bryggen.
  for (const dz of [-4, -2, 2, 4]) put(level, { id: 'pebble', x: west - 2, z: mid + dz, rot: 0 });
  return level;
}

/** Lyktene langs kaikanten i kolonne x (vendt mot vannet), hver LAMP_GAP m, ikke helt inntil bryggen. */
function lamps(level, x, z0, z1, rot, mid) {
  for (let z = z0 + 2; z <= z1 - 1; z += SEA.LAMP_GAP) {
    if (Math.abs(z - mid) > 4) put(level, { id: 'snowlamp', x, z, rot });
  }
}

/** Setter gjenstanden der den passer (ellers står den ikke). */
function put(level, o) {
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}
