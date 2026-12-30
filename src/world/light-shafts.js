// Lysstråler i lufta (world/shaft-mesh.js): solen gjennom vinduene (fra åpningen ned til solflekken),
// støvete projektorstråle fra maskinromvinduet til kinolerretet i The Cinema, og myke ovenlysstråler
// gjennom glasstaket i The Conservatory. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { floorAt, ceilingAt } from '../core/heights.js';
import { sunPatch, skyOf } from '../core/windows.js';
import { windowPanes } from '../core/window-panes.js';

/** Solstrålens retning langs gulvet og hvor langt den går per meter høyde (som i sunPatch). */
function sunRay(win, sun) {
  const [nx, nz] = win.n;
  const [ux, uz] = [-nz, nx];
  return {
    dir: [nx * Math.cos(sun.side) + ux * Math.sin(sun.side), nz * Math.cos(sun.side) + uz * Math.sin(sun.side)],
    reach: 1 / Math.tan(sun.elev),
  };
}

/** Støvete projektorstråle fra maskinromvindu (`projectorbooth`) fram til kinolerretet (`cinemascreen`). */
function cinemaBeamQuads(level) {
  const booth = (level.objects ?? []).find((o) => o.id === 'projectorbooth');
  const screen = (level.objects ?? []).find((o) => o.id === 'cinemascreen');
  if (!booth || !screen || booth.off) return [];
  const bx = booth.x + 0.5, bz = booth.z + 0.5, by = floorAt(level, booth.x, booth.z) + 4.75;
  const sx = screen.x + 0.5, sz = screen.z + 0.5, sy = floorAt(level, screen.x, screen.z) + 3.1;
  const dx = sx - bx, dz = sz - bz, len = Math.hypot(dx, dz);
  if (len < 4) return [];
  const [ux, uz] = [-dz / len, dx / len]; // tverrvektor langs lerretet
  const [fx, fz] = [dx / len, dz / len];
  const rect = (cx, cy, cz, hw, hh) => [
    [cx - ux * hw, cy - hh, cz - uz * hw],
    [cx + ux * hw, cy - hh, cz + uz * hw],
    [cx + ux * hw, cy + hh, cz + uz * hw],
    [cx - ux * hw, cy + hh, cz - uz * hw],
  ];
  const near = rect(bx + fx * 0.25, by, bz + fz * 0.25, 0.22, 0.14);
  const far = rect(sx - fx * 0.4, sy, sz - fz * 0.4, 4.8, 1.75);
  return [[0, 1], [3, 2], [0, 3], [1, 2]].map(([a, b]) => ({
    pts: [near[a], near[b], far[b], far[a]], t: [0, 0, 1, 1], u: [0, 1, 1, 0],
  }));
}

/** Myke skrå ovenlysstråler ned gjennom glasstaket i vinterhagen (The Conservatory). */
function conservatoryShaftQuads(level) {
  if (level.theme !== 'conservatory') return [];
  const out = [];
  const midZ = Math.floor(level.h / 2);
  const xs = [Math.floor(level.w * 0.28), Math.floor(level.w * 0.5), Math.floor(level.w * 0.72)];
  for (const cx of xs) {
    for (const cz of [midZ - 4, midZ + 4]) {
      if (getTile(level, cx, cz) !== TILE.FLOOR && getTile(level, cx, cz) !== TILE.WATER) continue;
      const top = ceilingAt(level, cx, cz) - 0.15;
      const bot = floorAt(level, cx, cz) + 0.1;
      const drop = top - bot;
      if (drop < 3) continue;
      const driftX = drop * 0.22, driftZ = drop * 0.14;
      const hw = 1.4, hd = 1.1;
      const hi = [[cx - hw, top, cz - hd], [cx + hw, top, cz - hd], [cx + hw, top, cz + hd], [cx - hw, top, cz + hd]];
      const lo = hi.map(([px, , pz]) => [px + driftX, bot, pz + driftZ]);
      for (const [a, b] of [[0, 1], [3, 2], [0, 3], [1, 2]]) {
        out.push({ pts: [hi[a], hi[b], lo[b], lo[a]], t: [0, 0, 1, 1], u: [0, 1, 1, 0] });
      }
    }
  }
  return out;
}

/** Farge og styrke for lysstrålene i rommet (solvindu, kinoprojektor eller vinterhage-taklys), eller null. */
export function shaftTint(level) {
  const sun = skyOf(level).sun;
  if (sun) return { color: sun.color ?? '#fff4dc', strength: sun.strength ?? 1, daylight: true };
  if (level.theme === 'conservatory') return { color: '#e2f4ea', strength: 1.05, daylight: false };
  if ((level.objects ?? []).some((o) => o.id === 'projectorbooth' && !o.off) && (level.objects ?? []).some((o) => o.id === 'cinemascreen')) {
    return { color: '#fff4dc', strength: 2.2, daylight: false };
  }
  return null;
}

/**
 * Sidene i strålene: [{ pts: [[x, y, z] × 4], t: [0 ved kilden … 1 ved målet] × 4, u: [0 … 1 på tvers] × 4 }].
 */
export function shaftQuads(level) {
  const out = [...cinemaBeamQuads(level), ...conservatoryShaftQuads(level)];
  const sun = skyOf(level).sun;
  if (!sun) return out;
  for (const win of windowPanes(level)) {
    const patch = sunPatch(level, win, sun);
    if (!patch) continue;
    const { dir, reach } = sunRay(win, sun);
    const low = win.sill - win.floor;
    const top = low + patch.top * (win.head - win.sill);
    const heights = [low, low, top, top]; // samme rekkefølge som flekkens hjørner
    const floorAtPt = patch.points.map(([x, z]) => [x, win.floor + 0.004, z]);
    const glass = patch.points.map(([x, z], k) => [x - dir[0] * heights[k] * reach, win.floor + heights[k], z - dir[1] * heights[k] * reach]);
    for (const [a, b] of [[0, 1], [3, 2], [0, 3], [1, 2]]) {
      out.push({ pts: [glass[a], glass[b], floorAtPt[b], floorAtPt[a]], t: [0, 0, 1, 1], u: [0, 1, 1, 0] });
    }
  }
  return out;
}
