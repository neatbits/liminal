// Kastbare smågjenstander rundt i Noclip og Pool Day (core/throw-targets.js, gen/noclip-throwables.js, world/props-throw.js).
import { describe, expect, it } from 'vitest';
import { OBJECTS, poser } from '../src/core/objects.js';
import { createLevel, TILE, WATER_SURFACE } from '../src/core/level.js';
import { collectTargets, checkThrowHit, throwLabel } from '../src/core/throw-targets.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { poolDayLevel } from '../src/gen/pool-day.js';

describe('kastbare smågjenstander i Noclip og Pool Day', () => {
  it('alle nye kastbare gjenstander finnes i katalogen med fysikk og etikett', () => {
    for (const id of ['paperball', 'beachball', 'snowball', 'arcball', 'coin', 'pebble', 'golfball', 'playball', 'dryduck', 'basketball']) {
      expect(OBJECTS[id]?.throwable, id).toBe(true);
      expect(throwLabel(id).length, id).toBeGreaterThan(2);
    }
    expect(OBJECTS.beachball.loose.buoyant).toBe(true);
    expect(OBJECTS.dryduck.buoyant).toBe(true);
  });

  it('mål og treff: papirball i bøtta, kulebane, minigolfhull, snøball, mynt og stein i vann', () => {
    const level = createLevel({ w: 20, h: 20, theme: 'office' });
    for (let z = 1; z < 19; z++) for (let x = 1; x < 19; x++) level.tiles[z * 20 + x] = TILE.FLOOR;
    level.tiles[10 * 20 + 10] = TILE.WATER;
    level.objects = [
      { id: 'trashcan', x: 4, z: 4, rot: 0 },
      { id: 'skeeball', x: 8, z: 4, rot: 0 },
      { id: 'golflane', x: 14, z: 8, rot: 0 },
      { id: 'snowlamp', x: 4, z: 12, rot: 0 },
    ];
    const t = collectTargets(level, poser(level));
    expect(t.bins.length).toBe(1);
    expect(t.skeeballs.length).toBe(1);
    expect(t.golfCups.length).toBe(1);
    expect(t.snow.length).toBe(1);

    const b = t.bins[0];
    expect(checkThrowHit('paperball', { x: b.x, y: b.y + 0.2, z: b.z }, { x: b.x, y: b.y - 0.02, z: b.z }, t, level)?.kind).toBe('bin');
    const s = t.skeeballs[0];
    expect(checkThrowHit('arcball', { x: s.x, y: s.y, z: s.z + 0.3 }, { x: s.x, y: s.y + 0.3, z: s.z }, t, level)?.text).toBe('100 points.');
    const g = t.golfCups[0];
    expect(checkThrowHit('golfball', { x: g.x, y: g.y, z: g.z + 0.2 }, { x: g.x, y: g.y, z: g.z }, t, level)?.kind).toBe('golf');
    const sn = t.snow[0];
    expect(checkThrowHit('snowball', { x: sn.x, y: 1.5, z: sn.z + 0.6 }, { x: sn.x, y: 1.5, z: sn.z + 0.1 }, t, level)?.kind).toBe('snow');
    expect(checkThrowHit('coin', { x: 10.5, y: WATER_SURFACE + 0.2, z: 10.5 }, { x: 10.5, y: WATER_SURFACE - 0.1, z: 10.5 }, t, level)?.text).toBe('Make a wish.');
    expect(checkThrowHit('pebble', { x: 10.5, y: WATER_SURFACE + 0.2, z: 10.5 }, { x: 10.5, y: WATER_SURFACE - 0.1, z: 10.5 }, t, level)?.text).toBe('Plop.');
    expect(checkThrowHit('dryduck', { x: 10.5, y: WATER_SURFACE + 0.2, z: 10.5 }, { x: 10.5, y: WATER_SURFACE - 0.1, z: 10.5 }, t, level)?.text).toBe('Squeak.');
  });

  it('alle 8 aktivitetene er på plass i sine respektive Noclip-nivåer og i Pool Day', () => {
    const has = (depth, id) => makeZone({ index: depth - 1, letter: depth - 1 }).level.objects.some((o) => o.id === id && !o.fixed);
    expect(has(2, 'paperball')).toBe(true);
    expect(has(11, 'beachball')).toBe(true);
    expect(has(24, 'coin')).toBe(true);
    expect(has(60, 'arcball')).toBe(true);
    expect(has(65, 'basketball')).toBe(true);
    expect(has(67, 'pebble')).toBe(true);
    expect(has(78, 'pebble')).toBe(true);
    expect(has(94, 'golfball')).toBe(true);
    const z94 = makeZone({ index: 93, letter: 93 });
    const reach94 = walkReach(z94.level, SEAM.S / 2 + 1.5, z94.entry + 1.5);
    const balls94 = z94.level.objects.filter((o) => o.id === 'golfball');
    expect(balls94.length).toBeGreaterThanOrEqual(4);
    for (const b of balls94) expect(reach94[b.z * z94.level.w + b.x], `golfball ${b.x},${b.z}`).toBe(1);
    expect(has(96, 'snowball')).toBe(true);
    expect(poolDayLevel().objects.some((o) => o.id === 'beachball')).toBe(true);
  }, 60000);
});
