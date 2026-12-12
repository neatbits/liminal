// Det Pool Day husker og teller (core/pool-keep.js), samlingen av ender (core/pool-ducks.js), øyeblikkene (core/pool-moments.js) og
// det sjeldne om natten (core/pool-wonders.js).
import { describe, expect, it } from 'vitest';
import { readPoolDay, withPoolDay, withoutPoolDay, boardRows, poolDayLine, DESK_START } from '../src/core/pool-keep.js';
import { KINDS, COLORS, PATTERNS, PLAIN, COLLECTION, kindOrder, kindFor, kindDue, nextKind, untilNext } from '../src/core/pool-ducks.js';
import { MOMENTS, MOMENT_HOLD, MomentWatch, momentHint } from '../src/core/pool-moments.js';
import { WONDERS, auroraAt, meteorAt, lanternAt, nightOf } from '../src/core/pool-wonders.js';
import { CYCLE, DAWN, dayClock, dawnsBetween } from '../src/core/day-arc.js';
import { newAchievements } from '../src/core/achievements.js';

const visit = (more = {}) => ({ seconds: 600, slid: 0, rides: 0, dawns: 0, kinds: [], moments: [], night: false, ...more });

describe('det Pool Day husker', () => {
  it('begynner med to sorter (to ender) og bordet som første gang, og retter opp det som er ødelagt', () => {
    const fresh = readPoolDay(undefined, { seed: 7 });
    expect(fresh.kinds).toEqual(kindOrder(7).slice(0, COLLECTION.START));
    expect(fresh).toMatchObject({ t: 0, seed: 7, desk: DESK_START, moments: [], visits: 0, lastKind: 0 });
    expect(fresh.counts).toEqual({ slid: 0, rides: 0, dawns: 0, presence: 0, bears: 0, ferried: 0, meetings: 0, raceWins: 0 });
    const odd = readPoolDay({ t: -3, ducks: 500, kinds: ['sky', 'nope', 'sky', 'pea-dots'], moments: ['still', 'what'],
      desk: { waves: 9, snow: 2, time: 4 }, counts: { slid: 12.7, rides: 'x' }, lastKind: 1e9 }, { sizes: { waves: 4, snow: 4 } });
    expect(odd.t).toBe(0);
    expect(odd.kinds).toEqual(['sky', 'pea-dots']);
    expect(odd.ducks).toBeUndefined(); // endene er samlingen: ingen egne
    expect(odd.moments).toEqual(['still']);
    expect(odd.desk).toMatchObject({ waves: 0, snow: 2, time: 0 }); // spolingen huskes ikke
    expect(odd.counts).toMatchObject({ slid: 12, rides: 0 });
    expect(odd.lastKind).toBe(0); // aldri etter tiden man har vært der
  });

  it('start på nytt: Pool Day glemmes, resten av rekordene (og prestasjonene) står', () => {
    const runs = withPoolDay({ noclip: { bestDepth: 3 }, achievements: { POOL_GOLDEN: '2026-11-23' } }, readPoolDay({ kinds: ['sky'] }));
    const fresh = withoutPoolDay(runs);
    expect(fresh.poolDay).toBeUndefined();
    expect(fresh).toEqual({ noclip: { bestDepth: 3 }, achievements: { POOL_GOLDEN: '2026-11-23' } });
    expect(readPoolDay(fresh.poolDay, { seed: 9 }).kinds).toEqual(kindOrder(9).slice(0, COLLECTION.START));
  });

  it('lagres i rekordene og leses tilbake likt', () => {
    const rec = readPoolDay({ t: 4000, ducks: 7, seed: 3, kinds: ['sky'], lastKind: 7180, counts: { slid: 300, presence: 7200 }, desk: { hall: 2 } });
    const runs = withPoolDay({ noclip: { bestDepth: 3 } }, rec);
    expect(runs.noclip.bestDepth).toBe(3);
    expect(readPoolDay(JSON.parse(JSON.stringify(runs.poolDay)), { seed: 99 })).toEqual(rec);
    expect(boardRows(rec)).toEqual({ next: COLLECTION.EVERY - 20, slid: 300, rides: 0, dawns: 0, hours: 2, ferried: 0, ducks: [1, KINDS.length], hidden: [0, 6], moments: [0, MOMENTS.length] });
    expect(boardRows({ ...rec, kinds: KINDS.map((k) => k.id) }).next).toBeNull();
  });

  it('setningen når man går ut: det viktigste som skjedde, og ingenting etter en rask titt', () => {
    const rec = readPoolDay({}, { seed: 4 });
    expect(poolDayLine(visit({ seconds: 5 }), rec)).toBeNull();
    expect(poolDayLine(visit(), rec).line).toBe('The ducks will keep going.');
    expect(poolDayLine(visit({ slid: 214 }), rec).line).toBe('214 ducks went down the slide while you were here.');
    expect(poolDayLine(visit({ slid: 214, rides: 2 }), rec).line).toBe('You went down the slide twice.');
    expect(poolDayLine(visit({ rides: 2, night: true }), rec).line).toBe('You stayed until the stars came out.');
    expect(poolDayLine(visit({ night: true, moments: ['snowed-in'] }), rec).line).toBe('Snowed in. You will remember that one.');
    expect(poolDayLine(visit({ dawns: 1, moments: ['snowed-in'] }), rec).line).toBe('You stayed until the sun came up.');
    expect(poolDayLine(visit({ dawns: 1, kinds: ['sky-stripes'] }), rec).line).toBe('You went home with a new duck: Sky Stripes.');
    expect(poolDayLine(visit({ kinds: ['sky', 'golden'] }), rec).line).toBe('The golden duck is yours now.');
    expect(poolDayLine(visit({ bears: 1, kinds: ['golden'] }), rec).line).toBe('A bear walked past. You saw it.');
    const out = poolDayLine(visit({ seconds: 3900 }), rec);
    expect(out.mode).toBe('poolday');
    expect(out.facts).toContain('1 h 5 min');
    expect(out.facts).toContain(`2 of ${KINDS.length} ducks`);
    for (const k of KINDS) expect(`${k.label}`).not.toMatch(/[æøå]/i);
  });
});

