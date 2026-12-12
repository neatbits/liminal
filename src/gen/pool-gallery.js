// Andestua i Pool Day: et lunt rom bak sørveggen i hallen, med en dør som er låst til man har alle endene (core/pool-ducks.js KINDS;
// view3d/pool-gallery.js). Der inne står samlingen på fire hyller langs veggene – seks på hver hylle, fire hyller høye – med et teppe,
// en lenestol og en lampe. Bygget inn i rommet fra gen/pool-day.js (addGallery), og gallerySpots sier hvor hver and står. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { fillZone } from '../core/zones.js';
import { setDoor, DOOR } from '../core/doors.js';
import { objectPose, FACING } from '../core/object-pose.js';

/**
 * Rommet (ruter, begge med), døren i hallens sørvegg, takhøyden (m), lampene, og hyllene: rad (TIERS høyder over gulvet, m) og PER ender
 * per hylle med avstanden STEP (m). Hyllene står inntil veggen (forsiden inn i rommet).
 */
export const GALLERY = Object.freeze({
  ROOM: { x0: 13, z0: 28, x1: 23, z1: 32 },
  DOOR: [18, 27],
  CEILING: 2.7,
  LAMPS: [[15, 30], [18, 30], [21, 30]],
  SHELVES: [[14, 32, 2], [22, 32, 2], [13, 30, 3], [23, 30, 1]], // [x, z, rot]: to mot sørveggen, én mot vest og én mot øst
  TIERS: [0.36, 0.76, 1.16, 1.56],
  PER: 6,
  STEP: 0.24,
});

const cells = ({ x0, z0, x1, z1 }) => {
  const out = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) out.push([x, z]);
  return out;
};

/** Rommet inn i level (som må være høy nok): gulv, lavere tak, lamper, den lukkede døren, og hyllene og møblene (lagt til i objects). */
export function addGallery(level) {
  const { ROOM, DOOR: [dx, dz], CEILING, LAMPS, SHELVES } = GALLERY;
  const room = cells(ROOM);
  for (const [x, z] of room) level.tiles[z * level.w + x] = TILE.FLOOR;
  fillZone(level, 'ceiling', room.map(([x, z]) => z * level.w + x), CEILING);
  for (const [x, z] of LAMPS) level.lights[z * level.w + x] = LIGHT.ON;
  setDoor(level, dx, dz, DOOR.CLOSED);
  const put = (id, x, z, rot, more = {}) => level.objects.push({ id, x, z, rot, ...more });
  for (const [x, z, rot] of SHELVES) put('duckshelf', x, z, rot);
  put('rug', 18, 30, 0);
  put('tubchair', 18, 32, 2); // mot døren, mellom hyllene på sørveggen
  put('sidetable', 16, 32, 2); // ved siden av stolen, ikke inni den eller hylla (pool-gallery.test.js sjekker det)
  put('tablelamplit', 16, 32, 2);
  put('leafyplant', 19, 32, 2);
}

/**
 * Plassene til endene på hyllene, i den rekkefølgen hyllene og hyllebrettene står: [{ x, y, z, yaw }] – fire hyller × fire brett × seks,
 * altså 96, like mange som sortene. yaw: anda ser ut i rommet.
 */
export function gallerySpots(level) {
  const { SHELVES, TIERS, PER, STEP } = GALLERY;
  const out = [];
  for (const [sx, sz] of SHELVES) {
    const o = level.objects.find((q) => q.id === 'duckshelf' && q.x === sx && q.z === sz);
    if (!o) continue;
    const p = objectPose(level, o);
    const [fx, fz] = FACING[o.rot & 3];
    const [ax, az] = [-fz, fx]; // langs hylla
    for (const y of TIERS) {
      for (let k = 0; k < PER; k++) {
        const along = (k - (PER - 1) / 2) * STEP;
        out.push({ x: p.x + ax * along + fx * 0.02, y: p.y + y, z: p.z + az * along + fz * 0.02, yaw: Math.atan2(fx, fz) });
      }
    }
  }
  return out;
}
