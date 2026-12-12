// Det man kan gjøre i Pool Day utenom å se på: peisen som brenner ned (core/pool-fire.js), de gjemte endene (core/pool-hidden.js),
// endene lekebåten dytter inn (world/duck-loop.js ferried) og skiløperen i lia (core/pool-wonders.js skierAt).
import { describe, expect, it } from 'vitest';
import { FIRE, burnDown, addLog, setFire } from '../src/core/pool-fire.js';
import { HIDDEN, hiddenSpot, shelfSpot } from '../src/core/pool-hidden.js';
import { KINDS } from '../src/core/pool-ducks.js';
import { readPoolDay, boardRows, poolDayLine } from '../src/core/pool-keep.js';
import { newAchievements } from '../src/core/achievements.js';
import { WONDERS, skierAt, dayOf } from '../src/core/pool-wonders.js';
import { CYCLE } from '../src/core/day-arc.js';
import { poolDayLevel } from '../src/gen/pool-day.js';
import { slidePath } from '../src/core/slides.js';
import { DuckLoop } from '../src/world/duck-loop.js';
import { mulberry32 } from '../src/core/rng.js';
import { getTile, TILE } from '../src/core/level.js';

const run = (f, seconds, dt = 1) => {
  for (let s = 0; s < seconds; s += dt) f = burnDown(f, dt);
  return f;
};

describe('peisen', () => {
  it('en kubbe brenner, så glør den, så er den slukket', () => {
    const lit = setFire(2);
    expect(lit).toMatchObject({ fire: 2, fuel: FIRE.LOG });
    expect(run(lit, FIRE.LOG - 5).fire).toBe(2);
    expect(run(lit, FIRE.LOG + 5).fire).toBe(1);
    expect(run(lit, FIRE.LOG + FIRE.EMBERS + 5).fire).toBe(0);
    expect(run(setFire(1), FIRE.EMBERS + 1).fire).toBe(0);
  });

  it('flere kubber brenner lenger, opp til en grense, og glørne tar fyr igjen', () => {
    let f = setFire(0);
    for (let k = 0; k < 10; k++) f = addLog(f);
    expect(f.fuel).toBe(FIRE.MAX);
    expect(addLog(run(setFire(2), FIRE.LOG + 10))).toMatchObject({ fire: 2, fuel: FIRE.LOG });
  });
});

describe('de gjemte endene', () => {
  const level = poolDayLevel();

  it('ligger der man kan nå dem, i hver sin farge, og har plass på benken under tavla', () => {
    expect(HIDDEN).toHaveLength(6);
    expect(new Set(HIDDEN.map((h) => h.id)).size).toBe(6);
    const colors = new Set([...HIDDEN.map((h) => h.color), ...KINDS.map((k) => k.color)]);
    expect(colors.size).toBe(HIDDEN.length + new Set(KINDS.map((k) => k.color)).size); // ingen deler farge med samlingen
    for (const h of HIDDEN) {
      const s = hiddenSpot(level, h);
      expect(s, h.id).not.toBeNull();
      expect(getTile(level, Math.floor(s.x), Math.floor(s.z)), h.id).toBe(TILE.FLOOR);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThan(2);
      expect(`${h.label}`).not.toMatch(/[æøå]/i);
    }
    const slots = HIDDEN.map((_, k) => shelfSpot(level, k));
    for (const s of slots) expect(getTile(level, Math.floor(s.x), Math.floor(s.z))).toBe(TILE.FLOOR);
    for (let k = 1; k < slots.length; k++) expect(Math.hypot(slots[k].x - slots[k - 1].x, slots[k].z - slots[k - 1].z)).toBeGreaterThan(0.15);
  });

  it('huskes, telles på tavla, gir en setning og prestasjonen når alle er funnet', () => {
    const rec = readPoolDay({ hidden: ['copper', 'nope', 'copper'], counts: { ferried: 4 } }, { seed: 2 });
    expect(rec.hidden).toEqual(['copper']);
    expect(boardRows(rec)).toMatchObject({ hidden: [1, 6], ferried: 4 });
    const visit = { seconds: 100, slid: 0, rides: 0, dawns: 0, kinds: [], moments: [], night: false };
    expect(poolDayLine({ ...visit, hidden: ['copper'] }, rec).line).toBe('You found a duck someone hid.');
    expect(poolDayLine({ ...visit, hidden: ['copper', 'jade'] }, rec).line).toBe('You found 2 ducks someone hid.');
    const ids = (runs) => newAchievements(runs).map((a) => a.id);
    expect(ids({ poolDay: { hidden: ['copper'] } })).not.toContain('POOL_HIDDEN');
    expect(ids({ poolDay: { hidden: HIDDEN.map((h) => h.id) } })).toContain('POOL_HIDDEN');
  });
});

describe('lekebåten dytter ender', () => {
  it('telles bare når noen styrer båten og den er tett bak anda', () => {
    const level = poolDayLevel();
    const loop = new DuckLoop(level.poolDay, slidePath(level, level.slides[0]).samples, mulberry32(3), 20);
    const boat = loop.launchBoat('lower', 9, 9, 0);
    const duck = loop.ducks[0];
    Object.assign(duck, { x: 9.3, z: 9 });
    loop._ferry(duck);
    expect(loop.ferried).toBe(0); // ingen ved roret
    loop.helm = { throttle: 0, steer: 0 };
    loop._ferry(duck);
    expect(loop.ferried).toBe(1);
    Object.assign(boat, { x: 14, z: 14 });
    loop._ferry(duck);
    expect(loop.ferried).toBe(1); // for langt unna
    loop._ferry(boat);
    expect(loop.ferried).toBe(1); // båten selv teller ikke
  });
});

describe('skiløperen', () => {
  it('kommer bare om dagen, nå og da, ned lia og på skrå, og kommer til syne og blir borte', () => {
    const { z, life } = WONDERS.SKIER;
    let seen = 0, runs = new Set();
    for (let t = 0; t < CYCLE * 10; t += 1) {
      const s = skierAt(t);
      if (!s) continue;
      seen++;
      runs.add(Math.floor(t / WONDERS.SKIER.slot));
      expect(dayOf(t)).not.toBeNull();
      expect(s.z).toBeLessThanOrEqual(z[0] + 1e-9);
      expect(s.z).toBeGreaterThanOrEqual(z[1] - 1e-9);
      const later = skierAt(t + 1);
      if (later && later.p > s.p) expect(later.z).toBeLessThan(s.z); // nedover
      expect(s.on).toBeGreaterThanOrEqual(0);
      expect(s.on).toBeLessThanOrEqual(1);
    }
    expect(runs.size).toBeGreaterThan(3);
    expect(seen / runs.size).toBeCloseTo(life, -1);
  });
});
