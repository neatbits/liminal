// Spillene på arkademaskinene (core/arcade/): hvert av dem kan begynnes, spilles, gi poeng og tapes, og tegner seg selv.
import { describe, expect, it } from 'vitest';
import { ARCADE_VARIANTS } from '../src/core/arcades.js';
import { GAMES } from '../src/core/arcade/index.js';
import { Cabinet, FIRST_HIGH } from '../src/core/arcade/cabinet.js';
import { MAP } from '../src/core/arcade/maze.js';
import { COLS, ROWS, matches, settle } from '../src/core/arcade/blocks.js';
import { groundY, SAFE } from '../src/core/arcade/lunar.js';
import { LEDGES } from '../src/core/arcade/jungle.js';
import { BLIPS } from '../src/audio/arcade-blips.js';
import { cabinetInFront } from '../src/view3d/arcade-play.js';
import { createLevel, TILE } from '../src/core/level.js';

const DT = 1 / 60;
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** En pen som krever ekte tall og kjente farger. */
const pen = () => {
  let n = 0;
  const check = (...a) => { n++; for (const v of a.flat(2)) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('NaN'); else if (v === undefined || v === null) throw new Error('mangler'); };
  return { rect: check, line: check, circle: check, poly: check, text: check, count: () => n };
};
const start = (v, seed = 7) => {
  const c = new Cabinet(v, 0, seeded(seed));
  c.update(DT, {});
  c.update(DT, { fire: true });
  return c;
};

