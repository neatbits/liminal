import { describe, expect, it } from 'vitest';
import { VARIANTS, OPENNESS, pickVariant, personality, levelTraits, layoutPreference } from '../src/gen/variants.js';
import { applyLights, applyAtmosphere } from '../src/gen/apply-traits.js';
import { LAYOUTS } from '../src/gen/layouts.js';
import { LOOKS, surfacesOf } from '../src/core/looks.js';
import { TINTS } from '../src/core/tints.js';
import { SKIES } from '../src/core/windows.js';
import { LIGHT, HEIGHT_MAX, createLevel } from '../src/core/level.js';
import { HEADROOM } from '../src/core/heights.js';
import { mulberry32 } from '../src/core/rng.js';
import { generateLevel } from '../src/gen/index.js';
import { furnish } from '../src/gen/furnish.js';
import { nextLevel } from '../src/gen/endless.js';

const seeds = (n) => Array.from({ length: n }, (_, k) => k + 1);

describe('variantene i katalogen (gen/variants.js)', () => {
  it('peker bare på utseender, planløsninger, lysfarger og himler som finnes', () => {
    for (const [theme, list] of Object.entries(VARIANTS)) {
      const labels = (LOOKS[theme] ?? []).map((l) => l.label); // kjøpesenteret har ingen egne utseender
      for (const v of list) {
        for (const look of v.looks ?? []) expect(labels, `${theme}/${v.id}`).toContain(look);
        for (const id of Object.keys(v.layouts ?? {})) expect(LAYOUTS[theme], `${theme}/${v.id}`).toHaveProperty(id);
        for (const tint of v.tint ?? []) if (tint) expect(TINTS).toHaveProperty(tint);
        if (v.sky) expect(SKIES).toHaveProperty(v.sky);
        if (v.height) expect(v.height[0]).toBeGreaterThanOrEqual(HEADROOM + 0.1);
        if (v.height) expect(v.height[1]).toBeLessThanOrEqual(HEIGHT_MAX);
      }
      expect(new Set(list.map((v) => v.id)).size).toBe(list.length);
    }
    for (const [theme, table] of Object.entries(OPENNESS)) for (const id of Object.keys(table)) expect(LAYOUTS[theme], theme).toHaveProperty(id);
  });

  it('Level 0 er alltid gul: alle utseendene variantene kan gi, er gule tapeter', () => {
    for (const v of VARIANTS.backrooms) {
      for (const label of v.looks) {
        const look = LOOKS.backrooms.findIndex((l) => l.label === label);
        expect(surfacesOf({ theme: 'backrooms', look }).wall.tex, `${v.id}: ${label}`).toMatch(/^wallpaperYellow/);
      }
    }
    for (const seed of seeds(30)) {
      const level = generateLevel({ theme: 'backrooms', w: 30, h: 24, seed });
      expect(surfacesOf(level).wall.tex, `frø ${seed}`).toMatch(/^wallpaperYellow/);
    }
  });

  it('trekkes etter vekten, og temaer uten varianter får sitt vanlige', () => {
    const rand = mulberry32(3);
    const counts = {};
    for (let k = 0; k < 4000; k++) {
      const { id } = pickVariant('backrooms', rand);
      counts[id] = (counts[id] ?? 0) + 1;
    }
    expect(counts.classic).toBeGreaterThan(counts.harsh * 2.5); // vekt 4 mot 1
    expect(Object.keys(counts)).toHaveLength(VARIANTS.backrooms.length);
    expect(pickVariant('meadow', rand).id).toBe('classic'); // engen har ingen varianter (flyplassen har fått dem)
  });
});

describe('personligheten og egenskapene', () => {
  it('samme frø gir de samme egenskapene, innenfor fornuftige grenser', () => {
    expect(levelTraits('pool', mulberry32(9))).toEqual(levelTraits('pool', mulberry32(9)));
    for (const seed of seeds(200)) {
      const p = personality(mulberry32(seed));
      expect(p.scale).toBeGreaterThanOrEqual(0.7);
      expect(p.scale).toBeLessThanOrEqual(1.5);
      expect(Math.abs(p.open)).toBeLessThanOrEqual(1);
      const t = levelTraits('office', mulberry32(seed));
      expect(t.density).toBeGreaterThan(0);
      expect(t.lights.thin).toBeLessThanOrEqual(0.6);
      expect(Math.abs(t.open)).toBeLessThanOrEqual(1);
    }
  });

  it('åpne planløsninger foretrekkes når nivået er åpent, trange når det er trangt', () => {
    const open = { layouts: {}, open: 1 };
    const tight = { layouts: {}, open: -1 };
    expect(layoutPreference(open, 'backrooms', 'pillars')).toBeGreaterThan(layoutPreference(open, 'backrooms', 'maze'));
    expect(layoutPreference(tight, 'backrooms', 'maze')).toBeGreaterThan(layoutPreference(tight, 'backrooms', 'pillars'));
    expect(layoutPreference({ layouts: { abyss: 3 }, open: 0 }, 'pool', 'abyss')).toBe(3);
    expect(layoutPreference(null, 'pool', 'abyss')).toBe(1);
  });

  it('de døende lysene får aldri kløftene: de svake lampene langt oppe nådde ikke gulvet', () => {
    const traits = levelTraits('backrooms', mulberry32(1), 'dim');
    expect(layoutPreference(traits, 'backrooms', 'canyon')).toBe(0);
    expect(traits.motifs.tallZone).toBe(0);
  });
});

