import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { BallPitSim } from '../src/core/ball-pit-sim.js';
import { BALL_RADIUS, ballLayout } from '../src/world/ball-layout.js';

function pitLevel() {
  const level = createLevel({ w: 10, h: 10, theme: 'playroom' });
  for (let z = 1; z < 9; z++) for (let x = 1; x < 9; x++) level.tiles[z * 10 + x] = TILE.FLOOR;
  for (let z = 3; z < 7; z++) for (let x = 3; x < 7; x++) level.tiles[z * 10 + x] = TILE.WATER;
  return level;
}

describe('posisjonsbasert ballbinge-fysikk (BallPitSim)', () => {
  it('starter sovende og koster null steg til spilleren berører ballene', () => {
    const level = pitLevel();
    const balls = ballLayout(level).map((b, i) => ({ ...b, chunk: 0, slot: i }));
    const sim = new BallPitSim(balls, level, BALL_RADIUS, 1);
    expect(sim.awakeCount).toBe(0);
    sim.step(1 / 60);
    expect(sim.awakeCount).toBe(0);
    expect(sim.x[0]).toBeCloseTo(balls[0].x, 6);
  });

  it('vekker, dytter og sprer ballene rundt spilleren, og faller tilbake i søvn etterpå', () => {
    const level = pitLevel();
    const balls = ballLayout(level).map((b, i) => ({ ...b, chunk: 0, slot: i }));
    const sim = new BallPitSim(balls, level, BALL_RADIUS, 1);
    sim.pushPlayer(5, -0.1, 5, 2.5, 0, 0, 0.35);
    expect(sim.awakeCount).toBeGreaterThan(5);
    expect(sim.dirtyChunks[0]).toBe(1);
    expect(sim.clatter).toBeGreaterThan(0.2);

    // Simuler 4 sekunder: ballene spretter, kolliderer og faller til ro igjen uten NaN.
    for (let f = 0; f < 240; f++) sim.step(1 / 60);
    for (let i = 0; i < sim.n; i++) {
      expect(Number.isFinite(sim.x[i])).toBe(true);
      expect(Number.isFinite(sim.y[i])).toBe(true);
      expect(Number.isFinite(sim.z[i])).toBe(true);
    }
    expect(sim.awakeCount).toBeLessThan(10);
  });

  it('lar baller hoppe over bingekanten ut på gulvet og stoppe mot vegger', () => {
    const level = pitLevel();
    const sim = new BallPitSim([{ x: 6.9, y: 0.25, z: 5, chunk: 0, slot: 0 }], level, BALL_RADIUS, 1);
    sim._wake(0);
    sim.vx[0] = 4.5;
    sim.vy[0] = 1.8;
    for (let f = 0; f < 180; f++) sim.step(1 / 60);
    // Ballen fløy over kanten (x >= 7, gulv på y = 0) og stoppet innenfor veggen (x <= 9 - r).
    expect(sim.x[0]).toBeGreaterThan(7);
    expect(sim.x[0]).toBeLessThanOrEqual(9 - BALL_RADIUS + 1e-4);
    expect(sim.y[0]).toBeCloseTo(BALL_RADIUS, 2);
  });

  it('reset() setter alle baller tilbake til utgangsposisjonene i sovende tilstand', () => {
    const level = pitLevel();
    const balls = ballLayout(level).map((b, i) => ({ ...b, chunk: 0, slot: i }));
    const sim = new BallPitSim(balls, level, BALL_RADIUS, 1);
    sim.splash(5, 5, 2);
    for (let f = 0; f < 20; f++) sim.step(1 / 60);
    sim.reset();
    expect(sim.awakeCount).toBe(0);
    expect(sim.x[0]).toBeCloseTo(balls[0].x, 6);
    expect(sim.y[0]).toBeCloseTo(balls[0].y, 6);
  });
});
