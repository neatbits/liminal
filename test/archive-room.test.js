import { describe, it, expect } from 'vitest';
import { archiveRoomLevel } from '../src/gen/archive-room.js';
import { CITY_ARCHIVE } from '../src/gen/city-archive.js';
import { objectFits } from '../src/core/objects.js';
import { LIGHT } from '../src/core/level.js';

describe('Meridian Municipal Archive 3D-rom (gen/archive-room.js)', () => {
  it('viser bare 1 funnet plakett og 11 låste/tomme plasser ved 1/12', () => {
    const level = archiveRoomLevel([1]);
    expect(level.objects.filter((o) => o.id === 'cityplaque')).toHaveLength(1);
    expect(level.objects.filter((o) => o.id === 'archiveslot')).toHaveLength(3);
    expect(level.objects.filter((o) => o.id === 'cityblueprint')).toHaveLength(0);
    expect(level.objects.filter((o) => o.id === 'pc' && o.cityArchive)).toHaveLength(0);
    expect(level.objects.filter((o) => o.id === 'pc' && o.archiveLocked)).toHaveLength(4);
    expect(level.objects.some((o) => o.id === 'boombox')).toBe(true);
    expect(level.objects.some((o) => o.id === 'archiveprojector')).toBe(true);
    expect(level.objects.some((o) => o.id === 'tripodscreen')).toBe(true);
    expect(level.objects.some((o) => o.id === 'uvmark')).toBe(true);
    for (const o of level.objects) expect(objectFits(level, o), `${o.id} at ${o.x},${o.z}`).toBe(true);
  });

  it('fyller alle 12 plasser (4 plaketter, 4 blåkopier, 4 aktive CRT-PC-er) og tenner flere lys ved 12/12', () => {
    const l1 = archiveRoomLevel([1]);
    const l12 = archiveRoomLevel(CITY_ARCHIVE.map((r) => r.id));
    expect(l12.objects.filter((o) => o.id === 'cityplaque')).toHaveLength(4);
    expect(l12.objects.filter((o) => o.id === 'archiveslot')).toHaveLength(0);
    expect(l12.objects.filter((o) => o.id === 'cityblueprint')).toHaveLength(4);
    expect(l12.objects.filter((o) => o.id === 'pc' && o.cityArchive)).toHaveLength(4);
    expect(l12.objects.filter((o) => o.id === 'pc' && o.archiveLocked)).toHaveLength(0);
    const lights1 = l1.lights.filter((x) => x === LIGHT.ON).length;
    const lights12 = l12.lights.filter((x) => x === LIGHT.ON).length;
    expect(lights12).toBeGreaterThan(lights1);
    for (const o of l12.objects) expect(objectFits(l12, o), `${o.id} at ${o.x},${o.z}`).toBe(true);
  });
});
