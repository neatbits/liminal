import { describe, expect, it } from 'vitest';
import { GALLERY, galleryLevel } from '../src/gen/galleries.js';
import { makeZone } from '../src/gen/zones.js';
import { noclipLevel } from '../src/gen/noclip-levels.js';
import { getTheme } from '../src/core/themes.js';
import { TILE } from '../src/core/level.js';
import { deckAt, ceilingAt, stairSpan, HEADROOM, SLAB } from '../src/core/heights.js';
import { railSides } from '../src/core/railings.js';

const tries = Array.from({ length: 100 }, (_, k) => k + 1).filter(galleryLevel);

describe('galleriene i Noclip (gen/galleries.js)', () => {
  it('prøves bare fra nivå FROM, ikke i kjøpesenteret, betongsalene eller landskapet', () => {
    expect(tries.length).toBeGreaterThan(15);
    for (const d of tries) {
      expect(d).toBeGreaterThanOrEqual(GALLERY.FROM);
      expect(GALLERY.NOT).not.toContain(noclipLevel(d).theme);
      expect(getTheme(noclipLevel(d).theme).outdoor).toBeFalsy();
    }
  });

  it('i mange nivåer og flere temaer: trappen går opp til galleriet uten vern i veien, med takhøyde over og under', () => {
    const built = [];
    for (const d of tries) {
      const { level } = makeZone({ index: d - 1 });
      const decks = [];
      for (let i = 0; i < level.tiles.length; i++) if (deckAt(level, i % level.w, Math.floor(i / level.w))) decks.push(i);
      // De håndbygde nivåene og mezzaninen får ikke galleri; dekkene der er gangbroer og plattformer.
      if (!decks.length || level.mezzanine || level.scene || level.flight) continue;
      built.push(level.theme);
      for (const i of decks) {
        const [x, z] = [i % level.w, Math.floor(i / level.w)];
        const deck = deckAt(level, x, z);
        expect(deck - SLAB, `nivå ${d}: under`).toBeGreaterThanOrEqual(HEADROOM);
        expect(ceilingAt(level, x, z) - deck, `nivå ${d}: over`).toBeGreaterThanOrEqual(HEADROOM);
      }
      // Den øverste trappen: rett fram er galleriet i samme høyde, og ingen vern mellom.
      const tops = [];
      for (let i = 0; i < level.tiles.length; i++) {
        const [x, z] = [i % level.w, Math.floor(i / level.w)];
        if (level.tiles[i] !== TILE.STAIRS) continue;
        const { top, dir } = stairSpan(level, x, z);
        const d2 = deckAt(level, x + dir[0], z + dir[1]);
        if (d2) tops.push({ x, z, top, dir, d2 });
      }
      expect(tops.length, `nivå ${d}`).toBe(GALLERY.STAIR_W);
      for (const { x, z, top, dir, d2 } of tops) {
        expect(top, `nivå ${d}`).toBeCloseTo(d2, 5);
        const guards = railSides(level, x + dir[0], z + dir[1]).filter((r) => r.dx === -dir[0] && r.dz === -dir[1]);
        expect(guards, `nivå ${d}`).toEqual([]);
      }
      // Og kanten ut mot rommet har vern.
      expect(decks.some((i) => railSides(level, i % level.w, Math.floor(i / level.w)).length), `nivå ${d}`).toBe(true);
    }
    // De fleste nivåene er håndbygde (scenene, craft-rommene, byen, mezzaninen) og får ikke galleri: av de genererte får fem det.
    expect(built.length).toBeGreaterThanOrEqual(5);
    expect(new Set(built).size).toBeGreaterThanOrEqual(2);
  }, 180000);
});
