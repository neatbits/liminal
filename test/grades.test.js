import { describe, expect, it } from 'vitest';
import { GRADES, MOOD_GRADES, NEUTRAL, gradeFor, applyGrade } from '../src/core/grades.js';
import { THEMES } from '../src/core/themes.js';
import { MOOD_IDS } from '../src/gen/moods.js';

describe('fargebehandlingen (core/grades.js)', () => {
  it('har en tone for hvert tema og hver stemning, og ukjente temaer er nøytrale', () => {
    for (const id of Object.keys(THEMES)) expect(GRADES[id], id).toBeDefined();
    for (const id of MOOD_IDS) expect(MOOD_GRADES[id], id).toBeDefined();
    expect(gradeFor('nothing')).toEqual({ ...NEUTRAL });
  });

  it('er forsiktig: ingen tema flytter en farge mye, og svart og hvitt blir nesten der de var', () => {
    for (const [id, g] of Object.entries(GRADES)) {
      const grade = gradeFor(id);
      expect(Math.max(...applyGrade([0, 0, 0], grade)), id).toBeLessThan(0.05);
      expect(Math.min(...applyGrade([1, 1, 1], grade)), id).toBeGreaterThan(0.8);
      for (const c of [[0.5, 0.5, 0.5], [0.8, 0.6, 0.2], [0.2, 0.5, 0.7]]) {
        const out = applyGrade(c, grade);
        for (let i = 0; i < 3; i++) expect(Math.abs(out[i] - c[i]), `${id} ${c}`).toBeLessThan(0.15);
      }
      expect(g.sat).toBeGreaterThan(0.6);
      expect(g.sat).toBeLessThan(1.25);
    }
  });

  it('har temaets karakter: Level 0 gulere, Poolrooms blåere, sykehuset blekere', () => {
    const grey = [0.6, 0.6, 0.6];
    const [r, g, b] = applyGrade(grey, gradeFor('backrooms'));
    expect(r).toBeGreaterThan(b);
    const pool = applyGrade(grey, gradeFor('pool'));
    expect(pool[2]).toBeGreaterThan(pool[0]);
    const colour = [0.8, 0.4, 0.3];
    const spread = (c) => Math.max(...c) - Math.min(...c);
    expect(spread(applyGrade(colour, gradeFor('ward')))).toBeLessThan(spread(colour));
  });

  it('stemningen tar fargene bort og strammer kontrasten mot Nightmare', () => {
    const colour = [0.8, 0.4, 0.3];
    const spread = (c) => Math.max(...c) - Math.min(...c);
    const normal = spread(applyGrade(colour, gradeFor('office', 'normal')));
    const nightmare = spread(applyGrade(colour, gradeFor('office', 'nightmare')));
    expect(nightmare).toBeLessThan(normal * 0.8);
    expect(gradeFor('office', 'nightmare').contrast).toBeGreaterThan(gradeFor('office', 'normal').contrast);
    expect(gradeFor('office', null)).toEqual(gradeFor('office', 'normal')); // oversikten
    for (const id of MOOD_IDS) for (const v of gradeFor('pool', id).lift) expect(v).toBeGreaterThanOrEqual(0);
  });
});
