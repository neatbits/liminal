// Bjørnen i utsikten i Pool Day (core/pool-wonders.js bearAt, world/alpine-bear.js): bare om dagen, noen dager, én gang over lia i jevn
// fart og forbi hele glasset mot nord; modellen er kreditert (CC BY 4.0).
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { WONDERS, bearAt, dayOf, nightOf } from '../src/core/pool-wonders.js';
import { CYCLE } from '../src/core/day-arc.js';
import { BEAR_MODEL } from '../src/core/landscape-credits.js';
import { POOL_DAY } from '../src/gen/pool-day.js';

const DAYS = 40;
const walks = () => {
  const out = new Map(); // dag → [{ t, ...bear }]
  for (let t = 0; t < CYCLE * DAYS; t += 1) {
    const b = bearAt(t);
    if (!b) continue;
    const k = Math.floor(t / CYCLE);
    if (!out.has(k)) out.set(k, []);
    out.get(k).push({ t, ...b });
  }
  return out;
};

describe('bjørnen i utsikten', () => {
  it('kommer bare om dagen, noen dager og ikke andre', () => {
    const days = walks();
    expect(days.size).toBeGreaterThan(DAYS * 0.25);
    expect(days.size).toBeLessThan(DAYS * 0.75);
    for (const steps of days.values()) for (const s of steps) {
      expect(dayOf(s.t)).not.toBeNull();
      expect(nightOf(s.t)).toBeNull();
    }
  });

  it('går én gang over lia i jevn fart, forbi hele glasset mot nord, og står ikke stille', () => {
    const { speed, from, to } = WONDERS.BEAR;
    for (const steps of walks().values()) {
      const xs = steps.map((s) => s.x);
      // Utenfor glasset mot nord er x = −verdens x: hele hallen (0 til W) ligger mellom start og slutt.
      expect(Math.min(...xs)).toBeLessThan(-POOL_DAY.W + 1);
      expect(Math.max(...xs)).toBeGreaterThan(-1);
      for (let i = 1; i < steps.length; i++) {
        expect(steps[i].t - steps[i - 1].t).toBe(1); // ingen pause midt i
        expect(Math.abs(steps[i].x - steps[i - 1].x)).toBeCloseTo(speed, 5);
        expect(steps[i].walked - steps[i - 1].walked).toBeCloseTo(1, 5);
        expect(Math.sign(steps[i].x - steps[i - 1].x)).toBe(steps[i].dir);
      }
      expect(steps.length).toBeCloseTo(Math.abs(to - from) / speed, -1);
      const z = steps[0].z;
      expect(steps.every((s) => s.z === z)).toBe(true);
      expect(z).toBeGreaterThanOrEqual(WONDERS.BEAR.z[0]);
    }
  });

  it('modellen er der, med full kreditering og lisensfilen', () => {
    expect(existsSync(`models/${BEAR_MODEL.file}.glb`)).toBe(true);
    expect(existsSync(`3dmodels/${BEAR_MODEL.file}/license.txt`)).toBe(true);
    for (const k of ['title', 'source', 'author', 'authorUrl', 'license', 'licenseUrl']) expect(BEAR_MODEL.attribution[k]).toBeTruthy();
    expect(BEAR_MODEL.attribution.license).toBe('CC BY 4.0');
  });
});
