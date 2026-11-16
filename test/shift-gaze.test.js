// Blikket i Night Shift (gen/shift-gaze.js): skyggen kan holdes med blikket, men ikke for alltid – bildet (eller lyset) faller ut
// etter stare sekunder, kortere for hver natt, og i utfallet er den usett og flytter seg.
import { describe, expect, it } from 'vitest';
import { Gaze, GAZE } from '../src/gen/shift-gaze.js';
import { Stalker, NIGHTS } from '../src/gen/shift-ai.js';
import { shiftFacility } from '../src/gen/shift-graph.js';
import { mulberry32 } from '../src/core/rng.js';

describe('blikket i Night Shift', () => {
  it('faller ut etter stare sekunder med blikket på den, i DROP sekunder, og neste utfall kommer fortere', () => {
    const g = new Gaze(10);
    let t = 0;
    while (!g.update(0.1, true)) t += 0.1;
    expect(t).toBeCloseTo(10, 0);
    expect(g.dropped).toBe(true);
    for (let k = 0; k < GAZE.DROP * 10 + 1; k++) g.update(0.1, true);
    expect(g.dropped).toBe(false);
    let next = 0;
    while (!g.update(0.1, true)) next += 0.1;
    expect(next).toBeLessThan(10 * (1 - GAZE.AFTER) + 0.5);
  });

  it('roer seg når man ser bort, og nettene tåler kortere blikk etter hvert', () => {
    const g = new Gaze(10);
    for (let k = 0; k < 80; k++) g.update(0.1, true);
    for (let k = 0; k < 60; k++) g.update(0.1, false);
    expect(g.strain).toBe(0);
    const stare = NIGHTS.map((n) => n.stare);
    for (let k = 1; k < stare.length; k++) expect(stare[k]).toBeLessThan(stare[k - 1]);
  });

  it('holder man den på kameraet hele natten, drar den likevel – mens man ser på (Stalker.leave)', () => {
    const f = shiftFacility();
    const s = new Stalker(f, 1, mulberry32(1));
    const g = new Gaze(NIGHTS[0].stare);
    s.wait = 0;
    const seen = [s.node];
    for (let t = 0; t < 120; t += 0.1) {
      const watched = new Set([s.node]); // kameraet følger den hele tiden
      if (g.update(0.1, true) && s.leave()) g.cancel();
      if (g.dropped) watched.delete(s.node);
      s.update(0.1, watched);
      if (s.node !== seen.at(-1)) seen.push(s.node);
    }
    expect(seen.length).toBeGreaterThanOrEqual(4); // dro omtrent hver 20. sekund (ett hopp hver gang)
    expect(g.dropped).toBe(false);
  });

  it('har den ingen steder å dra (ved døren), drar den ikke', () => {
    const s = new Stalker(shiftFacility(), 1, mulberry32(1));
    s.node = s.goal = 'guard';
    expect(s.leave()).toBeNull();
  });

  it('ved døren holder blikket den, men får den ikke bort', () => {
    const f = shiftFacility();
    const s = new Stalker(f, 1, mulberry32(1));
    s.node = s.goal = 'guard';
    s.atDoor = 3;
    for (let k = 0; k < 30; k++) s.update(1, new Set(['guard']));
    expect(s.atDoor).toBe(3);
  });
});
