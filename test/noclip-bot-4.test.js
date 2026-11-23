// Roboten gjennom Noclip, nivå 76–100 (test/noclip-bot.js): fra inngangen til tingen og ut, med spillets gange og kollisjon.
import { describe, expect, it } from 'vitest';
import { runLevel } from './noclip-bot.js';

describe('roboten gjennom Noclip', () => {
  it('kommer gjennom nivå 76–100: finner tingen, når den og går ut', () => {
    const bad = [];
    for (let index = 75; index < 100; index++) {
      const r = runLevel(index);
      if (!r.ok) bad.push(r);
    }
    expect(bad).toEqual([]);
  }, 600_000);
});