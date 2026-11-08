import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { mulberry32 } from '../src/core/rng.js';
import { FIGURE, figureHeight } from '../src/core/figure.js';
import { MonsterAI, MONSTER } from '../src/world/monster-ai.js';

function hall() {
  const level = createLevel({ w: 44, h: 13 });
  fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 42, z1: 11 }), TILE.FLOOR);
  return level;
}

const S = MONSTER.SHY;
const looking = () => ({ x: 3.5, z: 6.5, y: 0, yaw: -Math.PI / 2 }); // mot +x, ned hele hallen
const dist = (m, p) => Math.hypot(m.x - p.x, m.z - p.z);

/** Kjører til den viser seg; returnerer sekundene det tok. */
function untilSeen(m, p, limit = 1000) {
  for (let t = 0; t < limit; t += 0.5) if (m.update(0.5, p, false) === 'appear') return t;
  return Infinity;
}

describe('den sorte skikkelsen i Noclip – sky', () => {
  it('viser seg sjelden: først etter flere minutter, og lenge mellom hver gang', () => {
    const m = new MonsterAI(hall(), mulberry32(2));
    m.beShy();
    const p = looking();
    expect(untilSeen(m, p)).toBeGreaterThanOrEqual(S.first[0] - 1);
    for (let t = 0; t < 30 && m.visible; t += 0.5) m.update(0.5, p, false);
    expect(m.visible).toBe(false);
    expect(m.lurkIn).toBeGreaterThanOrEqual(S.every[0]);
  });

  it('står langt unna og stille – kommer aldri mot en', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const m = new MonsterAI(hall(), mulberry32(seed));
      m.beShy(0);
      const p = looking();
      expect(m.update(0.1, p, false)).toBe('appear');
      const d0 = dist(m, p);
      expect(d0).toBeGreaterThanOrEqual(S.lurk[0] - 1);
      const at = [m.x, m.z];
      for (let t = 0; t < 10 && m.visible; t += 0.1) {
        m.update(0.1, p, false);
        expect([m.x, m.z]).toEqual(at);
      }
      expect(m.visible).toBe(false); // borte når tiden er ute
    }
  });

  it('er borte lenge før man når fram når man går mot den', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const m = new MonsterAI(hall(), mulberry32(seed));
      m.beShy(0);
      const p = looking();
      m.update(0.1, p, false);
      let closest = Infinity;
      for (let t = 0; t < 10 && m.visible; t += 0.05) {
        p.x += 3.1 * 0.05; // løper rett mot den
        if (m.update(0.05, p, false) !== 'vanish') closest = Math.min(closest, dist(m, p));
      }
      expect(m.visible).toBe(false);
      expect(closest).toBeGreaterThanOrEqual(S.vanish - 0.5);
    }
  });

  it('jakter aldri i mørket, og forsvinner når lyset går', () => {
    const m = new MonsterAI(hall(), mulberry32(7));
    m.beShy(0);
    const p = looking();
    expect(m.update(0.1, p, false)).toBe('appear');
    expect(m.update(0.1, p, true)).toBe('vanish');
    for (let t = 0; t < 900; t += 0.5) {
      expect(m.update(0.5, p, true)).not.toBe('hunt');
      expect(m.visible).toBe(false);
    }
  });

  it('klokka følger med fra område til område', () => {
    const m = new MonsterAI(hall(), mulberry32(1));
    m.beShy(37);
    expect(m.lurkIn).toBe(37);
  });
});

describe('den sorte skikkelsen – høyde', () => {
  it('er høyere enn et menneske, men bøyer seg under lave tak og går aldri gjennom taket', () => {
    expect(FIGURE.height).toBeGreaterThanOrEqual(2.3);
    expect(FIGURE.plane[1]).toBeGreaterThan(FIGURE.height + 0.2);
    expect(figureHeight(4)).toBe(FIGURE.height);
    expect(figureHeight(2.3)).toBeCloseTo(2.2);
    expect(figureHeight(1)).toBe(FIGURE.low);
  });
});
