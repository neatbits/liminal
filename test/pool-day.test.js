// Pool Day (gen/pool-day.js, world/duck-loop.js): hallen er lik hver gang og gyldig (sklien, båndet, trappen), og endene går rundt –
// sklien, det store bassenget, båndet og det øvre – uten å havne utenfor, én og én inn på sklien og båndet.
import { describe, expect, it } from 'vitest';
import { poolDayLevel, POOL_DAY } from '../src/gen/pool-day.js';
import { slidePath } from '../src/core/slides.js';
import { DuckLoop, DUCKS, along } from '../src/world/duck-loop.js';
import { BELT_LINE, beltY } from '../src/world/props-poolday.js';
import { mulberry32 } from '../src/core/rng.js';
import { TILE, getTile } from '../src/core/level.js';
import { topFloorAt } from '../src/core/heights.js';
import { railSides } from '../src/core/railings.js';
import { THEME_IDS, getTheme } from '../src/core/themes.js';
import { dayAt, dayLabel, dayClock, ARC, CYCLE } from '../src/core/day-arc.js';
import { SKIES } from '../src/core/windows.js';
import { FlickerController } from '../src/view3d/flicker.js';
import { collectLights } from '../src/world/lighting.js';
import { LIGHT } from '../src/core/level.js';

const loopFor = (level, seed = 1) => new DuckLoop(level.poolDay, slidePath(level, level.slides[0]).samples, mulberry32(seed));

describe('hallen i Pool Day', () => {
  it('er lik hver gang, med et skjult tema og utsikten mot fjellene', () => {
    const [a, b] = [poolDayLevel(), poolDayLevel()];
    expect(Array.from(a.tiles)).toEqual(Array.from(b.tiles));
    expect(a.theme).toBe('poolday');
    expect(THEME_IDS).not.toContain('poolday');
    expect(getTheme('poolday').hidden).toBe(true);
    expect(a.view).toBe('alpine');
  });

  it('sklien går fra terrassen ned i det store bassenget, og trappen fører opp', () => {
    const level = poolDayLevel();
    const path = slidePath(level, level.slides[0]);
    expect(path.problem).toBeNull();
    // Den begynner nede i det øvre bassenget (bunnen under vannflaten) og går ut gjennom hakket i kanten.
    expect(path.h0).toBeCloseTo(POOL_DAY.BASIN.floor);
    expect(path.samples[0].y).toBeLessThan(POOL_DAY.BASIN.water - 0.2);
    const [nx, nz] = POOL_DAY.NOTCH;
    expect(path.samples.some((p) => Math.floor(p.x) === nx && Math.floor(p.z) === nz)).toBe(true);
    expect(railSides(level, nx, nz).some((r) => r.kind === 'guard')).toBe(false);
    const end = path.samples.at(-1);
    expect(getTile(level, Math.floor(end.x), Math.floor(end.z))).toBe(TILE.WATER);
    const stairs = [];
    for (let z = 0; z < level.h; z++) for (let x = 0; x < level.w; x++) if (getTile(level, x, z) === TILE.STAIRS) stairs.push([x, z]);
    expect(stairs.length).toBeGreaterThanOrEqual(6);
  });

  it('båndet står der linjen sier: fra vannet, over terrassekanten (uten vern der) og ut over det øvre bassenget', () => {
    const level = poolDayLevel();
    const belt = level.objects.find((o) => o.id === 'duckbelt');
    const line = level.poolDay.belt;
    BELT_LINE.forEach(([x, y], k) => {
      expect(belt.x + 0.5 + x).toBeCloseTo(line[k][0]);
      expect(y).toBeCloseTo(line[k][1]);
    });
    const { basin, lower } = level.poolDay;
    expect(line[0][0]).toBeLessThan(lower.x1 + 1);
    expect(line.at(-1)[0]).toBeGreaterThan(basin.x0);
    expect(beltY(POOL_DAY.TERRACE.x0 - belt.x - 0.5)).toBeGreaterThan(POOL_DAY.TERRACE.floor); // over kanten
    expect(railSides(level, POOL_DAY.TERRACE.x0, Math.floor(POOL_DAY.BELT.z)).some((r) => r.dx === -1 && r.kind === 'guard')).toBe(false);
    expect(railSides(level, POOL_DAY.TERRACE.x0, 8).some((r) => r.dx === -1 && r.kind === 'guard')).toBe(true);
    expect(topFloorAt(level, basin.x0, basin.z0)).toBeCloseTo(basin.floor);
  });
});

