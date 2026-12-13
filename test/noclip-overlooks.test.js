import { describe, expect, it } from 'vitest';
import { OVERLOOK_DEPTHS, isOverlook, overlookBase } from '../src/gen/noclip-overlooks.js';
import { makeZone } from '../src/gen/zones.js';
import { SEAM_KINDS } from '../src/gen/seam-kinds.js';
import { objectFits } from '../src/core/objects.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { TILE } from '../src/core/level.js';
import { SWELL, swellAt, swellSlope, roomSwell, roomWild } from '../src/world/swell.js';

describe('30 skreddersydde utsiktsnivåer og Wildness-bølger', () => {
  it('Wildness-modus gir ekte kryssbølger i begge retninger og høyere amplitude', () => {
    const wild = SWELL.LEVELS.find((l) => l.wild);
    expect(wild).toBeTruthy();
    expect(wild.label).toBe('Wildness');
    expect(wild.amp).toBeGreaterThan(0.4);
    // Kryssbølgene skal gi ulik høyde/helning enn vanlig 1-retningsdønning.
    const h0 = swellAt(3.2, 4.7, 2.5, 1, 0);
    const h1 = swellAt(3.2, 4.7, 2.5, 1, 1);
    expect(h1).not.toBeCloseTo(h0, 2);
    const [gx] = swellSlope(3.2, 4.7, 2.5, 1, 1);
    expect(Math.abs(gx)).toBeGreaterThan(0.05);
  });

  it('alle 42 utsiktsnivåer bygger rent med høyt tak, utilgjengelig utsikt under, gyldige objekter og gangbar vei', { timeout: 60000 }, () => {
    expect(OVERLOOK_DEPTHS).toHaveLength(42);
    for (const depth of OVERLOOK_DEPTHS) {
      expect(isOverlook(depth)).toBe(true);
      expect(overlookBase(depth)).toBeGreaterThanOrEqual(4);
      const zone = makeZone({ index: depth - 1, letter: depth - 1 });
      const { level } = zone;
      expect(level.mezzanine, `nivå ${depth}`).toBeTruthy();
      expect(level.height, `nivå ${depth} lavt tak`).toBeGreaterThanOrEqual(9);
      const belowCount = level.below.reduce((a, v) => a + v, 0);
      expect(belowCount, `nivå ${depth} mangler utsikt nede`).toBeGreaterThan(200);
      for (const o of level.objects) {
        if (!o.shiftHidden) expect(objectFits(level, o), `nivå ${depth}: ${o.id} passer ikke`).toBe(true);
      }
      const inMid = Math.floor(((SEAM_KINDS[zone.seams?.inn]?.rows ?? 3) - 1) / 2);
      const outMid = Math.floor(((SEAM_KINDS[zone.seams?.out]?.rows ?? 3) - 1) / 2);
      const reach = walkReach(level, 1.5, zone.entry + inMid + 0.5);
      expect(reach[(zone.exit + outMid) * level.w + level.w - 2], `nivå ${depth} ikke gangbar`).toBeTruthy();
    }
  });

  it('nivå 47 (Stormbassenget) har Wildness-kryssbølger, dypt basseng og seilende fiskebåt', () => {
    const { level } = makeZone({ index: 46, letter: 46 });
    expect(level.theme).toBe('pool');
    expect(roomWild(level)).toBe(1);
    expect(roomSwell(level)).toBeGreaterThan(0.4);
    expect([...level.tiles].filter((t) => t === TILE.WATER).length).toBeGreaterThan(400);
    const boat = level.objects.find((o) => o.id === 'boat');
    expect(boat?.vista?.kind).toBe('sail');
  });
});
