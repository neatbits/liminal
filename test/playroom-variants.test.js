// Lekerommet har varianter som andre temaer (gen/variants.js): før var hvert lekerom likt, bare med et annet tapet. I Noclip har
// de seks lekeromsnivåene hver sin variant (gen/noclip-plan.js), med ulik takhøyde og ulikt lys.
import { describe, expect, it } from 'vitest';
import { VARIANTS, levelTraits } from '../src/gen/variants.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { LOOKS } from '../src/core/looks.js';
import { mulberry32 } from '../src/core/rng.js';
import { LOOK_PAINTERS } from '../src/textures/looks.js';
import { generateLevel } from '../src/gen/index.js';

describe('lekeromsvariantene', () => {
  it('finnes, med utseender lekerommet har', () => {
    const labels = LOOKS.playroom.map((l) => l.label);
    expect(VARIANTS.playroom.length).toBeGreaterThanOrEqual(5);
    for (const v of VARIANTS.playroom) for (const look of v.looks ?? []) expect(labels, `${v.id}: ${look}`).toContain(look);
  });

  it('har tolv varianter med hvert sitt navn, og utseendene har teksturer', () => {
    const list = VARIANTS.playroom;
    expect(list.length).toBeGreaterThanOrEqual(12);
    expect(new Set(list.map((v) => v.id)).size).toBe(list.length);
    const names = list.filter((v) => v.name).map((v) => v.name);
    expect(new Set(names).size).toBe(names.length);
    for (const id of ['candy', 'ocean', 'jungle', 'blank', 'party', 'pickup']) expect(list.some((v) => v.id === id), id).toBe(true);
    for (const look of LOOKS.playroom.slice(1)) for (const key of [look.wall, look.wall2, look.floor]) expect(LOOK_PAINTERS[key], key).toBeTypeOf('function');
  });

  it('de nye variantene gir nivåer man kan gå i, med variantens utseende', () => {
    for (const variant of ['candy', 'ocean', 'jungle', 'blank', 'party', 'pickup']) {
      const level = generateLevel({ theme: 'playroom', w: 40, h: 30, seed: 7, traits: levelTraits('playroom', mulberry32(7), variant) });
      const looks = VARIANTS.playroom.find((v) => v.id === variant).looks;
      expect(looks, variant).toContain(LOOKS.playroom[level.look ?? 0].label);
      expect(level.tiles.filter((t) => t !== 0).length, variant).toBeGreaterThan(150);
    }
  });

  it('i Noclip har hvert lekerom sin egen variant, og de skiller seg i takhøyde og lys', () => {
    const levels = NOCLIP_LEVELS.filter((l) => l.theme === 'playroom');
    expect(new Set(levels.map((l) => l.variant)).size).toBe(levels.length);
    const traits = levels.map((l) => levelTraits('playroom', mulberry32(l.depth), l.variant));
    const heights = traits.map((t) => t.height ?? 3);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(3);
    const bright = traits.map((t) => t.bright);
    expect(Math.max(...bright) / Math.min(...bright)).toBeGreaterThan(1.8);
  });
});
