import { describe, it, expect } from 'vitest';
import { LIGHT, TILE, getTile } from '../src/core/level.js';
import { flickerGroup } from '../src/world/lighting.js';
import { menuRoom, menuShot } from '../src/gen/menu-room.js';

const lamps = (level) => {
  const out = [];
  level.lights.forEach((state, i) => state !== LIGHT.NONE && out.push({ state, x: i % level.w, z: Math.floor(i / level.w) }));
  return out;
};

describe('utsikten bak hovedmenyen', () => {
  it('er lik hver gang og bruker betongbyen', () => {
    const a = menuRoom();
    const b = menuRoom();
    expect(Array.from(a.tiles)).toEqual(Array.from(b.tiles));
    expect(Array.from(a.lights)).toEqual(Array.from(b.lights));
    expect(a.theme).toBe('concrete');
    expect(a.flight).toBeTruthy();
    expect(a.flight.blocks.length).toBeGreaterThan(0);
  });

  it('har blafrende lys i ulike grupper bak kameraet', () => {
    const all = lamps(menuRoom());
    const flicker = all.filter((l) => l.state === LIGHT.FLICKER);
    expect(new Set(flicker.map((l) => flickerGroup(l.x, l.z))).size).toBeGreaterThanOrEqual(2);
  });

  it('har lys bare over gulv', () => {
    const level = menuRoom();
    for (const { x, z } of lamps(level)) expect(getTile(level, x, z)).toBe(TILE.FLOOR);
  });

  it('kameraet holder seg trygt på balkongen', () => {
    const level = menuRoom();
    for (let t = 0; t < 200; t += 0.5) {
      for (const [px, py] of [[-1, -1], [1, 1]]) {
        const { x, y, z } = menuShot(t, px, py);
        expect(y).toBeGreaterThan(level.flight.floor + 1);
        expect(y).toBeLessThan(level.flight.roof);
        for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
          expect(getTile(level, Math.floor(x + dx), Math.floor(z + dz))).toBe(TILE.FLOOR);
        }
      }
    }
  });

  it('kameraet ser ut over byen til høyre for menykortet', () => {
    const { yaw } = menuShot(0);
    expect(yaw).toBeGreaterThan(-Math.PI / 2);
    expect(yaw).toBeLessThan(-Math.PI / 2 + 0.4);
  });
});
