// Automatisk utplassering av klatrebare bassengstiger langs dype bassengkanter (Poolrooms, Noclip). Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { FACING, objectFits } from '../core/objects.js';
import { ceilingAt, depthAt, floorAt } from '../core/heights.js';
import { cornerShape } from '../core/corners.js';
import { SWIM_LADDER } from '../core/pool-ladders.js';
import { basins } from './variety.js';

const MIN_BASIN = 12; // minste bassengstørrelse som får stige
const SPACING = 8; // m mellom to stiger i samme basseng

/** Passer en bassengstige på gulvruten (x, z) med forsiden (dx, dz) ut over bassenget? */
function validEdge(level, x, z, dx, dz, minDepth) {
  if (getTile(level, x, z) !== TILE.FLOOR) return false;
  if (Math.abs(floorAt(level, x, z)) > 0.05) return false; // i vannkant-nivå
  if (cornerShape(level, x, z)) return false;
  if (ceilingAt(level, x, z) < 2.2) return false;
  // Plass bak stigen så man kan stige av uten å stå inni en vegg eller dør.
  const back = getTile(level, x - dx, z - dz);
  if (back !== TILE.FLOOR) return false;
  const [wx, wz] = [x + dx, z + dz];
  if (getTile(level, wx, wz) !== TILE.WATER || cornerShape(level, wx, wz)) return false;
  if (depthAt(level, wx, wz) < minDepth) return false;
  // Ikke rett foran en annen dør eller trapp ved siden av.
  for (const [ox, oz] of [[dz, dx], [-dz, -dx]]) {
    const t = getTile(level, x + ox, z + oz);
    if (t === TILE.DOOR || t === TILE.STAIRS) return false;
  }
  return true;
}

/**
 * Plasserer klatrebare rustfrie bassengstiger langs kantene av dype bassenger.
 * Returnerer antall plasserte stiger.
 */
export function addPoolLadders(level, rand, { minDepth = SWIM_LADDER.MIN_DEPTH, maxPerBasin = 3, spacing = SPACING } = {}) {
  let placed = 0;
  for (const cells of basins(level)) {
    if (cells.length < MIN_BASIN) continue;
    const spots = [];
    for (const c of cells) {
      const [wx, wz] = [c % level.w, Math.floor(c / level.w)];
      FACING.forEach(([dx, dz], rot) => {
        const [x, z] = [wx - dx, wz - dz];
        if (validEdge(level, x, z, dx, dz, minDepth)) spots.push({ x, z, rot, depth: depthAt(level, wx, wz) });
      });
    }
    if (!spots.length) continue;
    // Prioriter dypere deler av bassenget, med litt tilfeldighet så ikke alle havner i samme hjørne.
    spots.sort((a, b) => (b.depth - a.depth) + (rand() - 0.5) * 0.6);
    const want = Math.min(maxPerBasin, Math.max(1, Math.round(cells.length / 45)));
    const added = [];
    for (const s of spots) {
      if (added.length >= want) break;
      if (added.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < spacing)) continue;
      const o = { id: SWIM_LADDER.ID, x: s.x, z: s.z, rot: s.rot };
      const next = [...(level.objects ?? []), o];
      if (!objectFits({ ...level, objects: next }, o, next)) continue;
      level.objects = next;
      added.push(s);
      placed++;
    }
  }
  return placed;
}