describe('samlingen av ender', () => {
  it('96 sorter: tolv farger i åtte mønstre uten den vanlige gule, og den gylne', () => {
    expect(KINDS).toHaveLength(96);
    expect(KINDS.length).toBe(COLORS.length * PATTERNS.length);
    expect(new Set(KINDS.map((k) => k.id)).size).toBe(96);
    expect(KINDS.map((k) => k.id)).not.toContain(PLAIN.id);
    expect(KINDS.filter((k) => k.rare).map((k) => k.id)).toEqual(['golden']);
    for (const k of KINDS) {
      expect(k.label).not.toMatch(/[æøå]/i);
      expect(k.second).toMatch(/^#[0-9a-f]{6}$/);
      expect(k.second).not.toBe(k.color);
    }
  });

  it('kommer i en stokket rekkefølge per spiller, med den gylne et stykke ut', () => {
    const a = kindOrder(1), b = kindOrder(2);
    expect(a).not.toEqual(b);
    expect(kindOrder(1)).toEqual(a);
    for (let seed = 1; seed < 200; seed++) {
      const order = kindOrder(seed);
      expect(new Set(order).size).toBe(96);
      expect(order.indexOf('golden')).toBeGreaterThanOrEqual(COLLECTION.GOLD_AFTER);
    }
  });

  it('en ny hvert minutt man er der, og ingen når man har alle', () => {
    const owned = kindOrder(5).slice(0, 2);
    expect(untilNext(100, 100)).toBe(COLLECTION.EVERY);
    expect(untilNext(130, 100)).toBe(COLLECTION.EVERY - 30);
    expect(kindDue(owned, 5, 100 + COLLECTION.EVERY - 1, 100)).toBeNull();
    expect(kindDue(owned, 5, 100 + COLLECTION.EVERY, 100).id).toBe(kindOrder(5)[2]);
    expect(nextKind(KINDS.map((k) => k.id), 5)).toBeNull();
    // Hele samlingen på 96 minutter (minus de to man begynner med).
    const have = [...owned];
    let last = 0;
    for (let s = 0; s <= 96 * COLLECTION.EVERY; s++) {
      const due = kindDue(have, 5, s, last);
      if (due) [have[have.length], last] = [due.id, s];
    }
    expect(have).toHaveLength(96);
  });

  it('and nr. i er sort nr. i i samlingen', () => {
    expect(kindFor(1, ['sky', 'golden']).id).toBe('golden');
    expect(kindFor(2, ['sky', 'golden'])).toBe(PLAIN);
    expect(kindFor(0, ['nope'])).toBe(PLAIN);
  });

  it('soloppgangen telles når klokka går forbi 07:00, også flere ganger når den spoles', () => {
    expect(dayClock(DAWN)).toBe('07:00');
    expect(dawnsBetween(0, DAWN - 1)).toBe(0);
    expect(dawnsBetween(DAWN - 1, DAWN + 1)).toBe(1);
    expect(dawnsBetween(DAWN + 1, DAWN + 2)).toBe(0);
    expect(dawnsBetween(0, DAWN + 3 * CYCLE)).toBe(4);
    expect(dawnsBetween(10, 10)).toBe(0);
  });
});

describe('øyeblikkene', () => {
  const ctx = (desk = {}, more = {}) => ({ desk: { ...DESK_START, ...desk }, hour: 13, night: 0, where: null, boat: false, ducks: 2, ...more });

  it('må holdes noen sekunder, og finnes bare én gang', () => {
    const watch = new MomentWatch();
    const snowed = ctx({ snow: 3, fire: 2, hall: 4 });
    expect(watch.update(MOMENT_HOLD - 1, snowed)).toEqual([]);
    expect(watch.update(0.5, ctx())).toEqual([]); // brutt: begynner på nytt
    expect(watch.update(MOMENT_HOLD - 0.5, snowed)).toEqual([]);
    expect(watch.update(1, snowed).map((m) => m.id)).toEqual(['snowed-in']);
    expect(watch.update(MOMENT_HOLD * 2, snowed)).toEqual([]);
    expect(new MomentWatch(['snowed-in']).update(MOMENT_HOLD * 2, snowed)).toEqual([]);
  });

  it('hvert øyeblikk kan nås med bordet, tiden og stedet, og ingen er der fra start', () => {
    const reach = {
      'snowed-in': ctx({ snow: 3, fire: 2, hall: 3 }),
      'night-swim': ctx({ hall: 4, pool: 2 }, { night: 1, where: 'lower' }),
      'rush-hour': ctx({ flow: 3 }, { ducks: 30 }),
      'violet-hour': ctx({ pool: 3 }, { hour: 19 }),
      still: ctx({ flow: 0, time: 1 }),
      'rough-seas': ctx({ waves: 3, snow: 3 }),
      'night-crossing': ctx({ pool: 1 }, { night: 1, boat: true }),
      'hot-tub': ctx({ jets: 1, snow: 1 }, { night: 0.9, where: 'upper' }),
    };
    expect(Object.keys(reach).sort()).toEqual(MOMENTS.map((m) => m.id).sort());
    for (const m of MOMENTS) {
      expect(m.test(reach[m.id])).toBe(true);
      expect(m.test(ctx())).toBe(false);
      expect(`${m.label} ${m.hint}`).not.toMatch(/[æøå]/i);
    }
    expect(momentHint([])).toBe(MOMENTS[0].hint);
    expect(momentHint(MOMENTS.map((m) => m.id))).toBeNull();
  });
});

describe('det sjeldne om natten', () => {
  const nights = 40;
  const sample = (fn, step = 5) => {
    const hits = [];
    for (let t = 0; t < CYCLE * nights; t += step) if (fn(t)) hits.push(t);
    return hits;
  };

  it('bare om natten, aldri nordlys den første natten, og ikke i snøvær', () => {
    for (const t of sample((t) => auroraAt(t) > 0 || meteorAt(t) || lanternAt(t))) expect(nightOf(t)).not.toBeNull();
    expect(sample((t) => auroraAt(t) > 0).every((t) => t >= CYCLE)).toBe(true);
    expect(sample((t) => auroraAt(t, false) > 0 || meteorAt(t, false))).toEqual([]);
    expect(nightOf(CYCLE + WONDERS.NIGHT[0] + 10)).toMatchObject({ k: 1, u: 10 });
  });

  it('noen netter har nordlys og lykt, andre ikke; stjerneskuddene er korte og sjeldne', () => {
    const auroraNights = new Set(sample((t) => auroraAt(t) > 0, 30).map((t) => Math.floor(t / CYCLE)));
    expect(auroraNights.size).toBeGreaterThan(nights * 0.2);
    expect(auroraNights.size).toBeLessThan(nights * 0.8);
    const lanternNights = new Set(sample((t) => lanternAt(t), 10).map((t) => Math.floor(t / CYCLE)));
    expect(lanternNights.size).toBeGreaterThan(nights * 0.25);
    expect(lanternNights.size).toBeLessThan(nights * 0.85);
    const meteors = sample((t) => meteorAt(t), 0.5).length * 0.5; // sekunder med stjerneskudd
    const night = (WONDERS.NIGHT[1] - WONDERS.NIGHT[0]) * nights;
    expect(meteors / night).toBeGreaterThan(0.002);
    expect(meteors / night).toBeLessThan(0.02);
    for (const t of sample((t) => meteorAt(t), 0.5)) expect(Math.sin(meteorAt(t).angle)).toBeLessThan(0); // de faller
  });

  it('det samme hver gang klokka er der, og lykta går hele veien over', () => {
    const t = sample((t) => lanternAt(t), 10)[0];
    expect(lanternAt(t)).toEqual(lanternAt(t));
    const n = nightOf(t);
    const xs = [];
    for (let u = 0; u < WONDERS.NIGHT[1] - WONDERS.NIGHT[0]; u += 2) {
      const l = lanternAt(n.k * CYCLE + WONDERS.NIGHT[0] + u);
      if (l) xs.push(l.x);
    }
    const { from, to } = WONDERS.LANTERN;
    expect(Math.abs(Math.max(...xs) - Math.min(...xs))).toBeGreaterThan(Math.abs(to - from) * 0.95);
  });
});

describe('prestasjonene i Pool Day', () => {
  it('tjenes fra det som huskes', () => {
    const ids = (runs) => newAchievements(runs).map((a) => a.id).filter((id) => id.startsWith('POOL_'));
    expect(ids({})).toEqual([]);
    expect(ids({ poolDay: { counts: { dawns: 1, slid: 1000 } } })).toEqual(['POOL_FIRST_LIGHT', 'POOL_THOUSAND']);
    expect(ids({ poolDay: { kinds: ['golden'] } })).toEqual(['POOL_GOLDEN']);
    expect(ids({ poolDay: { kinds: KINDS.map((k) => k.id), moments: MOMENTS.map((m) => m.id) } })).toEqual(['POOL_GOLDEN', 'POOL_FLOCK', 'POOL_MOMENTS']);
  });
});
