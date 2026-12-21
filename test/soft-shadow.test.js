// Myke skyggekanter i lyskartene (world/soft-shadow.js, world/lighting.js sampleFresh): grafikkplanen, fase 2.
import { describe, it, expect } from 'vitest';
import { lampSpread, lampVisibility, SOFT } from '../src/world/soft-shadow.js';
import { createLevel, setLight, TILE, LIGHT } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { collectLights, createLightField } from '../src/world/lighting.js';
import { getTheme } from '../src/core/themes.js';

describe('soft shadows', () => {
  it('the lit part of a fixture stays inside its own cell', () => {
    expect(lampSpread({ size: [1.2, 0.04, 0.6] })).toEqual([SOFT.MAX, 0.6 / 2 * SOFT.SHARE]);
    expect(lampSpread(undefined)).toEqual([0, 0]);
  });

  it('counts how much of the lamp is seen, and checks only three points where all agree', () => {
    const l = { x: 0, z: 0, spread: [0.4, 0.2] };
    let calls = 0;
    expect(lampVisibility(() => (calls++, true), l)).toBe(1);
    expect(calls).toBe(3);
    expect(lampVisibility(() => false, l)).toBe(0);
    expect(lampVisibility((x) => x > 0.1, l)).toBeCloseTo(2 / 5, 9); // bare de to hjørnene på høyre side
    expect(lampVisibility(() => true, { x: 0, z: 0, spread: [0, 0] })).toBe(1);
  });

  // Et rom med et veggstykke mellom lampen og gulvet bak det: skyggen bak veggenden får en halvskygge i lyskartet.
  const room = () => {
    const level = createLevel({ w: 14, h: 14, height: 3, theme: 'office' });
    fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 12, z1: 12 }), TILE.FLOOR);
    fillTiles(level, rectIndices(level, { x0: 7, z0: 1, x1: 7, z1: 6 }), TILE.WALL);
    setLight(level, 5, 6, LIGHT.ON);
    return level;
  };

  it('lights carry the fixture size, and the lightmap gets a penumbra behind a wall end', () => {
    const level = room();
    const [lamp] = collectLights(level);
    expect(lamp.spread[0]).toBeGreaterThan(0);
    const field = createLightField(level, getTheme(level.theme));
    const along = [];
    for (let z = 4; z <= 10; z += 0.1) along.push([field.sampleFresh(9.5, 0, z, 0, 1, 0)[0], field.sample(9.5, 0, z, 0, 1, 0)[0]]);
    const fresh = along.map(([f]) => f);
    const [lo, hi] = [Math.min(...fresh), Math.max(...fresh)];
    expect(hi).toBeGreaterThan(lo * 2); // det er skygge bak veggen
    // Lyskartet går gjennom mellomverdier der vertekslyset hopper.
    const between = fresh.filter((v) => v > lo + (hi - lo) * 0.15 && v < lo + (hi - lo) * 0.85);
    expect(between.length).toBeGreaterThan(2);
    // Vertekslyset har én siktlinje: bare helt lys eller helt skygge langs den samme linjen.
    const sharp = along.map(([, s]) => s);
    expect(sharp.filter((v) => v > lo + (hi - lo) * 0.15 && v < lo + (hi - lo) * 0.85).length).toBeLessThan(between.length);
  });
});
