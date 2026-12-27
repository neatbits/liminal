import { FLIGHT } from '../src/gen/flight.js';
import { isCityLevel } from '../src/gen/city-levels.js';
import { isOverlook } from '../src/gen/noclip-overlooks.js';
import { isCraftLevel } from '../src/gen/noclip-craft.js';
import { describe, expect, it } from 'vitest';
import { NOCLIP_LEVELS, CALM, levelSeed, noclipLayouts } from '../src/gen/noclip-levels.js';
import { SPECIAL_PLAN } from '../src/gen/noclip-specials.js';
import { SCENE_LAYOUTS } from '../src/gen/noclip-scenes.js';
import { LANDMARK_LEVELS } from '../src/gen/noclip-landmarks.js';
import { SPECIALS } from '../src/gen/special-rooms.js';
import { LAYOUTS } from '../src/gen/layouts.js';
import { zoneLevel } from '../src/gen/zones.js';
import { noclipMood, NOCLIP_MOOD_CHOICES } from '../src/gen/noclip.js';
import { mulberry32 } from '../src/core/rng.js';
import { VARIANTS } from '../src/gen/variants.js';
import { THEME_IDS } from '../src/core/themes.js';

const byTheme = (theme) => NOCLIP_LEVELS.filter((l) => l.theme === theme);

