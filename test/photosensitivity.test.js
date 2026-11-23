// Advarselen om lysfølsomhet (ui/photosensitivity.js): engelsk, og den sier det viktige.
import { describe, expect, it } from 'vitest';
import { PHOTOSENSITIVITY, STARTUP } from '../src/ui/photosensitivity.js';

describe('advarselen om lysfølsomhet', () => {
  it('advarer om blinkende lys og anfall, sier hva man gjør, og er på engelsk', () => {
    const text = PHOTOSENSITIVITY.lines.join(' ');
    for (const word of [/flashing/, /flicker/, /seizure/, /epilepsy/, /doctor/, /[Ss]top playing/, /breaks/]) expect(text).toMatch(word);
    expect(text).not.toMatch(/[æøåÆØÅ]/);
    expect(PHOTOSENSITIVITY.title).toBe('Photosensitivity warning');
  });

  it('går videre av seg selv etter en stund, men ikke på en tast som holdes ved oppstart', () => {
    expect(STARTUP.auto).toBeGreaterThanOrEqual(10000);
    expect(STARTUP.settle).toBeGreaterThan(0);
    expect(STARTUP.settle).toBeLessThan(1000);
  });
});