describe('endene', () => {
  it('går rundt: sklien, det store bassenget, båndet og tilbake, og blir i bassengene', () => {
    const level = poolDayLevel();
    const loop = loopFor(level);
    const seen = new Map();
    const before = loop.ducks.map((d) => d.state);
    for (let f = 0; f < 60 * 240; f++) {
      loop.update(1 / 60);
      loop.ducks.forEach((d, i) => {
        if (d.state !== before[i]) seen.set(`${before[i]}>${d.state}`, (seen.get(`${before[i]}>${d.state}`) ?? 0) + 1);
        before[i] = d.state;
      });
    }
    for (const step of ['upper>slide', 'slide>drop', 'drop>lower', 'lower>belt', 'belt>drop', 'drop>upper']) expect(seen.get(step) ?? 0).toBeGreaterThan(20);
    expect(loop.ducks).toHaveLength(DUCKS.COUNT);
    for (const d of loop.ducks) {
      const p = loop.pools[d.state];
      if (!p) continue;
      expect(d.x).toBeGreaterThanOrEqual(p.x0 - 0.05);
      expect(d.x).toBeLessThanOrEqual(p.x1 + 0.05);
      expect(d.z).toBeGreaterThanOrEqual(p.z0 - 0.05);
      expect(d.z).toBeLessThanOrEqual(p.z1 + 0.05);
      expect(d.y).toBeCloseTo(p.y);
    }
  });

  it('går én og én inn på sklien og båndet, og er like med samme frø', () => {
    const level = poolDayLevel();
    const [a, b] = [loopFor(level, 3), loopFor(level, 3)];
    for (let f = 0; f < 60 * 90; f++) {
      a.update(1 / 60);
      b.update(1 / 60);
      for (const state of ['slide', 'belt']) {
        const s = a.ducks.filter((d) => d.state === state).map((d) => d.s).sort((p, q) => p - q);
        for (let k = 1; k < s.length; k++) expect(s[k] - s[k - 1]).toBeGreaterThan(state === 'belt' ? DUCKS.BELT.gap - 0.02 : 0.5);
      }
    }
    expect(a.ducks.map((d) => [d.state, d.x.toFixed(4)])).toEqual(b.ducks.map((d) => [d.state, d.x.toFixed(4)]));
  });

  it('glir inn i sklien og opp båndet uten å hoppe, kommer jevnlig men tilfeldig, og holder seg unna sklien og båndet', () => {
    const level = poolDayLevel();
    const loop = loopFor(level, 5);
    const last = loop.ducks.map((d) => [d.x, d.y, d.z]);
    const before = loop.ducks.map((d) => d.state);
    const entries = [];
    let jump = 0, inside = 0;
    for (let f = 0; f < 60 * 600; f++) {
      loop.update(1 / 60);
      loop.ducks.forEach((d, i) => {
        const step = Math.hypot(d.x - last[i][0], d.y - last[i][1], d.z - last[i][2]);
        jump = Math.max(jump, step); // også ut av sklien: den faller ned i vannet
        if (d.state === 'slide' && before[i] !== 'slide') entries.push(f / 60);
        if (d.state === 'upper' || d.state === 'lower') {
          const a = loop.pools[d.state].avoid;
          if (d.x > a.x0 && d.x < a.x1 && d.z > a.z0 && d.z < a.z1) inside++; // (expect per and per bilde er for tregt)
        }
        last[i] = [d.x, d.y, d.z];
        before[i] = d.state;
      });
    }
    expect(inside).toBe(0); // aldri oppi sklien eller båndet
    expect(jump).toBeLessThan(0.2); // ingen teleportering (fart × tid er høyst sklienes toppfart / 60)
    const gaps = entries.slice(1).map((t, k) => t - entries[k]).sort((p, q) => p - q);
    expect(gaps[gaps.length >> 1]).toBeGreaterThan(2); // ikke i kø
    expect(gaps.at(-1)).toBeLessThan(60); // men jevnlig
  });

  it('den som vasser, skyver endene unna', () => {
    const level = poolDayLevel();
    const loop = loopFor(level);
    const d = loop.ducks.find((q) => q.state === 'lower');
    const me = { x: d.x + 0.2, y: loop.pools.lower.y, z: d.z, r: 0.7 };
    const x0 = d.x;
    for (let f = 0; f < 30; f++) loop.update(1 / 60, [me]);
    expect(d.x).toBeLessThan(x0 - 0.05);
  });

  it('along: punktet langs en linje', () => {
    const line = [[0, 0, 0], [3, 4, 0], [3, 4, 2]];
    const p = along(line, [0, 5, 7], 6);
    expect([p.x, p.y, p.z]).toEqual([3, 4, 1]);
    expect([p.dx, p.dz]).toEqual([0, 1]);
  });
});

