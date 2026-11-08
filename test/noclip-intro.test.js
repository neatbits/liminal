import { describe, expect, it } from 'vitest';
import { INTRO, stepIntro, introText } from '../src/gen/noclip-intro.js';

const none = { walked: 0, turned: 0, flash: false, used: false };
const run = (state, seconds, f, dt = 0.1) => {
  for (let t = 0; t < seconds; t += dt) state = stepIntro(state, dt, f);
  return state;
};

describe('første tur i Noclip (gen/noclip-intro.js)', () => {
  it('går videre når man har gjort det hintet sier – men ikke før det har stått en liten stund', () => {
    const walked = { ...none, walked: 6, turned: 1.2 };
    expect(run({ index: 0, elapsed: 0 }, 1, walked).index).toBe(0); // gjort, men står minst min sekunder
    expect(run({ index: 0, elapsed: 0 }, INTRO[0].min + 0.2, walked).index).toBe(1);
    expect(run({ index: 1, elapsed: 0 }, INTRO[1].min + 0.2, { ...walked, flash: true }).index).toBe(2);
  });

  it('går videre av seg selv etter en stund, og slutter med lageret', () => {
    let state = { index: 0, elapsed: 0 };
    for (const step of INTRO) state = run(state, step.max + 0.2, none);
    expect(state.index).toBe(INTRO.length);
    expect(INTRO[INTRO.length - 1].text[0]).toMatch(/storeroom is at the back/);
    expect(stepIntro(state, 1, none)).toEqual(state); // ferdig: ingenting mer
  });

  it('har tekst for mus og tastatur og for berøring, på engelsk', () => {
    expect(introText(0)).toMatch(/WASD/);
    expect(introText(0, true)).toMatch(/thumb/);
    expect(introText(INTRO.length)).toBeNull();
    for (const s of INTRO) for (const t of s.text) expect(t).not.toMatch(/[æøå]/i);
  });
});
