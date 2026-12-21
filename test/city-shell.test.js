import { describe, it, expect } from 'vitest';
import { createLevel, setTile, TILE } from '../src/core/level.js';
import { OPEN } from '../src/core/sky-cells.js';
import { shellOf, addShell } from '../src/world/city-shell.js';
import { cityAroundSpec } from '../src/world/city-around.js';

// Et kart på 20 × 12 med en sal (x 2–7, z 2–7) og en gang ut av kartet mot vest (z 4, x 0–1), resten massiv vegg.
function wing() {
  const level = createLevel({ theme: 'office', w: 20, h: 12, height: 3 });
  for (let z = 2; z < 8; z++) for (let x = 2; x < 8; x++) setTile(level, x, z, TILE.FLOOR);
  for (let x = 0; x < 2; x++) setTile(level, x, 4, TILE.FLOOR);
  level.meta[1 * level.w + 4] |= 1;
  return level;
}

/** Hvor mange meter av kanten (n ut) har fasade. */
const faced = (walls, nx, nz) => walls.filter((w) => w[4] === nx && w[5] === nz).reduce((s, w) => s + Math.abs(w[2] - w[0]) + Math.abs(w[3] - w[1]), 0);

describe('the shell around a level in the city (world/city-shell.js)', () => {
  it('faces out along the edge of the map, except where the way out goes', () => {
    const level = wing();
    const { walls } = shellOf(level, 4);
    expect(faced(walls, 0, -1)).toBe(20);
    expect(faced(walls, 0, 1)).toBe(20);
    expect(faced(walls, 1, 0)).toBe(12);
    expect(faced(walls, -1, 0)).toBe(11); // gangen ut mot vest
    expect(walls).toContainEqual([0, 0, 0, 4, -1, 0]);
    expect(walls).toContainEqual([0, 5, 0, 12, -1, 0]);
  });

  it('roofs the whole level', () => {
    const { roofs } = shellOf(wing(), 4);
    expect(roofs.reduce((s, [x0, z0, x1, z1]) => s + (x1 - x0) * (z1 - z0), 0)).toBe(20 * 12);
  });

  it('ends at the seams in Noclip, with a wall there except where the corridor goes through', () => {
    const level = wing();
    const { walls, roofs } = shellOf(level, 4, [1, 18]);
    expect(roofs.reduce((s, [x0, z0, x1, z1]) => s + (x1 - x0) * (z1 - z0), 0)).toBe(17 * 12);
    for (const [x0, , x1] of roofs) expect(x0 >= 1 && x1 <= 18).toBe(true);
    expect(walls).toContainEqual([1, 0, 1, 4, -1, 0]);
    expect(walls).toContainEqual([1, 5, 1, 12, -1, 0]);
    expect(walls).toContainEqual([18, 0, 18, 12, 1, 0]);
    expect(faced(walls, 0, -1)).toBe(17);
  });

  it('leaves the terraces out in the open: no roof over them and no facade in front', () => {
    const level = wing();
    for (let x = 10; x < 14; x++) {
      for (let z = 0; z < 3; z++) {
        setTile(level, x, z, TILE.FLOOR);
        level.ceilings[z * level.w + x] = OPEN;
      }
    }
    const { walls, roofs } = shellOf(level, 4);
    for (const [x0, z0, x1] of roofs) expect(z0 < 3 && x1 > 10 && x0 < 14).toBe(false);
    expect(faced(walls, 0, -1)).toBe(16);
    expect(walls).toContainEqual([0, 0, 10, 0, 0, -1]);
    expect(walls).toContainEqual([14, 0, 20, 0, 0, -1]);
  });

  it('builds outward-facing quads and goes with the city around a room', () => {
    const level = wing();
    const shell = shellOf(level, 4);
    const out = { p: [], n: [], tri: [], vertex(p, n) { this.p.push(p); this.n.push(n); return this.p.length - 1; }, quad(a, b, c, d) { this.tri.push([a, b, c], [a, c, d]); } };
    addShell(out, shell, 1);
    expect(out.tri.length).toBeGreaterThan(0);
    for (const [a, b, c] of out.tri) {
      const [pa, pb, pc] = [out.p[a], out.p[b], out.p[c]];
      const u = pb.map((v, k) => v - pa[k]);
      const v = pc.map((q, k) => q - pa[k]);
      const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const n = out.n[a];
      expect(cross[0] * n[0] + cross[1] * n[1] + cross[2] * n[2]).toBeGreaterThan(0);
    }
    expect(cityAroundSpec(level).shell.top).toBeGreaterThan(3);
  });
});
