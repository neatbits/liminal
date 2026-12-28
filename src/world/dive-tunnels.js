// Nedsenkede undervannstak / skillevegger i bassenger (`level.diveCeilings`: [{ x0, z0, x1, z1, y }]).
// Bygger veggflatene som henger fra rommets tak ned til `y` (under vannflaten), pluss undersiden av bueåpningen.
// Ren logikk – ingen three.js.
import { TILE, getTile } from '../core/level.js';
import { ceilingAt } from '../core/heights.js';
import { diveCeilingAt } from '../core/dive.js';

const DIRS = [
  { dx: 0, dz: -1, n: [0, 0, -1], L: [1, 0], R: [0, 0], ux: -1, uz: 0 },
  { dx: 0, dz: 1, n: [0, 0, 1], L: [0, 1], R: [1, 1], ux: 1, uz: 0 },
  { dx: -1, dz: 0, n: [-1, 0, 0], L: [0, 0], R: [0, 1], ux: 0, uz: 1 },
  { dx: 1, dz: 0, n: [1, 0, 0], L: [1, 1], R: [1, 0], ux: 0, uz: -1 },
];

export function addDiveTunnels(level, meshes) {
  const list = level.diveCeilings;
  if (!list?.length) return;
  const wall = meshes.wall;
  const ceil = meshes.ceiling;
  for (const b of list) {
    for (let z = b.z0; z <= b.z1; z++) {
      for (let x = b.x0; x <= b.x1; x++) {
        const hi = ceilingAt(level, x, z);
        const lo = b.y;
        // Undersiden av den nedsenkede veggen (sett nedenfra under vann).
        ceil.quad(
          [x, lo, z, x, z],
          [x + 1, lo, z, x + 1, z],
          [x + 1, lo, z + 1, x + 1, z + 1],
          [x, lo, z + 1, x, z + 1],
          [0, -1, 0],
          [0.65, 0.65, 0.65, 0.65],
        );
        // Loddrette ytterflater der naboen er åpent vann/rom (ikke massiv vegg eller annen tunneldel).
        for (const s of DIRS) {
          const nx = x + s.dx;
          const nz = z + s.dz;
          if (getTile(level, nx, nz) === TILE.WALL) continue;
          if (diveCeilingAt(level, nx, nz) !== null) continue;
          const ax = x + s.L[0];
          const az = z + s.L[1];
          const bx = x + s.R[0];
          const bz = z + s.R[1];
          const u0 = ax * s.ux + az * s.uz;
          wall.wall(ax, az, bx, bz, s.n, u0, u0 + 1, lo, hi, [1, 1], { bottom: false, top: true }, 0);
        }
      }
    }
  }
}
