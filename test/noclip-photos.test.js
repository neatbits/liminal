// Bildene i Noclip (gen/noclip-photos.js): tatt på noen nivåer, henger innrammet på et senere.
import { describe, it, expect } from 'vitest';
import { PHOTOS, PHOTO, photoFrom, takesPhoto, placePhoto, viewDepth } from '../src/gen/noclip-photos.js';
import { makeZone } from '../src/gen/zones.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { createLevel, TILE } from '../src/core/level.js';
import { OBJECTS, objectFits } from '../src/core/objects.js';
import { FACING } from '../src/core/object-pose.js';
import { reachableCells } from '../src/gen/tapes.js';
import { buildProp } from '../src/world/props.js';

const ROOMS = ['backrooms', 'office', 'hotel', 'school', 'ward', 'basement', 'mall', 'pool', 'playroom', 'garage', 'airport', 'library', 'bookstacks', 'arcade', 'subway', 'supermarket', 'cinema'];

describe('bildene i Noclip', () => {
  it('hvert bilde henger godt over tjue nivåer etter at det ble tatt, i vanlige nivåer med vegger', () => {
    expect(PHOTOS.length).toBeGreaterThanOrEqual(4);
    for (const [from, at] of PHOTOS) {
      expect(at - from).toBeGreaterThanOrEqual(20);
      expect(photoFrom(at)).toBe(from);
      expect(takesPhoto(from)).toBe(true);
      for (const d of [from, at]) expect(ROOMS, `nivå ${d}`).toContain(NOCLIP_LEVELS[d - 1].theme);
    }
    expect(photoFrom(1)).toBe(null);
    expect(PHOTO.AFTER).toBeGreaterThan(5);
  });

  it('henger på en vegg man når, med gulv foran, i øyehøyde', { timeout: 60000 }, () => {
    for (const [from, at] of PHOTOS) {
      const { level, entry } = makeZone({ index: at - 1, letter: at - 1 });
      const photos = level.objects.filter((o) => o.id === 'photo');
      expect(photos, `nivå ${at}`).toHaveLength(1);
      const o = photos[0];
      expect(o.from).toBe(from);
      const [fx, fz] = FACING[o.rot];
      expect(level.tiles[(o.z - fz) * level.w + o.x - fx]).toBe(TILE.WALL);
      expect(level.tiles[(o.z + fz) * level.w + o.x + fx]).toBe(TILE.FLOOR);
      const reach = reachableCells(level, 1.5, (entry ?? level.spawn.z) + 1.5);
      expect(reach[o.z * level.w + o.x], `nivå ${at}`).toBeTruthy();
      expect(objectFits(level, o)).toBe(true);
      expect(OBJECTS.photo.lift).toBeGreaterThan(1);
    }
  });

  it('placePhoto: midt på en vegg i et enkelt rom, og ingenting uten vegg å henge på', () => {
    const l = createLevel({ theme: 'office', w: 12, h: 10 });
    for (let z = 1; z < 9; z++) for (let x = 1; x < 11; x++) l.tiles[z * l.w + x] = TILE.FLOOR;
    const o = placePhoto(l, [5, 5], 9);
    expect(o).toMatchObject({ id: 'photo', from: 9 });
    expect(l.objects).toContain(o);
    const tiny = createLevel({ theme: 'office', w: 3, h: 3 });
    tiny.tiles[4] = TILE.FLOOR;
    expect(placePhoto(tiny, [1, 1], 9)).toBe(null);
  });

  it('bildet tas ikke rett i en vegg: hvor langt man ser fram', () => {
    const l = createLevel({ theme: 'office', w: 12, h: 10 });
    for (let z = 1; z < 9; z++) for (let x = 1; x < 11; x++) l.tiles[z * l.w + x] = TILE.FLOOR;
    expect(viewDepth(l, 1.5, 5.5, -Math.PI / 2)).toBeGreaterThanOrEqual(PHOTO.DEPTH); // østover langs rommet
    expect(viewDepth(l, 10.5, 5.5, -Math.PI / 2)).toBeLessThan(1); // rett i veggen
  });

  it('rammen har bildet som egen del', () => {
    const parts = buildProp('photo');
    expect(parts.filter((p) => p.photo)).toHaveLength(1);
    expect(parts.length).toBeGreaterThan(1);
  });
});
