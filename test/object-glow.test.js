// Deler som lyser av seg selv uten eget materiale (world/object-glow.js): den tente bordlampen på nivå 59 i Noclip.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { splitAt, glowingParts } from '../src/world/object-glow.js';
import { OBJECTS, glowSources } from '../src/core/objects.js';
import { createLevel, TILE } from '../src/core/level.js';

// To trekanter: en nede (y 0–0,1) og en oppe (y 0,4–0,5).
function geometry() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0.1, 0, 0, 0.4, 0, 1, 0.4, 0, 0, 0.5, 0], 3));
  g.setIndex([0, 1, 2, 3, 4, 5]);
  return g;
}
const part = () => ({ geometry: geometry(), map: null, arm: null, color: new THREE.Color(1, 1, 1), alphaTest: 0, side: THREE.FrontSide });

describe('deler som lyser', () => {
  it('trekantene deles etter midtpunktet: under og over høyden', () => {
    expect(splitAt(geometry(), 0.28)).toEqual([[0, 1, 2], [3, 4, 5]]);
    expect(splitAt(geometry(), 0.6)).toEqual([[0, 1, 2, 3, 4, 5], []]);
  });

  it('delen over lyser selv (unlit, varmere), foten tar lyset fra rommet, og resultatet deles mellom gjenstandene', () => {
    const parts = [part()];
    const out = glowingParts(parts, 0.28);
    expect(out.map((p) => !!p.unlit)).toEqual([false, true]);
    expect(Array.from(out[1].geometry.index.array)).toEqual([3, 4, 5]);
    expect(out[1].color.r).toBeGreaterThan(out[1].color.b);
    expect(parts[0].color.toArray()).toEqual([1, 1, 1]); // modellens farge er urørt
    expect(glowingParts(parts, 0.28)).toBe(out);
    expect(glowingParts([part()], 0.6).map((p) => !!p.unlit)).toEqual([false]);
  });

  it('den tente bordlampen: samme modell, lyset sitter inne i skjermen', () => {
    const lit = OBJECTS.tablelamplit;
    expect(lit.file).toBe(OBJECTS.tablelamp.file);
    expect(lit.glowFrom).toBeLessThan(lit.glowAt);
    expect(lit.glowAt).toBeLessThan(lit.size[1]);
    const level = createLevel({ theme: 'hotel', w: 4, h: 4 });
    level.tiles.fill(TILE.FLOOR);
    level.objects = [{ id: 'tablelamplit', x: 1, z: 1, rot: 0 }];
    const [g] = glowSources(level);
    expect(g).toMatchObject({ cx: 1, cz: 1, lamp: true });
  });
});
