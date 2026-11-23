// Gjenstander i en annen størrelse (core/object-scale.js) og spesialrommene med feil skala (gen/special-rooms-scale.js).
import { describe, it, expect } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { OBJECTS, objectPose, objectFits } from '../src/core/objects.js';
import { objectSize, scaleFromJSON, legColliders } from '../src/core/object-scale.js';
import { levelToJSON, levelFromJSON } from '../src/core/serialize.js';
import { moveCircle } from '../src/world/collision.js';
import { applySpecial } from '../src/gen/specials.js';
import { GIANT, DOLL } from '../src/gen/special-rooms-scale.js';
import { ceilingAt } from '../src/core/heights.js';
import { mulberry32 } from '../src/core/rng.js';
import { autoLights } from '../src/core/ops.js';

const K = GIANT.SCALE;

/** Et lite rom der man starter (x 1–3) og en dør inn til et stort rom (x 5 og østover): spesialrommet kommer aldri der man starter. */
function hall(w = 20, h = 14, theme = 'hotel') {
  const l = createLevel({ theme, w, h, height: 2.8 });
  for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) if (x !== 4) l.tiles[z * l.w + x] = TILE.FLOOR;
  l.tiles[6 * l.w + 4] = TILE.DOOR;
  l.spawn = { x: 2.5, z: 2.5, a: 0 };
  return l;
}

describe('o.scale', () => {
  it('posituren: utstrekning, høyde på veggen og flaten oppå følger størrelsen', () => {
    const l = hall();
    const table = { id: 'cafetable', x: 8, z: 6, rot: 0, off: [0.5, 0.5], scale: K };
    const mug = { id: 'mug', x: 8, z: 6, rot: 0, off: [0.5, 0.5], scale: K };
    l.objects = [table, mug];
    const p = objectPose(l, table);
    expect(p.w).toBeCloseTo(OBJECTS.cafetable.size[0] * K);
    expect(p.h).toBeCloseTo(OBJECTS.cafetable.size[1] * K);
    expect(objectPose(l, mug).y).toBeCloseTo(OBJECTS.cafetable.surface * K); // oppå den store bordplaten
    expect(objectSize(mug)[1]).toBeCloseTo(OBJECTS.mug.size[1] * K);
    const clock = { id: 'clock', x: 8, z: 1, rot: 0, scale: 2 };
    expect(objectPose({ ...l, objects: [clock] }, clock).y).toBeCloseTo(OBJECTS.clock.lift * 2);
  });

  it('kjempebordet: man går under platen, men ikke gjennom foten', () => {
    const l = hall();
    const table = { id: 'cafetable', x: 8, z: 6, rot: 0, off: [0.5, 0.5], scale: K, legs: 'center' };
    l.objects = [table];
    const p = objectPose(l, table);
    expect(p.y + p.h - 0.06 * K).toBeGreaterThan(1.75); // platen over hodet
    // Gjennom bordet langs z = 6.4 (ved siden av foten i midten, x = 9): rett under platen.
    expect(moveCircle(l, 6.5, 6.4, 5, 0, 0.28, true, 0)[0]).toBeGreaterThan(11);
    // Rett mot foten stopper man.
    expect(moveCircle(l, 9, 4, 0, 6, 0.28, true, 0)[1]).toBeLessThan(7);
    expect(legColliders(p, 'corners', K)).toHaveLength(5);
    // Uten bein: hele bordet stenger.
    l.objects = [{ ...table, legs: undefined }];
    expect(moveCircle(l, 6.5, 6.4, 5, 0, 0.28, true, 0)[0]).toBeLessThan(8.1);
  });

  it('lagres i rommet og leses tilbake; ugyldige verdier forsvinner', () => {
    const l = hall();
    l.objects = [{ id: 'cafechair', x: 8, z: 4, rot: 1, scale: K, legs: 'corners' }, { id: 'tv', x: 12, z: 8, rot: 0, scale: 0.3 }];
    const back = levelFromJSON(levelToJSON(l));
    expect(back.objects).toEqual(l.objects);
    expect(scaleFromJSON({ scale: 99, legs: 'wings' })).toEqual({});
    expect(scaleFromJSON({ scale: 1 })).toEqual({});
    expect(scaleFromJSON({ scale: '0.5' })).toEqual({ scale: 0.5 });
  });
});

describe('rommene med feil skala', () => {
  it('kjempemøblene: høyt tak, et bord man går under, stoler høyere enn en selv, alt får plass', () => {
    const l = hall();
    autoLights(l, { spacing: 3 });
    expect(applySpecial(l, mulberry32(3), 'giantroom')).toBe('giantroom');
    const big = l.objects.filter((o) => o.scale === K);
    expect(big.find((o) => o.id === 'cafetable')).toMatchObject({ legs: 'center' });
    expect(big.filter((o) => o.id === 'cafechair').length).toBeGreaterThanOrEqual(2);
    for (const o of big) {
      expect(objectFits(l, o), o.id).toBe(true);
      const p = objectPose(l, o);
      expect(p.y + p.h, o.id).toBeLessThan(ceilingAt(l, o.x, o.z));
    }
    // Taket er vanlig (minst GIANT.CEILING): stolene når nesten opp.
    expect(ceilingAt(l, big[0].x, big[0].z)).toBeLessThan(3.5);
  });

  it('dukkehuset: en stue i miniatyr der alt står uten å gå i hverandre', () => {
    const l = hall(16, 12, 'office');
    expect(applySpecial(l, mulberry32(5), 'dollhouse')).toBe('dollhouse');
    const small = l.objects.filter((o) => o.scale === DOLL);
    expect(small.length).toBeGreaterThanOrEqual(5);
    for (const o of small) expect(objectFits(l, o), o.id).toBe(true);
    const tv = small.find((o) => o.id === 'tv');
    const bench = small.find((o) => o.id === 'tvbench');
    if (tv && bench) expect(objectPose(l, tv).y).toBeCloseTo(OBJECTS.tvbench.surface * DOLL); // TV-en står på benken
  });
});
