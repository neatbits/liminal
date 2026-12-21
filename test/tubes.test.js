import { describe, expect, it } from 'vitest';
import { MeshData } from '../src/world/mesher.js';
import { surfaceChunks } from '../src/world/chunks.js';
import { tube } from '../src/world/tubes.js';
import { createLevel, TILE } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { fillZone } from '../src/core/zones.js';
import { buildRailings } from '../src/world/railings.js';

const verts = (m) => Array.from({ length: m.vertexCount }, (_, i) => m.pos.slice(i * 3, i * 3 + 3));
const normals = (m) => Array.from({ length: m.vertexCount }, (_, i) => m.nrm.slice(i * 3, i * 3 + 3));

describe('runde rør (world/tubes.js)', () => {
  it('sidene ligger på radien, med en normal per hjørne rett ut fra aksen', () => {
    const m = new MeshData().smooth();
    tube(m, [0, 0, 0], [2, 1, 0.5], 0.03, 8);
    expect(m.quadCount).toBe(8);
    expect(m.nrm).toHaveLength(m.vertexCount * 3);
    const len = Math.hypot(2, 1, 0.5);
    const axis = [2 / len, 1 / len, 0.5 / len];
    verts(m).forEach((p, i) => {
      const n = normals(m)[i];
      expect(Math.hypot(...n)).toBeCloseTo(1, 6);
      expect(n[0] * axis[0] + n[1] * axis[1] + n[2] * axis[2]).toBeCloseTo(0, 6);
      const t = p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2];
      const off = [p[0] - axis[0] * t, p[1] - axis[1] * t, p[2] - axis[2] * t];
      expect(Math.hypot(...off)).toBeCloseTo(0.03, 6);
    });
  });

  it('lokkene dekker endene, med normalen langs aksen', () => {
    const m = new MeshData().smooth();
    tube(m, [0, 0, 0], [0, 1, 0], 0.05, 10, [true, true]);
    expect(m.quadCount).toBe(10 + 2 * 5);
    const caps = normals(m).slice(40);
    expect(caps.every((n) => Math.abs(Math.abs(n[1]) - 1) < 1e-9)).toBe(true);
  });

  it('normalene følger med når flatene deles i biter, og vanlige flater får ingen', () => {
    const m = new MeshData().smooth();
    for (let x = 0; x < 300; x++) tube(m, [x * 0.5, 0, 0], [x * 0.5, 1, 0], 0.03, 8);
    const parts = surfaceChunks(m, 16, 1000);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.nrm).toHaveLength(p.vertexCount * 3);
    expect(new MeshData().nrm).toBeNull();
  });
});

describe('rekkverkene som runde rør (world/railings.js)', () => {
  // En plattform på 1,2 m i hjørnet av en hall: vern langs to kanter som møtes i ett hjørne.
  function platform() {
    const level = createLevel({ w: 12, h: 12, height: 3 });
    fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 10, z1: 10 }), TILE.FLOOR);
    fillZone(level, 'floor', rectIndices(level, { x0: 1, z0: 1, x1: 5, z1: 5 }), 1.2);
    return level;
  }

  it('listene og spilene er glatte rør, og hjørnet får én stolpe der begge listene møtes', () => {
    const out = buildRailings(platform(), null);
    expect(out.rail.nrm).toHaveLength(out.rail.vertexCount * 3);
    expect(out.bars.nrm).toHaveLength(out.bars.vertexCount * 3);
    // Hjørnet ute på plattformen (ruten 5,5): vernet på øst- og sørsiden møtes i (5,95, 5,95).
    const corner = verts(out.rail).filter(([x, y, z]) => Math.hypot(x - 5.95, z - 5.95) < 0.07 && y > 1.2);
    const tops = corner.filter(([, y]) => Math.abs(y - corner.reduce((m, p) => Math.max(m, p[1]), 0)) < 1e-6);
    expect(tops.length).toBeGreaterThan(0);
    // Én stolpe: lokket øverst er der én gang (10 sider: 5 firkanter à 4 hjørner, pluss kanten rundt kappen).
    const capCentres = verts(out.rail).filter(([x, y, z]) => Math.hypot(x - 5.95, z - 5.95) < 1e-6 && y === tops[0][1]);
    expect(capCentres.length).toBe(6);
  });
});
