// Følgelyset som trekker pusten (world/follow-breath.js): båndet bak en blafrer når man står stille, én gang per stopp.
import { describe, expect, it } from 'vitest';
import { BREATH, FollowBreath, breathLevel } from '../src/world/follow-breath.js';

const BANDS = 4;
const bandOf = (x) => Math.min(BANDS - 1, Math.floor(x / 30));
const DT = 1 / 60;

/** Går fra x0 til x1 med 1,4 m/s og står så stille i still s; gir alle svarene fra step. */
function walk(b, x0, x1, still) {
  const out = [];
  const dir = Math.sign(x1 - x0);
  for (let x = x0; dir * (x1 - x) > 0; x += dir * 1.4 * DT) out.push(b.step(DT, x, 10, bandOf, BANDS));
  for (let t = 0; t < still; t += DT) out.push(b.step(DT, x1, 10, bandOf, BANDS));
  return out;
}

describe('følgelyset som trekker pusten', () => {
  it('pusten stiger og legger seg, innenfor LOW–HIGH', () => {
    expect(breathLevel(0)).toBe(BREATH.LOW);
    expect(breathLevel(BREATH.LENGTH)).toBe(BREATH.LOW);
    for (let t = 0; t < BREATH.LENGTH; t += 0.05) {
      expect(breathLevel(t)).toBeGreaterThanOrEqual(BREATH.LOW);
      expect(breathLevel(t)).toBeLessThanOrEqual(BREATH.HIGH);
    }
    expect(breathLevel(BREATH.LENGTH / 2)).toBeGreaterThan(0.2);
  });

  it('blafrer i båndet bak en (motsatt veien man gikk) først etter en stund stille, og bare én gang', () => {
    const b = new FollowBreath();
    const out = walk(b, 40, 50, BREATH.STILL + BREATH.LENGTH + 3);
    const lit = out.filter(Boolean);
    expect(lit.length).toBeGreaterThan(0);
    expect(new Set(lit.map((r) => r.band))).toEqual(new Set([0])); // gikk østover i bånd 1: bak er bånd 0
    const first = out.findIndex(Boolean);
    const walked = Math.ceil(10 / (1.4 * DT));
    expect((first - walked) * DT).toBeGreaterThanOrEqual(BREATH.STILL - 2 * DT);
    expect(lit.length * DT).toBeLessThanOrEqual(BREATH.LENGTH + DT); // én pust, så stille
    expect(out.slice(-30).every((r) => r === null)).toBe(true);
  });

  it('vestover er det båndet øst for en som puster, og ingenting når det ikke finnes noe bånd bak', () => {
    const west = new FollowBreath();
    expect(new Set(walk(west, 50, 40, 5).filter(Boolean).map((r) => r.band))).toEqual(new Set([2]));
    const edge = new FollowBreath();
    expect(new Set(walk(edge, 20, 10, 5).filter(Boolean).map((r) => r.band))).toEqual(new Set([1])); // bånd 0 vestover: bak er bånd 1
    const none = new FollowBreath();
    expect(walk(none, 10, 20, 5).filter(Boolean)).toEqual([]); // bånd 0 østover: ingenting bak
  });

  it('går man videre, slutter pusten med en gang, og et nytt stopp gir en ny', () => {
    const b = new FollowBreath();
    walk(b, 40, 50, BREATH.STILL + 0.5);
    expect(b.step(DT, 50.2, 10, bandOf, BANDS)).toBeNull();
    const again = walk(b, 50.2, 55, BREATH.STILL + 1);
    expect(again.some(Boolean)).toBe(true);
  });
});
