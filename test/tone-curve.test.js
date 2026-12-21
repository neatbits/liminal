// Tonekurvene i sluttpasset (core/tone-curve.js, view3d/film-shader.js) mot akseptkriteriene i grafikkplanen, fase 1.
import { describe, it, expect } from 'vitest';
import { neutral, film, tone, filmGain, filmLuminance, encode, decode, luminance, FILM, CURVES } from '../src/core/tone-curve.js';
import { graphicsOptions } from '../src/core/graphics.js';

const ramp = [0, 0.002, 0.01, 0.03, 0.08, 0.18, 0.4, 0.8, 1.5, 3, 8, 30, 200];
const ratio = (c) => [c[0] / c[2], c[1] / c[2]];

describe('tone curves', () => {
  it('both curves keep a grey card grey', () => {
    for (const curve of ['neutral', 'film']) {
      for (const x of ramp) {
        const [r, g, b] = tone(curve, [x, x, x]);
        expect(Math.abs(r - g) + Math.abs(g - b)).toBeLessThan(1e-9);
      }
    }
  });

  it('rise steadily from black and never pass white', () => {
    for (const curve of ['neutral', 'film']) {
      let last = -1;
      for (const x of ramp) {
        const y = tone(curve, [x, x, x])[0];
        expect(y).toBeGreaterThanOrEqual(last);
        expect(y).toBeLessThanOrEqual(1);
        last = y;
      }
      expect(tone(curve, [0, 0, 0])).toEqual([0, 0, 0]);
    }
  });

  it('film gives mid grey the same brightness as neutral, so an A/B compares the shape', () => {
    expect(FILM.GAIN).toBeCloseTo(filmGain(), 3);
    const g = FILM.GREY;
    expect(film([g, g, g])[0]).toBeCloseTo(neutral([g, g, g])[0], 3);
  });

  it('film keeps the hue of a dim warm room (neutral turns it orange-red)', () => {
    const dim = [0.05, 0.03, 0.015];
    const [rb, gb] = ratio(film(dim));
    expect(rb).toBeCloseTo(dim[0] / dim[2], 6);
    expect(gb).toBeCloseTo(dim[1] / dim[2], 6);
    expect(ratio(neutral(dim))[0]).toBeGreaterThan(3 * rb); // det planen advarer mot
  });

  it('film keeps a coloured wall saturated and pulls only overbright colour toward its own grey', () => {
    const wall = [1, 0.6, 0.3];
    const out = film(wall);
    expect(ratio(out)[0]).toBeCloseTo(ratio(wall)[0], 6);
    const hot = film([40, 10, 2]);
    expect(Math.max(...hot)).toBeLessThanOrEqual(1 + 1e-9);
    expect(hot[0]).toBeGreaterThanOrEqual(hot[1]);
    expect(hot[1]).toBeGreaterThanOrEqual(hot[2]); // samme rekkefølge på kanalene: ingen fargeskift
    expect(luminance(hot)).toBeCloseTo(filmLuminance(luminance([40, 10, 2])), 6);
  });

  it('film has a soft shoulder: highlights roll off instead of clipping', () => {
    const y1 = film([1, 1, 1])[0];
    const y4 = film([4, 4, 4])[0];
    expect(y1).toBeLessThan(0.95);
    expect(y4).toBeGreaterThan(y1);
    expect(y4).toBeLessThan(1);
  });

  it('encode and decode are inverse', () => {
    for (const x of [0, 0.001, 0.01, 0.2, 0.7, 1]) expect(decode(encode(x))).toBeCloseTo(x, 9);
  });

  it('the setting reaches the post pass, defaulting to neutral', () => {
    expect(CURVES.map(([id]) => id)).toEqual(['neutral', 'film']);
    expect(graphicsOptions({}).curve).toBe('neutral');
    expect(graphicsOptions({ toneCurve: 'film' }).curve).toBe('film');
    expect(graphicsOptions({ toneCurve: 'agx' }).curve).toBe('neutral');
  });
});
