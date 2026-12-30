// Endene lever i Pool Day: personlighetene og andemøtet (world/duck-traits.js i world/duck-loop.js, core/pool-ducks.js TRAITS,
// core/pool-wonders.js meetingAt), andeløpet (core/pool-race.js) og svarene i duggen (core/pool-fog-trail.js).
import { describe, expect, it } from 'vitest';
import { poolDayLevel } from '../src/gen/pool-day.js';
import { slidePath } from '../src/core/slides.js';
import { DuckLoop } from '../src/world/duck-loop.js';
import { ringSlots } from '../src/world/duck-traits.js';
import { mulberry32 } from '../src/core/rng.js';
import { TRAITS, traitOf, kindById } from '../src/core/pool-ducks.js';
import { meetingAt, WONDERS } from '../src/core/pool-wonders.js';
import { CYCLE } from '../src/core/day-arc.js';
import { lineUp, ordinal, raceOutcome } from '../src/core/pool-race.js';
import { FOG_TRAIL, readFogTrail, withStrokes, replyFor } from '../src/core/pool-fog-trail.js';
import { PoolLife } from '../src/view3d/pool-life.js';

const loopFor = (n, seed = 3) => {
  const level = poolDayLevel();
  return [new DuckLoop(level.poolDay, slidePath(level, level.slides[0]).samples, mulberry32(seed), n), level.poolDay];
};
const run = (loop, seconds) => { for (let f = 0; f < seconds * 30; f++) loop.update(1 / 30); };

describe('personlighetene', () => {
  it('finnes for sorter i samlingen, med en beskjed', () => {
    for (const [id, t] of Object.entries(TRAITS)) {
      expect(kindById(id), id).not.toBeNull();
      expect(['night', 'hide', 'against', 'follow']).toContain(t.trait);
      expect(t.note).not.toMatch(/[æøå]/i);
    }
    expect(traitOf('pea')).toBeNull();
  });

  it('den sky gjemmer seg under sklien, og den sta svømmer aldri inn i sklien eller på båndet', () => {
    const [loop, pd] = loopFor(12);
    loop.hide = pd.hide;
    loop.traits = loop.ducks.map((d, i) => (i === 0 ? 'hide' : i === 1 ? 'against' : null));
    Object.assign(loop.ducks[0], { state: 'lower', x: 5, z: 5 });
    Object.assign(loop.ducks[1], { state: 'lower', x: 8, z: 8 });
    let states = new Set();
    for (let f = 0; f < 120 * 30; f++) {
      loop.update(1 / 30);
      states.add(loop.ducks[0].state).add(loop.ducks[1].state);
    }
    expect([...states]).toEqual(['lower']);
    expect(Math.hypot(loop.ducks[0].x - pd.hide[0], loop.ducks[0].z - pd.hide[1])).toBeLessThan(1.2);
  });

  it('den som følger, holder seg nær den som svømmer, men ikke oppå', () => {
    const [loop] = loopFor(6);
    loop.traits = loop.ducks.map((d, i) => (i === 0 ? 'follow' : null));
    Object.assign(loop.ducks[0], { state: 'lower', x: 4, z: 4 });
    loop.player = { pool: 'lower', at: [12, 12] };
    run(loop, 90);
    const d = Math.hypot(loop.ducks[0].x - 12, loop.ducks[0].z - 12);
    expect(d).toBeLessThan(2);
    expect(loop.ducks[0].state).toBe('lower');
  });

  it('den som er borte, står stille', () => {
    const [loop] = loopFor(4);
    Object.assign(loop.ducks[0], { away: true });
    const [x, z, s] = [loop.ducks[0].x, loop.ducks[0].z, loop.ducks[0].state];
    run(loop, 20);
    expect([loop.ducks[0].x, loop.ducks[0].z, loop.ducks[0].state]).toEqual([x, z, s]);
  });
});

