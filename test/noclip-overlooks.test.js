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

  it('alle ni utsiktsnivåer bygger rent med høyt tak, utilgjengelig utsikt under, gyldige objekter og gangbar vei', { timeout: 60000 }, () => {
    expect(OVERLOOK_DEPTHS).toEqual([21, 32, 47, 52, 53, 65, 66, 70, 94]); // 39 er flyturen, 17 nivåer er i byen (gen/city-levels.js), 15 er skreddersydde bakkenivå-rom (gen/noclip-craft.js)
    for (const depth of OVERLOOK_DEPTHS) {
      expect(isOverlook(depth)).toBe(true);
      expect(overlookBase(depth)).toBeGreaterThanOrEqual(4);
      const zone = makeZone({ index: depth - 1, letter: depth - 1 });
      const { level } = zone;
      expect(level.mezzanine, `nivå ${depth}`).toBeTruthy();
      expect(level.height, `nivå ${depth} lavt tak`).toBeGreaterThanOrEqual(9);
      const belowCount = level.below.reduce((a, v) => a + v, 0);
      expect(belowCount, `nivå ${depth} mangler utsikt nede`).toBeGreaterThan(200);
      const tallOnes = level.objects.filter((o) => o.id === 'tallone');
      expect(tallOnes.length, `nivå ${depth}: maks én tallone`).toBeLessThanOrEqual(1);
      for (const o of level.objects) {
        if (!o.shiftHidden) expect(objectFits(level, o), `nivå ${depth}: ${o.id} passer ikke`).toBe(true);
        if (o.id === 'tallone') expect(o.vista, `nivå ${depth}: tallone skal ikke vandre`).toBeUndefined();
        if (o.vista) {
          expect(['bob', 'belt'], `nivå ${depth}: ${o.id} skal gynge eller følge båndet`).toContain(o.vista.kind);
          const tile = level.tiles[Math.floor(o.z) * level.w + Math.floor(o.x)];
          expect(tile === TILE.WATER || tile === TILE.FLOOR, `nivå ${depth}: ${o.id} står i vegg`).toBe(true);
        }
      }
      const inMid = Math.floor(((SEAM_KINDS[zone.seams?.inn]?.rows ?? 3) - 1) / 2);
      const outMid = Math.floor(((SEAM_KINDS[zone.seams?.out]?.rows ?? 3) - 1) / 2);
      const reach = walkReach(level, 1.5, zone.entry + inMid + 0.5);
      expect(reach[(zone.exit + outMid) * level.w + level.w - 2], `nivå ${depth} ikke gangbar`).toBeTruthy();
    }
  });

  it('nivå 47 (Stormbassenget) har Wildness-kryssbølger, dypt basseng og fiskebåt som stamper i bølgene', () => {
    const { level } = makeZone({ index: 46, letter: 46 });
    expect(level.theme).toBe('pool');
    expect(roomWild(level)).toBe(1);
    expect(roomSwell(level)).toBeGreaterThan(0.4);
    expect([...level.tiles].filter((t) => t === TILE.WATER).length).toBeGreaterThan(400);
    const boat = level.objects.find((o) => o.id === 'boat');
    expect(boat?.vista?.kind).toBe('bob');
  });
});
