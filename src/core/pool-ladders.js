// Klatrebare bassengstiger (swimladder): ren logikk for dybde, geometri og rekkevidde i gåmodus.
// Stigen står på en gulvrute inntil bassenget med forsiden (FACING[rot]) mot vannruten foran.
import { TILE, WATER_SURFACE, getTile } from './level.js';
import { depthAt, floorAt } from './heights.js';
import { inWater } from './corners.js';
import { FACING } from './object-pose.js';

export const SWIM_LADDER = {
  ID: 'swimladder',
  MIN_DEPTH: 0.9, // m: stiger settes bare der vannet er dypt nok til at man trenger den
  DEFAULT_DEPTH: 1.4, // m: i editoren når den står uten vann foran
  REACH_WATER: 1.35, // m: rekkevidde fra vannet
  REACH_DECK: 1.25, // m: rekkevidde fra kanten
  STAND_WATER: 0.80, // m fra midten av dekk-ruten ut i vannet der man klatrer
  STEP_OFF: -0.10, // m fra midten av dekk-ruten (bak håndtakene) der man går av på kanten
};

/** Dybden på vannruten rett foran bassengstigen (m), klemt til 0,6–3,0 m. */
export function swimLadderDepth(level, o) {
  const [dx, dz] = FACING[(o.rot ?? 0) & 3];
  const [wx, wz] = [o.x + dx, o.z + dz];
  if (getTile(level, wx, wz) !== TILE.WATER) return SWIM_LADDER.DEFAULT_DEPTH;
  return Math.max(0.6, Math.min(3.0, depthAt(level, wx, wz)));
}

/** Verdenskoordinater og høyder for klatring på én bassengstige. */
export function swimLadderPose(level, o) {
  const [dx, dz] = FACING[(o.rot ?? 0) & 3];
  const cx = o.x + 0.5;
  const cz = o.z + 0.5;
  const depth = swimLadderDepth(level, o);
  const topY = floorAt(level, o.x, o.z);
  const bottomY = Math.max(-depth + 0.22, WATER_SURFACE - 1.35);
  return {
    x: o.x, z: o.z, dx, dz, depth, topY, bottomY,
    climbX: cx + dx * SWIM_LADDER.STAND_WATER,
    climbZ: cz + dz * SWIM_LADDER.STAND_WATER,
    deckX: cx + dx * SWIM_LADDER.STEP_OFF,
    deckZ: cz + dz * SWIM_LADDER.STEP_OFF,
    railX: cx + dx * 0.56,
    railZ: cz + dz * 0.56,
  };
}

/**
 * Nærmeste klatrebare bassengstige innen rekkevidde og i blikkretningen:
 * { ladder, down } (down = true: på kanten, klatrer ned; false: i vannet, klatrer opp), eller null.
 */
export function nearSwimLadder(level, walker) {
  if (!level?.objects?.length) return null;
  const fx = -Math.sin(walker.yaw);
  const fz = -Math.cos(walker.yaw);
  const wet = inWater(level, walker.x, walker.z) && walker.floorY < WATER_SURFACE;
  let best = null;
  let bestD = Infinity;
  for (const o of level.objects) {
    if (o.id !== SWIM_LADDER.ID) continue;
    const pose = swimLadderPose(level, o);
    if (wet) {
      const d = Math.hypot(walker.x - pose.climbX, walker.z - pose.climbZ);
      const tx = pose.railX - walker.x;
      const tz = pose.railZ - walker.z;
      const len = Math.hypot(tx, tz) || 1;
      if (d < SWIM_LADDER.REACH_WATER && (fx * tx + fz * tz) / len > 0.15 && d < bestD) {
        best = { ladder: pose, down: false };
        bestD = d;
      }
    } else if (Math.abs(walker.floorY - pose.topY) < 0.45) {
      const d = Math.hypot(walker.x - (o.x + 0.5), walker.z - (o.z + 0.5));
      const tx = pose.railX - walker.x;
      const tz = pose.railZ - walker.z;
      const len = Math.hypot(tx, tz) || 1;
      if (d < SWIM_LADDER.REACH_DECK && (fx * tx + fz * tz) / len > 0.15 && d < bestD) {
        best = { ladder: pose, down: true };
        bestD = d;
      }
    }
  }
  return best;
}
