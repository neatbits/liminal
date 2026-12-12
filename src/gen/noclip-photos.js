// Bildene i Noclip: på noen nivåer tar spillet stille et lite bilde av det man ser (view3d/noclip-photos.js), og langt senere henger
// det bildet innrammet på en vegg – rommet man var i, sett derfra man sto. Uten bilde (en tur man fortsatte) henger et blekt,
// nesten hvitt fotografi der. Her: hvilke nivåer, og hvor bildet henger. Ren logikk.
import { TILE, LIGHT, canHaveLight, getTile } from '../core/level.js';
import { objectFits } from '../core/objects.js';
import { FACING } from '../core/object-pose.js';
import { reachableCells } from './tapes.js';

/** [nivået bildet tas på, nivået det henger på]: godt over tjue nivåer senere, så man nesten har glemt rommet. */
export const PHOTOS = [[9, 33], [16, 45], [29, 64], [50, 79], [70, 93]];

/**
 * Når bildet tas: etter AFTER sekunder i nivået og MOVED meter gått, så det er et rom og ikke gangen inn – og når man ser minst
 * DEPTH meter ut i rommet (ikke rett i en vegg).
 */
export const PHOTO = { AFTER: 20, MOVED: 10, DEPTH: 5, SIZE: [320, 240] };

/** Hvor langt (m) man ser rett fram over gulvet fra (x, z) med retning yaw (som walker.yaw), høyst max. */
export function viewDepth(level, x, z, yaw, max = 12) {
  const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
  for (let d = 0.5; d <= max; d += 0.5) {
    const t = getTile(level, Math.floor(x + fx * d), Math.floor(z + fz * d));
    if (t === TILE.WALL || t === TILE.PILLAR) return d - 0.5;
  }
  return max;
}

/** Nivået bildet på nivå `depth` er tatt på, eller null. */
export const photoFrom = (depth) => PHOTOS.find(([, at]) => at === depth)?.[0] ?? null;

/** Tas det et bilde på nivå `depth`? */
export const takesPhoto = (depth) => PHOTOS.some(([from]) => from === depth);

/**
 * Henger bildet (fra nivå `from`) på en vegg man når (start: [x, z]), med gulv foran, nærmest midt i nivået.
 * Returnerer gjenstanden ({ id: 'photo', from }), eller null.
 */
export function placePhoto(level, start, from) {
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const spots = [];
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = 1; x < level.w - 1; x++) {
      if (!reach[z * level.w + x] || getTile(level, x, z) !== TILE.FLOOR) continue;
      FACING.forEach(([fx, fz], rot) => {
        const open = getTile(level, x + fx, z + fz) === TILE.FLOOR && getTile(level, x + 2 * fx, z + 2 * fz) === TILE.FLOOR;
        if (getTile(level, x - fx, z - fz) === TILE.WALL && open) spots.push({ id: 'photo', x, z, rot, from });
      });
    }
  }
  const mid = (o) => Math.hypot(o.x - level.w / 2, o.z - level.h / 2);
  spots.sort((a, b) => mid(a) - mid(b));
  const o = spots.find((s) => objectFits(level, s));
  if (!o) return null;
  level.objects = [...level.objects, o];
  const ci = o.z * level.w + o.x;
  if (canHaveLight(level.tiles[ci])) level.lights[ci] = LIGHT.ON; // et lite lys over rammen så man oppdager bildet
  return o;
}