describe('arkadespillene', () => {
  it('hver av de ti maskinene har sitt eget spill med en tekst om tastene', () => {
    expect(Object.keys(GAMES).sort()).toEqual(ARCADE_VARIANTS.map((v) => v.motif).sort());
    for (const g of Object.values(GAMES)) expect(g.keys).toMatch(/ – /);
  });

  it.each(ARCADE_VARIANTS.map((v, k) => [v.name, k]))('%s: tåler vilkårlige taster, gir poeng, tegner seg og har lyder', (name, k) => {
    let best = 0;
    for (const seed of [3, 11, 29]) {
      const rand = seeded(seed), c = start(k, seed), p = pen();
      expect(c.phase).toBe('play');
      let raw = {};
      for (let i = 0; i < 60 * 90; i++) {
        if (i % 14 === 0) raw = { x: Math.floor(rand() * 3) - 1, y: Math.floor(rand() * 3) - 1, fire: rand() < 0.5 };
        c.update(DT, raw);
        if (i % 40 === 0) c.draw(p);
        for (const s of c.sounds()) expect(BLIPS).toContain(s);
        best = Math.max(best, c.state.score);
      }
      expect(p.count()).toBeGreaterThan(500);
    }
    if (name !== 'LUNAR HAUL') expect(best, name).toBeGreaterThan(0); // der må man lande: piloten under
  });

  it.each(ARCADE_VARIANTS.map((v, k) => [v.name, k]))('%s: gjør man ingenting, er det slutt til slutt – og så kan man begynne igjen', (name, k) => {
    const c = start(k);
    for (let i = 0; i < 60 * 400 && c.phase === 'play'; i++) c.update(DT, {});
    expect(c.phase).toBe('over');
    c.update(DT, { fire: true });
    expect(c.phase).toBe('over'); // ikke med en gang
    for (let i = 0; i < 60; i++) c.update(DT, {});
    c.update(DT, { fire: true });
    expect([c.phase, c.state.score < 100]).toEqual(['play', true]);
  });

  it('mellomrom som alt er holdt nede når man går bort til maskinen, begynner ikke spillet', () => {
    const c = new Cabinet(0);
    for (let i = 0; i < 30; i++) c.update(DT, { fire: true });
    expect(c.phase).toBe('title');
  });

  it('rekorden: den på maskinen til den slås, og så ens egen', () => {
    const c = start(0);
    expect(c.high).toBe(FIRST_HIGH);
    c.state.score = 20000;
    c.update(DT, {});
    expect([c.high, c.record]).toEqual([20000, true]);
    expect(new Cabinet(0, 20000).high).toBe(20000);
  });

  it('CIRCUIT RUN: alle ladningene kan nås', () => {
    const open = (x, y) => MAP[y]?.[x] && MAP[y][x] !== '#', seen = new Set(['7,9']), queue = [[7, 9]];
    for (const [x, y] of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${x + dx},${y + dy}`;
      if (open(x + dx, y + dy) && !seen.has(key)) { seen.add(key); queue.push([x + dx, y + dy]); }
    }
    expect(seen.size).toBe(MAP.join('').replaceAll('#', '').length);
  });

  it('PRISM DROP: tre på linje, også på skrå, forsvinner, og resten faller', () => {
    const grid = new Array(COLS * ROWS).fill(0), at = (x, y) => (ROWS - 1 - y) * COLS + x;
    for (const k of [0, 1, 2]) grid[at(k, k)] = 2;
    grid[at(1, 0)] = 1;
    grid[at(0, 1)] = 3;
    expect([...matches(grid)].sort((a, b) => a - b)).toEqual([at(2, 2), at(1, 1), at(0, 0)]);
    for (const i of matches(grid)) grid[i] = 0;
    settle(grid);
    expect([grid[at(0, 0)], grid[at(1, 0)], grid[at(0, 1)]]).toEqual([3, 1, 0]);
  });

  it('LUNAR HAUL: en enkel pilot får landet', () => {
    const c = start(ARCADE_VARIANTS.findIndex((v) => v.motif === 'lunar'));
    for (let i = 0; i < 60 * 60 && c.phase === 'play' && !c.state.n; i++) {
      const s = c.state, pad = ((s.pad + 0.5) / 12) * 240, off = pad - s.x;
      const over = groundY(s, s.x) - s.y, want = Math.abs(off) > 14 ? 4 : Math.min(SAFE.VY - 10, 8 + over * 0.2);
      c.update(DT, { x: Math.sign(Math.max(-13, Math.min(13, off * 0.5)) - s.vx) * (Math.abs(off * 0.5 - s.vx) > 2 ? 1 : 0), fire: s.vy > want });
    }
    expect(c.state.n).toBeGreaterThan(0);
  });

  it('MOSS RELAY: et hopp når greinen over, og alle greinene overlapper den neste', () => {
    const rise = (152 * 152) / (2 * 300);
    for (let k = 1; k < LEDGES.length; k++) {
      const [[y0, a0, a1], [y1, b0, b1]] = [LEDGES[k - 1], LEDGES[k]];
      expect(rise).toBeGreaterThan(y0 - y1 + 3);
      expect(Math.min(a1, b1) - Math.max(a0, b0)).toBeGreaterThan(20);
    }
  });
});

describe('maskinen man står foran', () => {
  it('bare forfra, nær nok, når man ser på den', () => {
    const level = createLevel({ w: 12, h: 12 });
    level.tiles.fill(TILE.FLOOR);
    level.objects = [{ id: 'arcade2', x: 5, z: 5, rot: 0 }, { id: 'arcade2', x: 6, z: 5, rot: 0 }];
    const you = { x: 5.5, z: 6.5, yaw: 0, floorY: 0 };
    expect(cabinetInFront(level, you)?.o).toBe(level.objects[0]);
    expect(cabinetInFront(level, { ...you, x: 6.4 })?.o).toBe(level.objects[1]);
    expect(cabinetInFront(level, { ...you, yaw: Math.PI })).toBeNull();
    expect(cabinetInFront(level, { ...you, z: 8 })).toBeNull();
    expect(cabinetInFront(level, { ...you, z: 4.2, yaw: Math.PI })).toBeNull(); // bak den
    expect(cabinetInFront(level, { ...you, floorY: 3 })).toBeNull();
  });
});
