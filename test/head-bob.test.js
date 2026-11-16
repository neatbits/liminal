// Innstillingen Head bob (view3d/walker.js HEAD_BOB, settings.headBob): hvor mye blikket går opp og ned når man går.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createLevel, TILE } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { getTheme } from '../src/core/themes.js';
import { DEFAULT_SETTINGS } from '../src/core/storage.js';
import { Walker, HEAD_BOB } from '../src/view3d/walker.js';

/** Hvor mye kameraet går opp og ned (m) mens man går rett fram i et rom. */
function bob(headBob) {
  const level = createLevel({ theme: 'office', w: 40, h: 8 });
  fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 38, z1: 6 }), TILE.FLOOR);
  const walker = new Walker();
  walker.reset(level, { x: 2.5, z: 3.5, a: -Math.PI / 2 }); // mot +x
  walker.headBob = headBob;
  const camera = new THREE.PerspectiveCamera();
  const input = { forward: 1, strafe: 0, running: false, consumeLook: () => [0, 0] };
  const ys = [];
  for (let i = 0; i < 240; i++) {
    walker.update(1 / 60, input, level, getTheme('office'));
    walker.applyToCamera(camera);
    if (i > 60) ys.push(camera.position.y); // etter at man har kommet opp i fart
  }
  return Math.max(...ys) - Math.min(...ys);
}

describe('Head bob', () => {
  it('full er som før, reduced mindre, og off holder blikket i ro', () => {
    expect(DEFAULT_SETTINGS.headBob).toBe('full');
    const [full, reduced, off] = ['full', 'reduced', 'off'].map((k) => bob(HEAD_BOB[k]));
    expect(full).toBeGreaterThan(0.01);
    expect(reduced).toBeCloseTo(full * HEAD_BOB.reduced, 4);
    expect(off).toBeLessThan(1e-9);
  });
});
