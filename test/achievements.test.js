import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, achievementStats, newAchievements, withAchievements, withFact } from '../src/core/achievements.js';
import { VARIANTS } from '../src/gen/variants.js';
import { STORY } from '../src/gen/story.js';

const ids = (list) => list.map((a) => a.id);

describe('prestasjonene (core/achievements.js)', () => {
  it('har unike id-er som Steam vil ha dem, og engelske tekster', () => {
    expect(new Set(ids(ACHIEVEMENTS)).size).toBe(ACHIEVEMENTS.length);
    for (const a of ACHIEVEMENTS) {
      expect(a.id).toMatch(/^[A-Z0-9_]+$/);
      expect(`${a.label} ${a.hint}`).not.toMatch(/[æøå]/i);
    }
  });

  it('tjenes etter rekordene og turen man er på, og bare én gang', () => {
    expect(newAchievements({})).toEqual([]);
    const runs = { noclip: { letters: [0, 1, 2], bestDepth: 4, bestDistance: 300 } };
    expect(ids(newAchievements(runs))).toEqual(['NOCLIPPED', 'FIRST_LETTER']);
    expect(ids(newAchievements(runs, { depth: 12, distance: 1200 }))).toEqual(['NOCLIPPED', 'FIRST_LETTER', 'LEVEL_10', 'ONE_KM']);
    const saved = withAchievements(runs, ['NOCLIPPED', 'FIRST_LETTER'], '2026-11-05');
    expect(saved.achievements).toEqual({ NOCLIPPED: '2026-11-05', FIRST_LETTER: '2026-11-05' });
    expect(newAchievements(saved)).toEqual([]);
  });

  it('husker faktaene: variantene man har sett, hvor dypt man gikk tilbake fra og hvor langt uten lommelykt', () => {
    let runs = withFact({}, { seen: 'pool:cathedral', returnedFrom: 6, dark: 3 });
    runs = withFact(runs, { seen: 'pool:cathedral', returnedFrom: 11, dark: 2 });
    expect(runs.facts).toEqual({ seen: ['pool:cathedral'], returnedFrom: 11, dark: 3 });
    expect(ids(newAchievements(runs))).toEqual(['BACK_TO_STORE', 'TILED_CATHEDRAL']);
    for (const v of VARIANTS.pool) runs = withFact(runs, { seen: `pool:${v.id}` });
    expect(ids(newAchievements(runs))).toContain('EVERY_POOL'); // alle Poolrooms-variantene i gen/variants.js
  });

  it('de hemmelige følger historien: alle brevene, slutten, ferskenboksen og den høye', () => {
    const all = { noclip: { letters: [...Array(100).keys()], finished: 1, bestDepth: 100 } };
    const got = ids(newAchievements(all));
    for (const id of ['ALL_LETTERS', 'ELLIS_SAYS_HELLO', 'PEACHES', 'IT_LOOKS_TIRED', 'FIFTY_LETTERS']) expect(got).toContain(id);
    for (const a of ACHIEVEMENTS.filter((q) => q.secret)) expect(['ALL_LETTERS', 'ELLIS_SAYS_HELLO', 'PEACHES', 'IT_LOOKS_TIRED', 'IT_ONLY_ARRIVES', 'LIMEN_CHECKMATE']).toContain(a.id);
    // Brevene prestasjonene peker på, har tingene i området (gen/story.js).
    expect(STORY[30].some((i) => i.id === 'peachtin')).toBe(true);
    expect(achievementStats(all).depth).toBe(100); // den høye sitter ved døren på nivå 100 (gen/zones.js)
    expect(ids(newAchievements({ noclip: { bestDepth: 99 } }))).not.toContain('IT_LOOKS_TIRED');
  });

  it('tjenes også i de øvrige spillmodusene (Night Shift, Spot the wrong, The Descent, Lights Out)', () => {
    expect(ids(newAchievements({ shift: { won: 7, cleared: 6 } }))).toEqual(['SHIFT_FIRST']);
    expect(ids(newAchievements({ shift: { won: 7, cleared: 7 } }))).toEqual(['SHIFT_FIRST', 'SHIFT_ALL']);
    expect(ids(newAchievements({ spot: { wins: 1, bestTime: 210 } }))).toEqual(['SPOT_ESCAPE']);
    expect(ids(newAchievements({ spot: { wins: 1, bestTime: 165 } }))).toEqual(['SPOT_ESCAPE', 'SPOT_FAST']);
    expect(ids(newAchievements({}, { descentDepth: 5 }))).toEqual(['DESCENT_DEEP']);
    expect(ids(newAchievements({ descent: { bestDepth: 10 } }))).toEqual(['DESCENT_DEEP', 'DESCENT_ABYSS']);
    expect(ids(newAchievements(withFact({}, { lightsCleared: 1 })))).toEqual(['ENDLESS_LIGHTS']);
  });
});
