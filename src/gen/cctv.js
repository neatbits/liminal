// Overvåkningskameraet i Noclip (view3d/noclip-cctv.js): på noen nivåer viser TV-ene deg selv, filmet fra et kamera høyt oppe i rommet,
// og på ett (92; TV-en på 50 ble boka i bokgangen) slår de seg over til det når man bruker tingen ved sperren (gen/gate-items.js event feed: «A
// home video of this room … Someone walks towards the camera. You.»). Her: hvilke nivåer, og hvor kameraet henger. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { ceilingAt, deckAt, floorAt } from '../core/heights.js';
import { FACING, OBJECTS, objectFits, objectPose } from '../core/objects.js';
import { poser, objectBox } from '../core/object-pose.js';
import { reachableCells } from './tapes.js';
import { cellHeights, lineOfSight } from '../world/sightline.js';

export const CCTV = {
  // TV-ene viser deg med en gang: det første nivået (Level 0 med bakken ned, rett fra butikken), hotellet, skolen, Level 0, kontoret,
  // hotellet og kjøpesenteret.
  LEVELS: [1, 16, 29, 44, 61, 70, 87],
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

/**
 * Står en gjenstand i veien for siktlinjen fra (x, y, z) ned til (tx, CCTV.EYE, tz)? Rutenettet (lineOfSight) ser bare vegger: på
 * nivå 1 hang kameraet rett bak en gatekiosk (2,6 m høy, med tapet på sidene) og filmet den. Prøvd hver 0,2 m; TV-en selv teller ikke.
 */
export function objectInWay(level, pose, [x, y, z], [tx, tz]) {
  const pos = poser(level);
  const boxes = (level.objects ?? []).filter((o) => o.id !== 'tv' && !OBJECTS[o.id]?.flat && !OBJECTS[o.id]?.mount).map((o) => {
    const p = pos(o);
    return { b: objectBox(p), top: p.y + p.h };
  });
  const d = Math.hypot(tx - x, tz - z);
  for (let s = 0; s <= d; s += 0.2) {
    const t = s / d;
    const [px, pz, py] = [x + (tx - x) * t, z + (tz - z) * t, y + (CCTV.EYE - y) * t];
    if (boxes.some(({ b, top }) => px > b[0] && px < b[2] && pz > b[1] && pz < b[3] && top > py)) return true;
  }
  return false;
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
      if (best && score <= best.score) continue;
      if (objectInWay(level, pose, [x + 0.5, y, z + 0.5], [tx, tz])) continue; // dyrest: bare for en bedre kandidat
      best = { x: x + 0.5, y, z: z + 0.5, score };
    }
  }
  return best && { x: best.x, y: best.y, z: best.z };
}

/**
 * På de faste nivåene (CCTV.LEVELS) må det stå en TV med plass til kameraet; ellers kommer TV-ene bare med møbleringen. Står det
 * ingen, settes en med ryggen mot en vegg man når (start: [x, z]), nærmest midt i nivået. Returnerer TV-en, eller null.
 */
export function placeTv(level, start) {
  if (level.objects.some((o) => o.id === 'tv' && cctvMount(level, objectPose(level, o)))) return null;
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const spots = [];
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = 1; x < level.w - 1; x++) {
      if (!reach[z * level.w + x] || getTile(level, x, z) !== TILE.FLOOR) continue;
      FACING.forEach(([fx, fz], rot) => {
        if (getTile(level, x - fx, z - fz) === TILE.WALL && getTile(level, x + fx, z + fz) === TILE.FLOOR) spots.push({ id: 'tv', x, z, rot });
      });
    }
  }
  const mid = (o) => Math.hypot(o.x - level.w / 2, o.z - level.h / 2);
  spots.sort((a, b) => mid(a) - mid(b));
  for (const o of spots.slice(0, 60)) {
    if (!objectFits(level, o)) continue;
    level.objects = [...level.objects, o];
    if (cctvMount(level, objectPose(level, o))) return o;
    level.objects = level.objects.slice(0, -1);
  }
  return null;
}
