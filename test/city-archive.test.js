import { describe, it, expect } from 'vitest';
import { CITY_ARCHIVE, UV_MARKS } from '../src/gen/city-archive.js';
import { PHOTO_FINDS, matchPhotoFind } from '../src/gen/photo-finds.js';
import { makeZone } from '../src/gen/zones.js';
import { storeLevel } from '../src/gen/noclip.js';
import { objectFits } from '../src/core/objects.js';
import { newAchievements, withFact } from '../src/core/achievements.js';

describe('Byens arkiv (gen/city-archive.js) og feltfotografi (gen/photo-finds.js)', () => {
  it('har 12 unike dokumenter fordelt på by-nivåene (4 plaketter, 4 blåkopier og 4 CRT-terminaler)', () => {
    expect(CITY_ARCHIVE).toHaveLength(12);
    expect(new Set(CITY_ARCHIVE.map((r) => r.id)).size).toBe(12);
    expect(new Set(CITY_ARCHIVE.map((r) => r.depth)).size).toBe(12);
    expect(CITY_ARCHIVE.filter((r) => r.kind === 'terminal')).toHaveLength(4);
    expect(CITY_ARCHIVE.filter((r) => r.kind === 'blueprint')).toHaveLength(4);
    expect(CITY_ARCHIVE.filter((r) => r.kind === 'plaque')).toHaveLength(4);
  });

  it('plasserer alle 12 deler som ekte fysiske gjenstander i de 12 by-nivåene', () => {
    for (const rec of CITY_ARCHIVE) {
      const { level } = makeZone({ index: rec.depth - 1 });
      const obj = level.objects.find((o) => o.cityArchive === rec.id);
      expect(obj, `archive ${rec.code} (${rec.kind}) on level ${rec.depth}`).toBeTruthy();
      expect(objectFits(level, obj), `${rec.code} fits on level ${rec.depth}`).toBe(true);
    }
  });

  it('plasserer UV-arkitektmerket i lageret i Home & Home og på utvalgte Noclip-nivåer', () => {
    const store = storeLevel();
    const uv = store.objects.find((o) => o.id === 'uvmark');
    expect(uv).toBeTruthy();
    expect(objectFits(store, uv)).toBe(true);
    expect(Object.keys(UV_MARKS).length).toBeGreaterThanOrEqual(10);
  });

  it('matcher alle 8 feltfotografi-motiver og gir prestasjoner for arkiv og korktavle', () => {
    expect(PHOTO_FINDS).toHaveLength(8);
    expect(matchPhotoFind({ depth: 0, theme: 'store' })?.id).toBe('storefront');
    expect(matchPhotoFind({ depth: 1, theme: 'yellow' })?.id).toBe('level0');
    expect(matchPhotoFind({ depth: 3, theme: 'subway' })?.id).toBe('metro');
    expect(matchPhotoFind({ depth: 14, theme: 'pool' })?.id).toBe('poolrooms');
    expect(matchPhotoFind({ depth: 38, theme: 'playroom' })?.id).toBe('modelcity');
    expect(matchPhotoFind({ depth: 39, theme: 'concrete' })?.id).toBe('flight');
    expect(matchPhotoFind({ depth: 40, theme: 'concrete' })?.id).toBe('skyline');
    expect(matchPhotoFind({ depth: 100, theme: 'concrete' })?.id).toBe('enddoor');

    let runs = {};
    runs = withFact(runs, { cityArchive: 1 });
    expect(newAchievements(runs).map((a) => a.id)).toContain('CITY_ARCHIVE_FIRST');
    for (const r of CITY_ARCHIVE) runs = withFact(runs, { cityArchive: r.id });
    expect(newAchievements(runs).map((a) => a.id)).toContain('CITY_ARCHIVE_ALL');
    runs = withFact(runs, { photoFind: 'storefront' });
    expect(newAchievements(runs).map((a) => a.id)).toContain('PHOTO_BOARD_FIRST');
    for (const f of PHOTO_FINDS) runs = withFact(runs, { photoFind: f.id });
    expect(newAchievements(runs).map((a) => a.id)).toContain('PHOTO_BOARD_ALL');
  });
});
