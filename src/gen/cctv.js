// Overvåkningskameraet i Noclip (view3d/noclip-cctv.js): på noen nivåer viser TV-ene deg selv, filmet fra et kamera høyt oppe i rommet,
// og på to slår de seg over til det når man bruker tingen ved sperren (gen/gate-items.js event feed: «Every channel is this room», «A
// home video of this room … Someone walks towards the camera. You.»). Her: hvilke nivåer, og hvor kameraet henger. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { ceilingAt, deckAt, floorAt } from '../core/heights.js';
import { FACING } from '../core/objects.js';
import { cellHeights, lineOfSight } from '../world/sightline.js';

export const CCTV = {
  LEVELS: [16, 29, 44, 61, 70, 87], // TV-ene viser deg med en gang (hotellet, skolen, Level 0, kontoret, hotellet, kjøpesenteret)
  NEAR: 14, // m: TV-en er så nær at bildet tegnes
  MIN: 2.5, // m fra TV-en til kameraet: langt nok til at man ser seg selv foran den (et hjørne i et lite hotellrom)
  MAX: 10,
  TIGHT: 1.2, // m: i et bitte lite rom, til slutt (før kameraet sitter i TV-en selv)
  BEST: 7, // m: helst så langt (og aldri bak TV-en)
  DROP: 0.3, // m under taket
  HIGH: 2.8, // m over gulvet: høyst så høyt (et kamera på veggen, ikke oppe i taket i en høy sal)
  FRONT: 1.6, // m foran TV-en: der man står og ser på den
  EYE: 1.2, // m: høyden kameraet må se ned til foran TV-en
};

/** Viser TV-ene på nivå `depth` deg med en gang (uten at man har gjort noe)? */
export const cctvLevel = (depth) => CCTV.LEVELS.includes(depth);

/**
 * Stedet foran TV-en der man står og ser på den: CCTV.FRONT m fram, men aldri gjennom en vegg (i et lite rom kortere). [x, z], eller
 * null når TV-en står rett mot en vegg.
 */
export function cctvFront(level, pose) {
  const [fx, fz] = FACING[pose.rot & 3];
  for (let d = CCTV.FRONT; d >= 0.6; d -= 0.2) {
    const [x, z] = [pose.x + fx * d, pose.z + fz * d];
    let open = true;
    for (let k = 0.2; k <= d && open; k += 0.2) open = getTile(level, Math.floor(pose.x + fx * k), Math.floor(pose.z + fz * k)) === TILE.FLOOR;
    if (open) return [x, z];
  }
  return null;
}

/**
 * Hvor kameraet henger for TV-en (pose: { x, z, rot } – object-pose.js): CCTV.MIN–MAX m unna, helst BEST m og i et hjørne, høyt oppe
 * (DROP under taket, høyst HIGH over gulvet, ikke under et dekke), med fri sikt ned til stedet foran TV-en. Først på en vegg foran eller
 * ved siden av TV-en (bak den sto TV-en mellom kameraet og deg), så på en vegg bak, så fritt i rommet, og i et bitte lite rom oppe i et
 * hjørne tett på (TIGHT). { x, y, z }, eller null når ingen
 * rute ser dit (da sitter kameraet i TV-en selv, view3d/noclip-cctv.js).
 */
export function cctvMount(level, pose) {
  const front = cctvFront(level, pose);
  if (!front) return null;
  const ctx = { level, pose, front, heights: cellHeights(level) };
  return search(ctx, { behind: false, wall: true }) ?? search(ctx, { behind: true, wall: true }) ?? search(ctx, { behind: true, wall: false })
    ?? search(ctx, { behind: true, wall: true, min: CCTV.TIGHT }); // et bitte lite rom: oppe i et hjørne, tett på
}

/** Den beste ruten for kameraet med disse kravene (behind: også bak TV-en; wall: inntil en vegg), eller null. */
function search({ level, pose, front: [tx, tz], heights }, { behind, wall, min = CCTV.MIN }) {
  const [fx, fz] = FACING[pose.rot & 3];
  const solid = (x, z) => getTile(level, x, z) === TILE.WALL;
  let best = null;
  for (let z = Math.floor(tz - CCTV.MAX); z <= tz + CCTV.MAX; z++) {
    for (let x = Math.floor(tx - CCTV.MAX); x <= tx + CCTV.MAX; x++) {
      if (getTile(level, x, z) !== TILE.FLOOR || deckAt(level, x, z)) continue;
      const d = Math.hypot(x + 0.5 - tx, z + 0.5 - tz);
      const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => solid(x + dx, z + dz)).length;
      const ahead = (x + 0.5 - pose.x) * fx + (z + 0.5 - pose.z) * fz; // foran TV-en (> 0) eller bak
      if (d < min || d > CCTV.MAX || (wall && !walls) || (!behind && ahead < -0.5)) continue;
      const y = Math.min(ceilingAt(level, x, z) - CCTV.DROP, floorAt(level, x, z) + CCTV.HIGH);
      if (!lineOfSight(level, x + 0.5, z + 0.5, tx, tz, heights, y, CCTV.EYE)) continue;
      const score = -Math.abs(d - CCTV.BEST) + (walls > 1 ? 1.5 : 0); // et hjørne er bedre
      if (!best || score > best.score) best = { x: x + 0.5, y, z: z + 0.5, score };
    }
  }
  return best && { x: best.x, y: best.y, z: best.z };
}
