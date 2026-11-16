// Speilene over vaskene (world/mirrors.js): glasset står foran veggen bak speilet, vendt inn i rommet, i speilets høyde.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { mirrorPanes, createMirrors } from '../src/world/mirrors.js';

const room = (objects) => {
  const l = createLevel({ theme: 'hotel', w: 8, h: 8, height: 3 });
  for (let z = 1; z < 7; z++) for (let x = 1; x < 7; x++) l.tiles[z * 8 + x] = TILE.FLOOR;
  l.objects = objects;
  return l;
};

describe('speilene (world/mirrors.js)', () => {
  it('glasset står like foran veggen, vendt inn i rommet, for hver retning', () => {
    const cases = [[{ id: 'mirror', x: 3, z: 1, rot: 0 }, [0, 1], (p) => p.z - 1], [{ id: 'mirror', x: 6, z: 3, rot: 1 }, [-1, 0], (p) => 7 - p.x],
      [{ id: 'mirror', x: 3, z: 6, rot: 2 }, [0, -1], (p) => 7 - p.z], [{ id: 'mirror', x: 1, z: 3, rot: 3 }, [1, 0], (p) => p.x - 1]]; // avstanden fra veggflaten
    for (const [o, facing, fromWall] of cases) {
      const [p] = mirrorPanes(room([{ id: 'sink', x: o.x, z: o.z, rot: o.rot }, o]));
      expect([p.fx, p.fz]).toEqual(facing);
      expect(fromWall(p)).toBeGreaterThan(0.02); // foran glasset
      expect(fromWall(p)).toBeLessThan(0.08); // men inntil veggen
      expect(p.y).toBeGreaterThan(1.4);
      expect(p.y).toBeLessThan(1.8);
    }
  });

  it('rom uten speil får ingen speiling', () => {
    expect(createMirrors(room([{ id: 'sink', x: 3, z: 1, rot: 0 }]))).toBeNull();
    const mirrors = createMirrors(room([{ id: 'mirror', x: 3, z: 1, rot: 0 }]));
    expect(mirrors).not.toBeNull();
    mirrors.dispose();
  });
});
