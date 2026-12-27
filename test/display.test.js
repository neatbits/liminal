import { describe, expect, it } from 'vitest';
import { ASPECTS, fitAspect, frameDue } from '../src/view3d/display.js';

describe('bildet i fullskjerm', () => {
  it('32:9-skjerm med 16:9: halvparten så bredt, like høyt (svarte felt på sidene)', () => {
    expect(fitAspect(5120, 1440, ASPECTS['16:9'])).toEqual([2560, 1440]);
    expect(fitAspect(5120, 1440, ASPECTS['21:9'])).toEqual([3360, 1440]);
  });

  it('16:10-skjerm med 16:9: svarte felt over og under; skjermformat endrer ingenting', () => {
    expect(fitAspect(1920, 1200, ASPECTS['16:9'])).toEqual([1920, 1080]);
    expect(fitAspect(5120, 1440, ASPECTS.screen)).toEqual([5120, 1440]);
    expect(fitAspect(1920, 1080, ASPECTS['16:9'])).toEqual([1920, 1080]);
  });

  it('begrenset bildefrekvens hopper over bilder som kommer for tett', () => {
    const v = { settings: { fpsCap: 30 } };
    const drawn = [0, 8, 16, 25, 33, 41, 50, 58, 66].filter((t) => frameDue(v, t));
    expect(drawn).toEqual([0, 33, 66]);
    expect(frameDue({ settings: { fpsCap: 0 } }, 1)).toBe(true);
  });

  it('60 bilder i sekundet er 60 i snitt, også på skjermer der det ikke går opp', () => {
    for (const hz of [60, 75, 120, 143, 144, 165, 240]) {
      const v = { settings: { fpsCap: 60 } };
      let drawn = 0;
      for (let i = 0; i < hz * 10; i++) if (frameDue(v, 5000 + (i * 1000) / hz + (i % 3) * 0.3)) drawn++; // litt ujevne tider
      expect(Math.abs(drawn / 10 - 60), `${hz} Hz`).toBeLessThan(1);
    }
  });

  it('etter et langt opphold tas ikke de tapte bildene igjen', () => {
    const v = { settings: { fpsCap: 60 } };
    frameDue(v, 0);
    expect([3000, 3007, 3014, 3021].filter((t) => frameDue(v, t))).toEqual([3000, 3021]);
  });

  it('på pause tegnes høyst 30 bilder i sekundet, også uten begrensning; i gang igjen er det som valgt', () => {
    const v = { settings: { fpsCap: 0 }, mode: 'walk', walk: { paused: true } };
    const times = [0, 8, 16, 25, 33, 41, 50, 58, 66];
    expect(times.filter((t) => frameDue(v, t))).toEqual([0, 33, 66]);
    v.walk.paused = false;
    expect(times.filter((t) => frameDue(v, 100 + t))).toHaveLength(times.length);
  });
});
