// Krittsporet i Noclip (core/chalk-trail.js): det man tegner, lagres per nivå og henger der neste tur, bleknet; svaret under en gammel
// tegning; krittbiten i lageret; og taket på hvor mye som lagres.
import { describe, expect, it } from 'vitest';
import { TRAIL, emptyTrail, readTrail, startRun, addStroke, strokesFor, replyFor } from '../src/core/chalk-trail.js';
import { storeLevel } from '../src/gen/noclip.js';
import { objectFits } from '../src/core/objects.js';

const stroke = (key, n = 4) => ({ key, pts: Array.from({ length: n * 2 }, (_, i) => (i % 2 ? 1.2 + i * 0.01 : 0.2 + i * 0.02)) });

describe('krittsporet', () => {
  it('en ny tur begynner uten kritt; en tur man fortsetter, beholder krittet og nummeret', () => {
    const t = { ...emptyTrail(), run: 1, has: true };
    expect(startRun(t, 2)).toMatchObject({ run: 2, has: false });
    expect(startRun(t, 2, true)).toMatchObject({ run: 1, has: true });
  });

  it('strøkene lagres per nivå i hele centimeter, og fra en tidligere tur er de gamle', () => {
    let t = { ...emptyTrail(), run: 1 };
    t = addStroke(t, 5, stroke('3,0,0,1'));
    expect(t.levels[5][0].pts.every(Number.isInteger)).toBe(true);
    expect(strokesFor(t, 5)[0]).toMatchObject({ key: '3,0,0,1', old: false });
    expect(strokesFor(t, 5)[0].pts[0]).toBeCloseTo(0.2);
    const next = startRun(t, 2);
    expect(strokesFor(next, 5)[0].old).toBe(true);
    expect(strokesFor(next, 6)).toEqual([]);
  });

  it('holdes under taket per nivå og til sammen: de eldste strøkene går først', () => {
    let t = { ...emptyTrail(), run: 1 };
    for (let k = 0; k < 40; k++) t = addStroke(t, 3, stroke(k + ',0,0,1', 50));
    expect(t.levels[3].reduce((n, s) => n + s.pts.length / 2, 0)).toBeLessThanOrEqual(TRAIL.LEVEL_POINTS);
    expect(t.levels[3].at(-1).key).toBe('39,0,0,1'); // det nyeste er med
    for (let d = 1; d <= 30; d++) for (let k = 0; k < 12; k++) t = addStroke({ ...t, run: d + 1 }, d, stroke(k + ',0,0,1', 50));
    const total = Object.values(t.levels).flat().reduce((n, s) => n + s.pts.length / 2, 0);
    expect(total).toBeLessThanOrEqual(TRAIL.TOTAL_POINTS);
  });

  it('svaret: bare under gamle tegninger, fast for turen, og fra Surveyoren eller den runde håndskriften', () => {
    let t = { ...emptyTrail(), run: 1 };
    for (let d = 1; d <= 40; d++) t = addStroke(t, d, stroke('3,0,0,1'));
    expect(Array.from({ length: 40 }, (_, k) => replyFor(t, k + 1)).filter(Boolean)).toEqual([]); // samme tur: ingen
    const later = startRun(t, 777);
    const replies = Array.from({ length: 40 }, (_, k) => replyFor(later, k + 1)).filter(Boolean);
    expect(replies.length).toBeGreaterThan(4);
    expect(replies.length).toBeLessThan(30);
    expect(new Set(replies.map((r) => r.hand))).toEqual(new Set(['surveyor', 'round']));
    expect(replyFor(later, 3)).toEqual(replyFor(later, 3));
    for (const r of replies) expect(r.key).toBe('3,0,0,1');
  });

  it('tåler ødelagte data, og krittbiten ligger ved firkanten i lageret', () => {
    expect(readTrail(null)).toEqual(emptyTrail());
    expect(readTrail({ run: 3, has: true, levels: { 2: [{ key: 'x', run: 1, pts: [1, 'a'] }, { key: '1,0,0,1', run: 1, pts: [1, 2] }] } }).levels[2]).toHaveLength(1);
    const store = storeLevel();
    const stick = store.objects.find((o) => o.id === 'chalkstick');
    expect(Math.hypot(stick.x - store.noclip.x, stick.z - store.noclip.z)).toBeLessThanOrEqual(1);
    expect(objectFits(store, stick)).toBe(true);
  });
});