describe('dagen', () => {
  it('begynner midt på dagen, går jevnt over i natt, lysner igjen og går rundt', () => {
    expect(dayAt(0).sky).toBe(SKIES.day);
    const night = ARC.find((k) => k.sky === 'night').t;
    expect(dayAt(night + 100).sky).toBe(SKIES.night);
    expect(dayAt(night + 100).daylight).toBeLessThan(0.25);
    let last = dayAt(0);
    for (let t = 5; t <= CYCLE * 2; t += 5) {
      const d = dayAt(t);
      expect(Math.abs(d.daylight - last.daylight)).toBeLessThan(0.08); // ingen sprang, heller ikke der den går rundt
      expect(Math.abs(d.cabins - last.cabins)).toBeLessThan(0.08);
      if (t <= night) expect(d.cabins).toBeGreaterThanOrEqual(last.cabins); // hyttene tennes utover kvelden
      last = d;
    }
    expect(dayAt(CYCLE + 30)).toEqual(dayAt(30));
    expect(dayClock(0)).toBe('13:00');
    expect(dayClock(night)).toBe('20:00');
    expect(dayClock(CYCLE - 1)).toMatch(/^12:5\d$/);
    expect(dayLabel(0)).toBe('AFTERNOON');
    expect(dayLabel(night + 1)).toBe('NIGHT');
    expect(dayLabel(ARC.find((k) => k.hour === 31.5).t)).toBe('MORNING');
  });

  it('dagslyset fra vinduene bakes i blinkegruppen sin, og den kan holdes fast uten å blafre', () => {
    const level = poolDayLevel();
    const day = collectLights(level).filter((l) => l.rgb && l.object && l.group === level.dayGroup);
    expect(day.length).toBeGreaterThan(10);
    expect(day.every((l) => l.state === LIGHT.FLICKER)).toBe(true);
    const flicker = new FlickerController(() => 0.001); // ville blafret med en gang
    flicker.pin(3, 0.4);
    for (let k = 0; k < 50; k++) expect(flicker.update(0.1)).not.toContain(3);
    expect(flicker.values[3]).toBe(0.4);
    flicker.pin(3, null);
    flicker.update(0.1);
    expect(flicker.values[3]).not.toBe(0.4);
  });
});
describe('sklien i Pool Day', () => {
  it('er åpen i starten: ingen balje eller håndtak, så vannet og endene renner rett inn', async () => {
    const { buildSlides } = await import('../src/world/slides.js');
    const level = poolDayLevel();
    expect(level.slides[0].inlet).toBe(true);
    const count = (out) => Object.values(out).reduce((n, m) => n + m.vertexCount, 0);
    const open = buildSlides(level, null);
    const closed = buildSlides({ ...level, slides: level.slides.map(({ inlet, ...s }) => s) }, null);
    expect(open.slideLeg.vertexCount).toBeLessThan(closed.slideLeg.vertexCount); // håndtaket er borte (bare beina)
    expect(count(open)).toBeLessThan(count(closed)); // og baljen
  });
});
