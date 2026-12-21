// Fasaden i betongbyen (world/props-city.js, gjenstanden towerface i katalogen). Nivå 79 var et utsiktsnivå bygget med
// gen/overlook-city.js; nå er det gateplanet i byen (gen/city-street.js), testet i test/city-levels.test.js.
import { describe, expect, it } from 'vitest';
import { facadeGroups, faceSpec } from '../src/world/props-city.js';

describe('fasaden i betongbyen (world/props-city.js)', () => {
  it('fasaden: tente og mørke vinduer, trappetårn med dør ut på gangbroen, og nøkkelen er stabil', () => {
    const spec = faceSpec('towerface:9:150:0:7:30:4:123:1');
    expect(spec).toMatchObject({ L: 9, H: 15, style: 0, core: 4, door: 12.3, ground: true });
    const groups = facadeGroups(spec);
    const lit = groups.filter((g) => g.unlit);
    expect(lit.length).toBeGreaterThan(1);
    expect(groups.every((g) => g.overhang)).toBe(true);
    expect(facadeGroups(faceSpec('towerface:9:150:0:7:30:4:123:1')).map((g) => g.geoms.length)).toEqual(groups.map((g) => g.geoms.length));
    for (const style of [0, 1, 2]) expect(facadeGroups(faceSpec(`towerface:7:120:${style}:3:0:-99:0:0`)).filter((g) => g.unlit)).toEqual([]);
  });
});
