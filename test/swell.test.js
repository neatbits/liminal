// Dønningene (world/swell.js): bølgene i bølgebassenget i Pool Day. Høyden og helningen stemmer med hverandre, de går langs +z, dempes
// mot kanten, bygger seg opp jevnt, og endene flyter på dem og driver med dem (world/duck-loop.js lift / drift).
import { describe, expect, it } from 'vitest';
import { SWELL, swellAt, swellSlope, edgeFade, easeSwell, SWELL_GLSL } from '../src/world/swell.js';
import { poolDayLevel } from '../src/gen/pool-day.js';
import { slidePath } from '../src/core/slides.js';
import { DuckLoop } from '../src/world/duck-loop.js';
import { mulberry32 } from '../src/core/rng.js';

describe('dønningene', () => {
  it('høyden er mellom −1 og 1, helningen er den deriverte, og de går langs +z', () => {
    const e = 1e-4;
    for (const [x, z, t] of [[3.2, 4.1, 0], [10, 7.7, 3.3], [5.5, 14.2, 12.9]]) {
      expect(Math.abs(swellAt(x, z, t))).toBeLessThanOrEqual(1);
      const [gx, gz] = swellSlope(x, z, t);
      expect(gx).toBeCloseTo((swellAt(x + e, z, t) - swellAt(x - e, z, t)) / (2 * e), 4);
      expect(gz).toBeCloseTo((swellAt(x, z + e, t) - swellAt(x, z - e, t)) / (2 * e), 4);
    }
    // Hovedbølgen: samme høyde en bølgelengde lenger fram etter den tiden det tar å gå dit (bare den, uten den skrå).
    const { length, speed } = SWELL.MAIN;
    const main = (z, t) => Math.sin((2 * Math.PI / length) * (z - speed * t));
    expect(main(5 + speed * 2, 2)).toBeCloseTo(main(5, 0));
  });

  it('dempes mot kanten, bygger seg opp jevnt, og alle tall i GLSL er flyttall', () => {
    const pool = { x0: 3, z0: 3, x1: 15, z1: 15 };
    expect(edgeFade(3, 8, pool)).toBe(0);
    expect(edgeFade(16, 8, pool)).toBe(0);
    expect(edgeFade(3 + SWELL.EDGE / 2, 8, pool)).toBeCloseTo(0.5);
    expect(edgeFade(9, 9, pool)).toBe(1);
    let a = 0;
    for (let k = 0; k < 5; k++) a = easeSwell(a, 0.32, 0.1);
    expect(a).toBeCloseTo(SWELL.EASE * 0.5);
    for (let k = 0; k < 100; k++) a = easeSwell(a, 0.32, 0.1);
    expect(a).toBe(0.32);
    expect(SWELL.LEVELS.map((l) => l.amp)).toEqual([...SWELL.LEVELS.map((l) => l.amp)].sort((p, q) => p - q));
    expect(SWELL_GLSL).not.toMatch(/[^.\w]\d+[,)]/); // ingen heltall som argumenter (Direct3D, docs/windows.md)
  });

  it('endene flyter på bølgene og driver med dem, også når de lander fra sklien', () => {
    const level = poolDayLevel();
    const loop = new DuckLoop(level.poolDay, slidePath(level, level.slides[0]).samples, mulberry32(9));
    const amp = 0.32;
    let t = 0;
    loop.lift = (x, z) => amp * edgeFade(x, z, level.poolDay.lower) * swellAt(x, z, t);
    loop.drift = [0, amp * SWELL.DRIFT];
    const lower = loop.ducks.filter((d) => d.state === 'lower');
    const z0 = lower.reduce((s, d) => s + d.z, 0) / lower.length;
    for (let f = 0; f < 60 * 60; f++) {
      t += 1 / 60;
      loop.update(1 / 60);
      for (const d of loop.ducks) if (d.state === 'lower') expect(d.y).toBeCloseTo(loop.pools.lower.y + loop.lift(d.x, d.z), 6);
    }
    const now = loop.ducks.filter((d) => d.state === 'lower');
    expect(now.reduce((s, d) => s + d.z, 0) / now.length).toBeGreaterThan(z0); // mot solsengene (+z)
  });
});

describe('vippingen på bølgene', () => {
  it('baugen opp når det stiger framover, siden opp der det stiger til siden, flatt uten helning', async () => {
    const { waveTilt } = await import('../src/world/swell.js');
    expect(waveTilt([0, 0], 1.2)).toEqual([-0, 0]);
    const [up] = waveTilt([0, 0.3], 0); // baugen mot +z, det stiger mot +z
    expect(up).toBeLessThan(0); // rotation.x negativ: baugen opp ('YXZ')
    const [, roll] = waveTilt([0.3, 0], 0); // stiger mot +x: venstre side (lokal +x) opp
    expect(roll).toBeGreaterThan(0);
    const [p2, r2] = waveTilt([0, 0.3], Math.PI / 2); // baugen mot +x: helningen er nå på tvers
    expect(Math.abs(p2)).toBeLessThan(1e-9);
    expect(r2).toBeLessThan(0);
  });
});