describe('lagt inn i rommet (gen/apply-traits.js)', () => {
  function lit() {
    const level = createLevel({ theme: 'office', w: 20, h: 20 });
    for (let i = 0; i < level.lights.length; i += 3) level.lights[i] = LIGHT.ON;
    return level;
  }

  it('lysene tynnes ut, slukkes og blinker i omtrent de andelene som er valgt', () => {
    const level = lit();
    const before = level.lights.filter((l) => l === LIGHT.ON).length;
    applyLights(level, { thin: 0.3, broken: 0.2, flicker: 0.1 }, mulberry32(1));
    const share = (s) => level.lights.filter((l) => l === s).length / before;
    expect(share(LIGHT.ON)).toBeCloseTo(0.4, 1);
    expect(share(LIGHT.BROKEN)).toBeCloseTo(0.2, 1);
    expect(share(LIGHT.FLICKER)).toBeCloseTo(0.1, 1);
    expect(applyLights(lit(), {}, mulberry32(1))).toBe(0);
  });

  it('utseende, lys og tåke fra varianten; en lysfarge som allerede er valgt, står', () => {
    const level = createLevel({ theme: 'pool', w: 20, h: 20 });
    Object.assign(level, { bright: 0.8, fog: 1, tint: 'pink' });
    applyAtmosphere(level, { looks: ['Navy'], bright: 1.5, fog: 0.5, tint: 'cold', sky: 'night' }, mulberry32(1));
    expect(LOOKS.pool[level.look].label).toBe('Navy');
    expect(level.bright).toBeCloseTo(1.2);
    expect(level.fog).toBeCloseTo(0.5);
    expect([level.tint, level.sky]).toEqual(['pink', 'night']);
    // Avgrunnen bestemmer selv: alltid svarte fliser.
    const abyss = Object.assign(createLevel({ theme: 'pool', w: 20, h: 20 }), { layout: 'abyss', look: 4 });
    applyAtmosphere(abyss, { looks: ['Mint'], bright: 1, fog: 1 }, mulberry32(1));
    expect(abyss.look).toBe(4);
  });
});

describe('genererte nivåer', () => {
  it('Poolrooms blir svært ulike fra frø til frø: mange utseender, lave og skyhøye tak, dag og natt', () => {
    const levels = seeds(40).map((seed) => generateLevel({ theme: 'pool', w: 30, h: 26, seed }));
    expect(new Set(levels.map((l) => l.look)).size).toBeGreaterThanOrEqual(6);
    const heights = levels.map((l) => l.height);
    expect(Math.min(...heights)).toBeLessThan(3);
    expect(Math.max(...heights)).toBeGreaterThan(6);
    expect(levels.some((l) => l.sky === 'night')).toBe(true);
    expect(levels.every((l) => l.traits === undefined)).toBe(true); // bare under genereringen
  });

  it('eksemplene (uten variasjon) er som før: ingen variant, samme rom hver gang', () => {
    const a = generateLevel({ theme: 'office', w: 40, h: 32, seed: 5, vary: false });
    const b = generateLevel({ theme: 'office', w: 40, h: 32, seed: 5, vary: false });
    expect([a.bright, a.fog, a.tint]).toEqual([1, 1, null]);
    expect(a.objects).toEqual(b.objects);
  });

  it('møbleringen følger tettheten', () => {
    const make = () => generateLevel({ theme: 'backrooms', w: 40, h: 32, seed: 2, vary: false });
    const sparse = make();
    const dense = make();
    sparse.objects = [];
    dense.objects = [];
    const n = (level, density) => furnish(level, mulberry32(4), level.spawn, { density });
    expect(n(dense, 2)).toBeGreaterThan(n(sparse, 0.3) * 2);
  });

  it('de uendelige nivåene varierer mye i størrelse', { timeout: 30000 }, () => {
    const areas = seeds(30).map((seed) => {
      const { level } = nextLevel(3, 'garage', mulberry32(seed), { corridor: 0 }, 1, 'backrooms');
      return level.w * level.h;
    });
    expect(Math.max(...areas) / Math.min(...areas)).toBeGreaterThan(2.5);
  });
});
