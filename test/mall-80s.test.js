import { describe, expect, it } from 'vitest';
import { generateLevel } from '../src/gen/index.js';
import { bedsLevel } from '../src/gen/scene-beds.js';
import { passageLevel } from '../src/gen/scene-passage.js';
import { showroomLevel } from '../src/gen/scene-middle.js';
import { buildWorldMeshes } from '../src/world/world-meshes.js';
import { buildProp } from '../src/world/props.js';
import { OBJECTS } from '../src/core/objects.js';
import { mulberry32 } from '../src/core/rng.js';

describe('1985 mall visual upgrade', () => {
  it('bygger neon-balkonger, messingdetaljer og atriumbannere for kjøpesenteret', () => {
    const level = generateLevel({ theme: 'mall', w: 56, h: 40, seed: 1985, layout: 'gallery' });
    const { meshes } = buildWorldMeshes(level);
    expect(meshes.mallNeonPink.vertexCount).toBeGreaterThan(0);
    expect(meshes.mallNeonTeal.vertexCount).toBeGreaterThan(0);
    expect(meshes.mallBrass.vertexCount).toBeGreaterThan(0);
    expect(meshes.mallBanners.vertexCount).toBeGreaterThan(0);
    for (const key of ['mallNeonPink', 'mallNeonTeal', 'mallBrass', 'mallBanners']) {
      expect(meshes[key].pos.every(Number.isFinite)).toBe(true);
    }
  });

  it('plasserer 1985-rekvisitter i kjøpesenteret og bygger gyldig geometri uten NaN', () => {
    const level = generateLevel({ theme: 'mall', w: 56, h: 40, seed: 1985, layout: 'gallery' });
    const ids = new Set(level.objects.map((o) => o.id));
    expect(ids.has('malldirectory')).toBe(true);
    expect(ids.has('payphone')).toBe(true);
    expect(ids.has('mallclock')).toBe(true);
    for (const id of ['malldirectory', 'payphone', 'mallclock']) {
      expect(OBJECTS[id]).toBeTruthy();
      const built = buildProp(id);
      expect(built.length).toBeGreaterThan(0);
      for (const part of built) {
        const pos = part.geometry.attributes.position.array;
        expect(pos.length).toBeGreaterThan(0);
        expect(Array.from(pos).every(Number.isFinite)).toBe(true);
      }
    }
  });

  it('plasserer 1985-rekvisitter i Noclip-kjøpesenternivåene (8, 19 og 48)', () => {
    const l8 = bedsLevel(mulberry32(8), 'Nivå 8');
    const l19 = passageLevel(mulberry32(19), 'Nivå 19');
    const l48 = showroomLevel(mulberry32(48), 'Nivå 48');
    for (const [lvl, want] of [[l8, ['malldirectory', 'mallclock', 'payphone']], [l19, ['malldirectory', 'mallclock', 'payphone']], [l48, ['malldirectory', 'payphone']]]) {
      const ids = new Set(lvl.objects.map((o) => o.id));
      for (const id of want) expect(ids.has(id), `${lvl.name} missing ${id}`).toBe(true);
    }
  });
});