describe('variasjonen i de hundre nivåene (gen/noclip-levels.js)', () => {
  it('begynner rolig: vanlig stemning, ingen spesialrom og få motiver de første nivåene, så blir det gradvis rarere', () => {
    expect([1, 5, 6, 12, 13, 20, 21, 100].map((d) => noclipMood(d))).toEqual(['normal', 'normal', 'liminal', 'liminal', 'abandoned', 'abandoned', 'uncanny', 'uncanny']);
    // Stemningen man valgte før turen, er taket: aldri verre enn den, og like rolig ved butikken.
    expect([1, 6, 13, 21, 100].map((d) => noclipMood(d, 'liminal'))).toEqual(['normal', 'liminal', 'liminal', 'liminal', 'liminal']);
    expect([1, 50, 100].map((d) => noclipMood(d, 'normal'))).toEqual(['normal', 'normal', 'normal']);
    expect(noclipMood(30, 'nightmare')).toBe('uncanny'); // bygges som Uncanny (gen/noclip.js noclipLook: jakten)
    expect(NOCLIP_MOOD_CHOICES).toEqual(['normal', 'liminal', 'abandoned', 'uncanny', 'nightmare']);
    for (const l of NOCLIP_LEVELS.slice(0, CALM.SPECIALS - 1)) {
      expect(l.special, `nivå ${l.depth}`).toBeNull();
      expect(l.maxMotifs, `nivå ${l.depth}`).toBe(l.depth <= CALM.NONE ? 0 : 1);
    }
    expect(NOCLIP_LEVELS[0]).toMatchObject({ theme: 'backrooms', variant: 'classic', layout: 'slope' }); // gult, med bakken ned i salen, først
    for (let depth = 1; depth <= CALM.ONE; depth++) {
      const level = zoneLevel(depth, mulberry32(levelSeed(depth)));
      expect(level.specials, `nivå ${depth}`).toBeUndefined();
      expect((level.motifs ?? []).length, `nivå ${depth}`).toBeLessThanOrEqual(depth <= CALM.NONE ? 0 : 1);
    }
  }, 60000);

  it('mest mulig variasjon (gen/noclip-plan.js): alle temaene og alle variantene, og samme tema aldri tett på seg selv', () => {
    const themes = new Set(NOCLIP_LEVELS.map((l) => l.theme));
    for (const id of THEME_IDS) expect(themes, id).toContain(id);
    for (const [theme, list] of Object.entries(VARIANTS)) {
      const used = new Set(NOCLIP_LEVELS.filter((l) => l.theme === theme).map((l) => l.variant));
      for (const v of list.filter((x) => x.noclip !== false)) expect(used, `${theme}:${v.id}`).toContain(v.id);
      for (const v of list.filter((x) => x.noclip === false)) expect(used, `${theme}:${v.id} (ikke i Noclip)`).not.toContain(v.id);
    }
    // Minst fem nivåer mellom to av samme tema (tre for Level 0, som det er mest av).
    const last = {};
    for (const { depth, theme } of NOCLIP_LEVELS) {
      if (depth === FLIGHT.DEPTH) continue; // flyturen (gen/flight.js): betongbyen utenfra, ikke en betongsal
      if (depth === 65) continue; // gymsalen (gen/overlook-scenes-b.js): en håndbygd sal, ulik aulaen på 69
      if (last[theme]) expect(depth - last[theme], `${theme} på ${last[theme]} og ${depth}`).toBeGreaterThanOrEqual(theme === 'backrooms' ? 3 : 5);
      last[theme] = depth;
    }
  });

  it('planløsningene går på rundgang: alle i hvert tema brukes, og samme tema får aldri samme planløsning to ganger på rad', () => {
    for (const theme of new Set(NOCLIP_LEVELS.map((l) => l.theme))) {
      if (!LAYOUTS[theme]) continue; // betongsalene har ingen planløsninger
      // Faste nivåer (bakken, mezzaninen, scenene fra brevene), utenom rundgangen – men de står mellom de andre.
      const fixed = ['slope', 'mezzanine', ...Object.values(SCENE_LAYOUTS)];
      // Landemerkene (gen/noclip-landmarks.js) bygges for hånd: planløsningen de fikk i rundgangen, brukes ikke.
      const list = byTheme(theme).filter((l) => !LANDMARK_LEVELS[l.depth] && !isCityLevel(l.depth)).map((l) => l.layout); // bynivåene også (gen/city-levels.js)
      const all = [...new Set(noclipLayouts(theme))]; // alle i temaet (Level 0: ikke salen med bakke ned)
      if (all.length > 2) for (let k = 1; k < list.length; k++) if (!fixed.includes(list[k])) expect(list[k], `${theme} nr. ${k + 1}`).not.toBe(list[k - 1]);
      const used = new Set(list.filter((id) => !fixed.includes(id)));
      // Alle, når temaet har nivåer nok utenom de faste (scenene på 9 og 99 tok supermarkedets og spillehallens).
      expect(used.size, theme).toBe(Math.min(all.length, list.filter((id) => !fixed.includes(id)).length));
    }
  });

  it('spesialrommene er spredt: alle typene brukes, ingen mer enn fire ganger, og samme type aldri tett på hverandre', () => {
    const plan = Object.entries(SPECIAL_PLAN).map(([depth, id]) => [Number(depth), id]);
    const count = {};
    const lastAt = {};
    for (const [depth, id] of plan) {
      expect(depth, id).toBeGreaterThanOrEqual(CALM.SPECIALS);
      expect(SPECIALS.some((s) => s.id === id), id).toBe(true);
      expect(depth - (lastAt[id] ?? -99), `${id} på nivå ${depth}`).toBeGreaterThanOrEqual(8);
      lastAt[id] = depth;
      count[id] = (count[id] ?? 0) + 1;
    }
    expect(Object.keys(count).length).toBe(SPECIALS.length);
    for (const [id, n] of Object.entries(count)) expect(n, id).toBeLessThanOrEqual(4);
    expect(plan.length).toBeGreaterThanOrEqual(35);
  });

  it('det planlagte spesialrommet får plass på nivået (ellers: kjør scripts/plan-noclip-specials.mjs på nytt)', () => {
    for (const [depth, id] of Object.entries(SPECIAL_PLAN)) {
      const d = Number(depth);
      if (isCityLevel(d) || isOverlook(d) || isCraftLevel(d)) continue; // håndbygde nivåer bruker ikke prosedyregenererte spesialrom
      const level = zoneLevel(d, mulberry32(levelSeed(d)));
      if (level.flight || level.scene) continue; // flyturen (39) og håndbygde scener bruker ikke prosedyregenererte spesialrom
      expect(level.specials, `nivå ${depth}`).toEqual([id]);
    }
  }, 120000);
});
