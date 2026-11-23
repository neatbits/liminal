import { describe, it, expect } from 'vitest';
import { ARC, noclipSky, nearestSky, applyNoclipSky } from '../src/gen/noclip-sky.js';
import { SKIES, skyOf, blendSky } from '../src/core/windows.js';
import { createLevel, cloneLevel } from '../src/core/level.js';
import { zoneLevel } from '../src/gen/zones.js';
import { levelSeed } from '../src/gen/noclip-levels.js';
import { mulberry32 } from '../src/core/rng.js';

const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));

describe('døgnet i vinduene (gen/noclip-sky.js)', () => {
  it('går fra dag til natt over de hundre nivåene, og nabonivåene er nesten like', () => {
    expect(noclipSky(1)).toEqual({ from: 'day', to: 'day', t: 0 });
    expect(nearestSky(noclipSky(100))).toBe('night');
    expect(ARC.map(([, id]) => id)).toEqual(['day', 'day', 'golden', 'dusk', 'night']);
    let last = null;
    for (let d = 1; d <= 100; d++) {
      const sky = skyOf({ skyBlend: noclipSky(d) });
      const dark = sky.power;
      if (last !== null) {
        expect(dark, `nivå ${d}`).toBeLessThanOrEqual(last + 1e-9); // aldri lysere enn nivået før
        expect(last - dark, `nivå ${d}`).toBeLessThan(0.06); // små steg
      }
      last = dark;
    }
  });

  it('blander fargene, lyset og sola jevnt, og sola blekner bort mot natta', () => {
    const half = blendSky('dusk', 'night', 0.5);
    const [a, b, m] = [hex(SKIES.dusk.sky[0]), hex(SKIES.night.sky[0]), hex(half.sky[0])];
    for (let k = 0; k < 3; k++) expect(Math.abs(m[k] - (a[k] + b[k]) / 2)).toBeLessThanOrEqual(1);
    expect(half.power).toBeCloseTo((SKIES.dusk.power + SKIES.night.power) / 2);
    expect(half.sun.strength).toBeCloseTo(SKIES.dusk.sun.strength / 2);
    expect(blendSky('dusk', 'night', 1).sun).toBe(null);
    expect(blendSky('day', 'golden', 0)).toBe(SKIES.day);
    expect(blendSky('day', 'golden', 0.3)).toBe(blendSky('day', 'golden', 0.3)); // samme objekt: ingen ny baking for ingenting
  });

  it('en ugyldig blanding (fra en fil) gir rommets vanlige himmel', () => {
    expect(skyOf({ sky: 'dusk', skyBlend: { from: 'nope', to: 'night', t: 0.5 } })).toBe(SKIES.dusk);
  });

  it('settes på nivået og etasjene, følger med kopien, og landskapet får en fast tid', () => {
    const level = createLevel({ theme: 'office', w: 10, h: 10 });
    level.storeys = [createLevel({ theme: 'hotel', w: 10, h: 10 })];
    applyNoclipSky(level, 70);
    expect(level.sky).toBe(nearestSky(noclipSky(70)));
    expect(level.storeys[0].skyBlend).toEqual(noclipSky(70));
    expect(cloneLevel(level).skyBlend).toEqual(noclipSky(70));
    const meadow = applyNoclipSky(createLevel({ theme: 'meadow', w: 10, h: 10 }), 82);
    expect(meadow.sky).toBe('dusk'); // aldri natt ute: feltet ble svart
    expect(meadow.skyBlend).toBeUndefined();
  });

  it('i Noclip: vanlige nivåer følger døgnet, de sjeldne har sin egen himmel', () => {
    const at = (d) => zoneLevel(d, mulberry32(levelSeed(d)));
    expect(at(51).skyBlend).toEqual(noclipSky(51)); // (50 er bokgangen, gen/book-stacks.js: ingen vinduer)
    expect(at(82)).toMatchObject({ theme: 'meadow', sky: 'dusk' });
    expect(at(90).skyBlend).toBeUndefined(); // dynene
  });
});
