import { describe, expect, it } from 'vitest';
import { NOCLIP_NAMES, noclipName } from '../src/gen/noclip-names.js';
import { LAST_LEVEL } from '../src/gen/noclip-levels.js';
import { ACHIEVEMENTS } from '../src/core/achievements.js';

describe('navnene på de hundre nivåene (gen/noclip-names.js)', () => {
  it('ett navn per nivå, alle unike, korte og på engelsk', () => {
    expect(NOCLIP_NAMES).toHaveLength(LAST_LEVEL);
    expect(new Set(NOCLIP_NAMES.map((n) => n.toLowerCase())).size).toBe(LAST_LEVEL);
    for (const name of NOCLIP_NAMES) {
      expect(name.length, name).toBeLessThanOrEqual(28); // får plass i tittelkortet
      expect(name, name).not.toMatch(/[æøåÆØÅ]/);
    }
    expect(noclipName(1)).toBe('The Yellow Rooms');
    expect(noclipName(100)).toBe('You Were Never Lost');
    expect(noclipName(101)).toBeNull(); // butikken på slutten har sitt eget tittelkort
  });

  it('ingen heter det samme som en prestasjon (de skal ikke røpe dem)', () => {
    const labels = new Set(ACHIEVEMENTS.map((a) => a.label.toLowerCase()));
    for (const name of NOCLIP_NAMES) expect(labels.has(name.toLowerCase()), name).toBe(false);
  });
});