describe('andemøtet', () => {
  it('kommer en sjelden natt (aldri den første), mellom tre og fem', () => {
    const nights = new Set();
    for (let t = 0; t < CYCLE * 40; t += 10) if (meetingAt(t)) nights.add(Math.floor(t / CYCLE));
    expect(nights.has(0)).toBe(false);
    expect(nights.size).toBeGreaterThan(2);
    expect(nights.size).toBeLessThan(20);
    const phase = WONDERS.MEETING.from + 5;
    const k = [...nights][0];
    expect(meetingAt(k * CYCLE + phase).p).toBeGreaterThan(0);
  });

  it('endene i det øvre bassenget legger seg i en ring og blir der, og ingen går inn i sklien', () => {
    const [loop, pd] = loopFor(20);
    for (const d of loop.ducks) Object.assign(d, { state: 'upper', x: pd.basin.x0 + 2 + (d.i % 5), z: pd.basin.z0 + 2 + Math.floor(d.i / 5) });
    loop.meeting = { centre: [(pd.basin.x0 + pd.basin.x1 + 1) / 2, (pd.basin.z0 + pd.basin.z1 + 1) / 2] };
    run(loop, 120);
    const slots = ringSlots(loop.ducks, pd.basin);
    expect(loop.ducks.every((d) => d.state === 'upper')).toBe(true);
    const off = loop.ducks.map((d) => Math.hypot(d.x - slots.get(d.i)[0], d.z - slots.get(d.i)[1]));
    expect(off.filter((o) => o < 0.6).length).toBeGreaterThan(loop.ducks.length * 0.75);
  });
});

describe('andeløpet', () => {
  it('stiller helst ender fra det øvre bassenget, aldri båten eller en som er borte', () => {
    const ducks = [
      { i: 0, state: 'lower' }, { i: 1, state: 'upper' }, { i: 2, state: 'upper', away: true }, { i: 3, state: 'upper', boat: true },
      { i: 4, state: 'slide' }, { i: 5, state: 'upper' }, { i: 6, state: 'lower' },
    ];
    const runners = lineUp(ducks, mulberry32(1), 3).map((d) => d.i);
    expect(runners).toHaveLength(3);
    expect(runners.slice(0, 2).sort()).toEqual([1, 5]);
    expect([0, 6]).toContain(runners[2]);
  });

  it('sier hvem som vant og hvor den man gjettet på kom', () => {
    expect(raceOutcome([4, 2, 7], [{}, {}, {}], 2)).toMatchObject({ winner: 4, place: 2, won: false });
    expect(raceOutcome([4, 2, 7], [{}, {}, {}], 4)).toMatchObject({ won: true, place: 1 });
    expect(raceOutcome([], [{}, {}], 4)).toMatchObject({ winner: null, place: null, won: false });
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd']);
  });
});

describe('svarene i duggen', () => {
  it('husker strekene, retter opp det som er ødelagt, og glemmer de eldste', () => {
    expect(readFogTrail([{ pane: 0, pts: [1.4, 2, 3] }, { pane: 5, pts: [1, 2] }, null])).toEqual([{ pane: 0, pts: [1, 2] }]);
    const long = Array.from({ length: 20 }, (_, k) => ({ pane: k % 2, pts: Array.from({ length: 200 }, (_, j) => j + k) }));
    const kept = withStrokes([], long);
    expect(kept.reduce((n, s) => n + s.pts.length / 2, 0)).toBeLessThanOrEqual(FOG_TRAIL.MAX_POINTS);
    expect(kept[kept.length - 1].pts[0]).toBe(19); // de nyeste står
  });

  it('svarer av og til, under den siste streken, og aldri uten noe å svare på', () => {
    const trail = [{ pane: 1, pts: [100, 50, 140, 70] }];
    expect(replyFor([], 3)).toBeNull();
    const replies = Array.from({ length: 200 }, (_, v) => replyFor(trail, v)).filter(Boolean);
    expect(replies.length).toBeGreaterThan(30);
    expect(replies.length).toBeLessThan(110);
    for (const r of replies) {
      expect(r).toMatchObject({ pane: 1, u: 120 });
      expect(r.v).toBeGreaterThan(70);
      expect(FOG_TRAIL.REPLIES).toContain(r.text);
    }
  });
});

describe('PoolLife ved gjentatte besøk i Pool Day', () => {
  it('krasjer ikke når Pool Day åpnes på nytt med en fersk DuckLoop (samme antall ender)', () => {
    const level = poolDayLevel();
    const mkLoop = () => new DuckLoop(level.poolDay, slidePath(level, level.slides[0]).samples, mulberry32(1), 2);
    const fakeRun = {
      loop: mkLoop(),
      run: { level },
      keep: { rec: { kinds: ['plain', 'night'] }, sawMeeting() {} },
      ex: { v: { walk: { walker: { x: 10, z: 10, floorY: 0 } } } },
      _inside: () => false,
    };
    const life = new PoolLife(fakeRun);
    life.update(0, { night: 0 });
    expect(fakeRun.loop.traits).toHaveLength(2);
    // Simuler utgang og nytt besøk (ny DuckLoop uten traits, samme antall ender i lagringen).
    life.stop();
    fakeRun.loop = mkLoop();
    expect(() => life.update(0, { night: 0 })).not.toThrow();
    expect(fakeRun.loop.traits).toHaveLength(2);
  });
});
