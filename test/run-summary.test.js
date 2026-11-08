import { describe, expect, it } from 'vitest';
import { RunStats } from '../src/view3d/run-summary.js';
import { levelName, VARIANTS } from '../src/gen/variants.js';
import { generateLevel } from '../src/gen/index.js';
import { nextLevel } from '../src/gen/endless.js';
import { getTheme } from '../src/core/themes.js';
import { mulberry32 } from '../src/core/rng.js';

/** En tur: walk(metres) på hvert nivå, depth per nivå, sekunder i alt. */
function run(stats, levels, seconds) {
  levels.forEach(([metres, depth], k) => {
    if (k) stats.leaving({ distance: levels[k - 1][0] });
    stats.update(seconds / levels.length, depth);
  });
  return { distance: levels[levels.length - 1][0] };
}

describe('oppsummeringen av en tur (view3d/run-summary.js)', () => {
  it('legger sammen meterne fra alle nivåene, dypeste nivå og tiden, med kassettene', () => {
    const stats = new RunStats();
    stats.reset({ deepest: 9 });
    const walker = run(stats, [[120, 1], [300, 2], [80, 3]], 140);
    expect(stats.summary({ mode: 'tapes', walker, tapes: 7 })).toEqual({ mode: 'tapes', depth: 3, walked: 500, time: 140, tapes: 7, letters: 0, record: false, best: 9 });
  });

  it('Noclip: hvor langt inn, nye brev, og rekorden når man kom lenger enn før', () => {
    const stats = new RunStats();
    stats.reset({ noclip: { bestDistance: 400, bestDepth: 5 } });
    const walker = run(stats, [[900, 1]], 300);
    const s = stats.summary({ mode: 'noclip', walker, depth: 8, distance: 612.4, letters: 3 });
    expect(s).toMatchObject({ mode: 'noclip', depth: 8, distance: 612, walked: 900, letters: 3, record: true, best: 612 });
    // Første tur: ingen rekord å slå, så ingen «lengst noensinne».
    const first = new RunStats();
    run(first, [[200, 1]], 60);
    expect(first.summary({ mode: 'noclip', walker: { distance: 200 }, depth: 2, distance: 90 }).record).toBe(false);
  });

  it('ingen oppsummering for en rask titt, uten å ha kommet noe sted, eller når modusen har sin egen resultatside', () => {
    const quick = new RunStats();
    run(quick, [[30, 2]], 8);
    expect(quick.summary({ mode: 'tapes', walker: { distance: 30 } })).toBeNull();
    const nowhere = new RunStats();
    run(nowhere, [[300, 0]], 200);
    expect(nowhere.summary({ mode: 'tapes', walker: { distance: 300 } })).toBeNull();
    const own = new RunStats();
    run(own, [[300, 4]], 200);
    own.skip();
    expect(own.summary({ mode: 'tapes', walker: { distance: 300 } })).toBeNull();
    own.reset();
    run(own, [[300, 4]], 200);
    expect(own.summary({ mode: 'tapes', walker: { distance: 300 } })).not.toBeNull(); // ny tur: skip gjelder ikke lenger
  });
});

describe('navnet i tittelkortet (gen/variants.js levelName)', () => {
  it('variantens navn, ellers temaets – og alle navnene er engelske og ulike', () => {
    expect(levelName({ theme: 'pool', variant: 'cathedral' })).toBe('The Tiled Cathedral');
    expect(levelName({ theme: 'pool', variant: 'classic' })).toBe(getTheme('pool').label);
    expect(levelName({ theme: 'mall', variant: 'classic' })).toBe(getTheme('mall').label);
    expect(levelName({ theme: 'office' })).toBe(getTheme('office').label);
    const names = Object.values(VARIANTS).flat().map((v) => v.name).filter(Boolean);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(n).not.toMatch(/[æøå]/i);
  });

  it('genererte nivåer husker varianten, og de uendelige nivåene bruker navnet', () => {
    const level = generateLevel({ theme: 'pool', w: 30, h: 26, seed: 14 });
    expect(VARIANTS.pool.map((v) => v.id)).toContain(level.variant);
    expect(generateLevel({ theme: 'pool', w: 30, h: 26, seed: 14, vary: false }).variant).toBeUndefined();
    const { level: next, label } = nextLevel(2, 'garage', mulberry32(3), { corridor: 0 }, 1, 'pool');
    expect(label).toBe(levelName(next));
  });
});
