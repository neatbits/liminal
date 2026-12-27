import { describe, expect, it } from 'vitest';
import { OBJECTS } from '../src/core/objects.js';
import { staysPut } from '../src/core/loose-props.js';

describe('gjenstander som kan tegnes samlet', () => {
  it('holder alt som flyttes eller skjules enkeltvis, utenfor', () => {
    const still = { id: 'sofa', x: 0, z: 0, rot: 0 };
    expect(staysPut(still, OBJECTS)).toBe(true);
    for (const key of ['moves', 'anim', 'vanish', 'gate', 'shiftHidden', 'surveyor', 'vista']) {
      expect(staysPut({ ...still, [key]: 1 }, OBJECTS), key).toBe(false);
    }
    for (const id of ['campkit', 'chalkstick', 'letter', 'key', 'officechair']) expect(staysPut({ id }, OBJECTS), id).toBe(false);
    expect(staysPut({ id: 'officechair', fixed: true }, OBJECTS)).toBe(true); // stolene som er skjøvet inn på nivå 14
  });
});
