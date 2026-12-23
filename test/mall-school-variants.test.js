// Variantene for kjøpesenteret og skolen (gen/variants.js): mer enn farger – stengte butikker (closed), neonstriper (neon), pultrader
// i gymsalen (exam), tiden på døgnet (overskyet: core/windows.js SKIES) – og i Noclip har hvert nivå sin egen.
import { describe, expect, it } from 'vitest';
import { generateLevel } from '../src/gen/index.js';
import { levelTraits, VARIANTS } from '../src/gen/variants.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { NEON } from '../src/gen/apply-traits.js';
import { SKIES } from '../src/core/windows.js';
import { levelToJSON, levelFromJSON } from '../src/core/serialize.js';
import { TILE } from '../src/core/level.js';
import { mulberry32 } from '../src/core/rng.js';

const make = (theme, variant, seed = 5, layout) => generateLevel({ theme, w: 66, h: 60, seed, layout, traits: levelTraits(theme, mulberry32(seed), variant) });
const doors = (l) => l.tiles.filter((t) => t === TILE.DOOR).length;

describe('kjøpesenteret og skolen: varianter', () => {
  it('etter stengetid er de fleste butikkene stengt (bare en dør), på åpningsdagen nesten ingen', () => {
    const [late, open] = ['afterhours', 'opening'].map((v) => make('mall', v, 5, 'promenade'));
    expect(doors(late)).toBeGreaterThan(doors(open) * 3);
    expect(late.objects.length).toBeLessThan(open.objects.length); // noen stengte butikker er tømt, resten står innredet bak glasset
    expect(late.sky).toBe('night');
    expect(open.bright).toBeGreaterThan(late.bright * 2);
  });

  it('neon: fargede lysstriper langs veggene, med tak på antallet', () => {
    const l = make('mall', 'neon', 5, 'foodcourt');
    const leds = l.leds.filter(Boolean).length;
    expect(leds).toBeGreaterThan(20);
    expect(leds).toBeLessThanOrEqual(NEON.MAX);
    for (let i = 0; i < l.leds.length; i++) if (l.leds[i]) expect(l.tiles[i]).toBe(TILE.WALL);
  });

  it('eksamensdagen fyller gymsalen med pultrader, og en grå dag er overskyet (også etter lagring)', () => {
    const exam = make('school', 'exam', 5, 'gym');
    expect(exam.objects.filter((o) => o.id === 'desk2').length).toBeGreaterThan(30);
    // Kurvene og tavla blir stående; pultene står rundt dem (gen/furnish-gym.js).
    expect(exam.objects.filter((o) => o.id === 'hoopstand' || o.id === 'hoop').length).toBe(2);
    expect(exam.objects.some((o) => o.id === 'scoreboard')).toBe(true);
    const grey = make('school', 'grey', 5);
    expect(SKIES.overcast.sun).toBeNull();
    expect(grey.sky).toBe('overcast');
    expect(levelFromJSON(levelToJSON(grey)).sky).toBe('overcast');
  });

  it('i Noclip har hvert kjøpesenter og hver skole sin variant, og alle variantene er med (utenom dem som er holdt ute: noclip: false)', () => {
    for (const theme of ['mall', 'school']) {
      const levels = NOCLIP_LEVELS.filter((l) => l.theme === theme);
      expect(levels.every((l) => l.variant), theme).toBe(true);
      expect(new Set(levels.map((l) => l.variant))).toEqual(new Set(VARIANTS[theme].filter((v) => v.noclip !== false).map((v) => v.id)));
      expect(levels.filter((l) => l.depth <= 10).every((l) => l.variant === 'classic'), `${theme}: rolig start`).toBe(true);
    }
  });
});
