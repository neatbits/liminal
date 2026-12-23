import { describe, expect, it } from 'vitest';
import { CITY_DEPTHS, cityBase, cityLevel, isCityLevel } from '../src/gen/city-levels.js';
import { towerLevel } from '../src/gen/city-tower.js';
import { isOverlook } from '../src/gen/noclip-overlooks.js';
import { makeZone, zoneBase } from '../src/gen/zones.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { objectFits } from '../src/core/objects.js';
import { cityDaylight, cityFog, cityLayout } from '../src/world/flight-city.js';
import { SKIES } from '../src/core/windows.js';
import { carriedLevel as carried } from '../src/gen/city-cablecar.js'; // taubanen (91): kabinen bærer en over løpet

describe('nivåene man går i betongbyen (gen/city-levels.js)', () => {
  it('er 18 nivåer (de ni nyeste der utsiktsnivåer sto, og T-banen på 3), og ingen av dem er utsiktsnivåer', () => {
    expect(CITY_DEPTHS).toEqual([3, 22, 33, 34, 38, 40, 43, 44, 56, 75, 77, 79, 85, 88, 91, 93, 95, 98]);
    for (const depth of CITY_DEPTHS) {
      expect(isCityLevel(depth)).toBe(true);
      expect(isOverlook(depth)).toBe(false);
      expect(zoneBase(depth)).toBe(cityBase(depth));
    }
    expect(isCityLevel(70)).toBe(false); // gatene ble tatt bort: 70 er utsiktsnivået igjen
    expect(cityLevel(70, Math.random, 'L')).toBeNull();
  });

  it('bygges i Noclip med byen rundt (40: i vinduene), uten fly, og man går fra gangen inn til gangen ut', { timeout: 60000 }, () => {
    for (const depth of CITY_DEPTHS) {
      const zone = makeZone({ index: depth - 1, letter: depth - 1 });
      const { level } = zone;
      expect(level.scene, `nivå ${depth}`).toMatch(/^city-/);
      expect(level.flight?.plane, `nivå ${depth}`).toBeFalsy();
      const reach = walkReach(carried(level), 1.5, zone.entry + 1.5, undefined, false);
      expect(reach[(zone.exit + 1) * level.w + level.w - 2], `nivå ${depth} ikke gangbar`).toBeTruthy();
      for (const o of level.objects) {
        if (!o.shiftHidden) expect(objectFits(level, o), `nivå ${depth}: ${o.id} passer ikke`).toBe(true);
      }
      if (depth === 40) expect(level.view).toBe('concrete'); // inne i tårnet: byen i vinduene
      else expect(cityLayout(level.flight, [level.w, level.h]).boxes.length, `nivå ${depth}: byen`).toBeGreaterThan(20);
    }
  });

  it('tårnet (40) henger sammen uten at noe graves: lobbyen, sjakten ned, kontoret og sjakten opp til lobbyen med gangen ut', () => {
    const level = towerLevel(() => 0.5, 'L');
    const reach = walkReach(level, 9.5, 6.5, undefined, false);
    const at = (x, z) => reach[z * level.w + x];
    expect(at(30, 40)).toBeTruthy(); // kontoret nederst
    expect(at(56, 8)).toBeTruthy(); // lobbyen i øst, med gangen ut
    expect(level.objects.some((o) => o.id === 'tablelamplit')).toBe(true);
  });

  it('natta over byen er mørkere enn dagen, men ikke svart, og har flere tente vinduer', () => {
    const [day, night] = [cityDaylight(SKIES.day), cityDaylight(SKIES.night)];
    expect(night.night).toBe(1);
    expect(night.light).toBeLessThan(day.light);
    expect(night.light).toBeGreaterThan(0.25);
    expect(night.lit).toBeGreaterThan(day.lit);
    const [fd, fn] = [cityFog(SKIES.day), cityFog(SKIES.night)];
    for (const v of [...fd, ...fn]) expect(v).toBeGreaterThanOrEqual(0);
    expect(fn.reduce((a, b) => a + b)).toBeLessThan(fd.reduce((a, b) => a + b));
  });
});
