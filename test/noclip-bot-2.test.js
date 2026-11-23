// Roboten gjennom Noclip, nivå 26–50 (test/noclip-bot.js): fra inngangen til tingen og ut, med spillets gange og kollisjon.
import { describe, expect, it } from 'vitest';
import { runLevel } from './noclip-bot.js';

describe('roboten gjennom Noclip', () => {
  it('kommer gjennom nivå 26–50: finner tingen, når den og går ut', () => {
    const bad = [];
    for (let index = 25; index < 50; index++) {
      const r = runLevel(index);
      if (!r.ok) bad.push(r);
    }
    expect(bad).toEqual([]);
  }, 600_000);
});