// Labyrintene (maze: true i gen/layouts.js) er nesten borte: sjeldne i genererte nivåer, og ikke med i Noclip.
import { describe, it, expect } from 'vitest';
import { createLevel } from '../src/core/level.js';
import { LAYOUTS, buildLayout, isMaze } from '../src/gen/layouts.js';
import { NOCLIP_LEVELS, noclipLayouts } from '../src/gen/noclip-levels.js';
import { mulberry32 } from '../src/core/rng.js';

const mazy = (theme, layout) => (layout ?? '').split('+').some((id) => isMaze(theme, id));

describe('labyrintene', () => {
  it('er merket i katalogen: Level 0-labyrinten og kløftene, den myke labyrinten, kanalene og personalgangene', () => {
    const marked = Object.entries(LAYOUTS).flatMap(([theme, table]) => Object.keys(table).filter((id) => isMaze(theme, id)).map((id) => `${theme}.${id}`));
    expect(marked.sort()).toEqual(['backrooms.canyon', 'backrooms.maze', 'hotel.staff', 'playroom.softmaze', 'pool.canals']);
  });

  it('står ikke i Noclip: verken i rundgangen eller på noe nivå', () => {
    for (const theme of Object.keys(LAYOUTS)) expect(noclipLayouts(theme).filter((id) => isMaze(theme, id)), theme).toEqual([]);
    const left = NOCLIP_LEVELS.filter((l) => mazy(l.theme, l.layout)).map((l) => l.depth);
    expect(left).toEqual([]);
  });

  it('de andre nivåene i Noclip er som før; der det var en labyrint, er det noe annet', () => {
    const at = (d) => NOCLIP_LEVELS[d - 1].layout;
    // 26 og 63: scenen på 63 (gen/noclip-scenes.js) tok lagunen, som grotten på 26 fikk i stedet (FIXED_LAYOUTS).
    // 93 er biblioteket (magasinet) nå: gen/noclip-levels.js LIBRARY_LEVELS. 45 er hotellgangen med den høye (gen/scene-middle.js).
    // 6 og 26 er håndbygde steder nå (nedtellingen og badelandet, gen/scene-countdown.js og scene-waterpark.js).
    expect([15, 26, 33, 45, 55, 93].map(at)).toEqual(['blacklight', 'scene-waterpark', 'pillars', 'scene-tallhall', 'classic', 'closed']);
    expect([6, 13, 20, 27, 44, 57, 63, 81].map(at)).toEqual(['scene-countdown', 'halls', 'ballsea', 'tower', 'lowrooms', 'wing', 'scene-collage', 'scene-letters']);
  });

  it('trekkes sjelden i genererte nivåer, også side om side med noe annet', () => {
    for (const theme of ['backrooms', 'playroom', 'pool', 'hotel']) {
      let n = 0;
      const runs = 150;
      for (let seed = 1; seed <= runs; seed++) {
        const level = createLevel({ theme, w: 48, h: 34 });
        level.seed = seed * 7717;
        buildLayout(level, mulberry32(seed));
        if (mazy(theme, level.layout)) n++;
      }
      expect(n / runs, theme).toBeLessThan(0.1);
    }
  });
});
