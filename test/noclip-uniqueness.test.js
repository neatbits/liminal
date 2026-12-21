// Tester de utvidede unikhetsgrepene i Noclip: nye temavarianter, nivåsignaturer, nye hendelser, nye spesialrom og håndbygde scener.
import { describe, expect, it } from 'vitest';
import { VARIANTS, levelTraits, levelName } from '../src/gen/variants.js';
import { MORE_VARIANTS } from '../src/gen/variants-more.js';
import { LOOKS } from '../src/core/looks.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { AMBIENCE, noclipAmbience } from '../src/gen/noclip-ambience.js';
import { EVENTS, EVENT_PLAN } from '../src/gen/noclip-events.js';
import { VIGNETTE_PLAN } from '../src/gen/noclip-vignettes.js';
import { noclipHeading } from '../src/gen/noclip-names.js';
import { SCENE_LAYOUTS } from '../src/gen/noclip-scenes.js';
import { SPECIALS } from '../src/gen/special-rooms.js';
import { MORE_SPECIALS } from '../src/gen/special-rooms-more.js';
import { SEAM_KINDS } from '../src/gen/seam-kinds.js';
import { STORY, CHALK } from '../src/gen/story.js';
import { createLevel } from '../src/core/level.js';
import { mulberry32 } from '../src/core/rng.js';

describe('unikhetsoppgradering i Noclip', () => {
  it('alle de fem nye varianttemaene bruker gyldige looks, unike navn og brukes i Noclip', () => {
    for (const [theme, list] of Object.entries(MORE_VARIANTS)) {
      const lookNames = new Set((LOOKS[theme] ?? []).map((l) => l.label));
      for (const v of list) {
        for (const look of v.looks ?? []) expect(lookNames, `${theme}:${v.id}`).toContain(look);
        const traits = levelTraits(theme, mulberry32(4), v.id);
        expect(traits.variant).toBe(v.id);
        const lvl = createLevel({ theme, w: 12, h: 12 });
        lvl.variant = v.id;
        expect(levelName(lvl)).toBeTruthy();
      }
      const used = new Set(NOCLIP_LEVELS.filter((l) => l.theme === theme).map((l) => l.variant));
      for (const v of VARIANTS[theme].filter((x) => x.noclip !== false)) expect(used, `${theme}:${v.id}`).toContain(v.id);
    }
  });

  it('noclipAmbience gir undervannslys, fjellutsikt og nivåsignaturer innenfor trygge grenser', () => {
    for (const [depth, color] of Object.entries(AMBIENCE.POOL_GLOWS)) {
      const lvl = noclipAmbience(createLevel({ theme: 'pool', w: 12, h: 12 }), Number(depth));
      expect(lvl.poolGlow).toBe(color);
    }
    for (const depth of AMBIENCE.MOUNTAIN_VIEWS) {
      const lvl = noclipAmbience(createLevel({ theme: 'hotel', w: 12, h: 12 }), depth);
      expect(lvl.view).toBe('alpine');
    }
    for (const [depth, sig] of Object.entries(AMBIENCE.SIGNATURES)) {
      const lvl = noclipAmbience(createLevel({ theme: 'backrooms', w: 12, h: 12 }), Number(depth));
      if (sig.tint) expect(lvl.tint).toBe(sig.tint);
      if (sig.sky) expect(lvl.sky).toBe(sig.sky);
      expect(lvl.fog).toBeGreaterThanOrEqual(0.2);
      expect(lvl.fog).toBeLessThanOrEqual(3);
    }
  });

  it('elleve hendelsestyper, 15 miniscener, seks nye spesialrom og åtte håndbygde brev-scener er registrert', () => {
    expect(Object.keys(EVENTS).length).toBeGreaterThanOrEqual(11);
    expect(Object.keys(EVENT_PLAN).length).toBeGreaterThanOrEqual(75);
    expect(Object.keys(VIGNETTE_PLAN).length).toBeGreaterThanOrEqual(15);
    expect(noclipHeading(28, 'The Cinema')).toBe('LEVEL 28 · THE CINEMA');
    expect(noclipHeading(1, 'Level 0')).toBe('LEVEL 1 · LEVEL 0');
    const specialIds = new Set(SPECIALS.map((s) => s.id));
    for (const s of MORE_SPECIALS) expect(specialIds.has(s.id), s.id).toBe(true);
    expect(Object.keys(SCENE_LAYOUTS).map(Number)).toEqual([2, 4, 5, 6, 7, 8, 9, 14, 19, 26, 29, 30, 45, 48, 54, 58, 59, 62, 63, 64, 72, 74, 76, 81, 89, 99]);
    expect(SEAM_KINDS).toHaveProperty('emergency');
    expect(SEAM_KINDS).toHaveProperty('shaft');
    for (const idx of [90, 91, 92, 94, 97, 98]) {
      expect(STORY[idx]?.[0]?.v, `nivå ${idx + 1}`).toBeGreaterThanOrEqual(18);
      expect(CHALK[STORY[idx][0].v].pen).toBe(true);
    }
  });
});
