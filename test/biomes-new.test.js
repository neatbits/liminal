// Tester for de fem nye biomene: T-banestasjonen (subway), arkadehallen (arcade), supermarkedet (supermarket),
// vinterhagen (conservatory) og kinosalen (cinema) – temaer, planløsninger, møblering, gangbarhet og plass i Noclip.
import { describe, expect, it } from 'vitest';
import { TILE } from '../src/core/level.js';
import { THEME_IDS, ROAM_THEMES, getTheme } from '../src/core/themes.js';
import { objectFits } from '../src/core/objects.js';
import { mulberry32 } from '../src/core/rng.js';
import { generateLevel } from '../src/gen/index.js';
import { LAYOUTS } from '../src/gen/layouts.js';
import { RARE_LEVELS } from '../src/gen/rare-levels.js';
import { conservatoryLevel, CONSERVATORY_THEME } from '../src/gen/conservatory.js';
import { cinemaLevel, CINEMA_THEME } from '../src/gen/cinema.js';
import { walkReach, blocked } from '../src/gen/zone-paths.js';
import { NOCLIP_LEVELS, noclipLevel } from '../src/gen/noclip-levels.js';
import { makeZone } from '../src/gen/zones.js';

function reachShare(level) {
  const stop = blocked(level);
  const reach = walkReach(level, level.spawn.x, level.spawn.z, stop);
  let open = 0;
  let got = 0;
  level.tiles.forEach((t, i) => {
    if (t === TILE.FLOOR && !stop.has(i)) {
      open++;
      if (reach[i]) got++;
    }
  });
  return got / Math.max(1, open);
}

describe('tre nye hovedtemaer: subway, arcade og supermarket', () => {
  it('er vanlige temaer i editoren og utforskingen, med tre planløsninger hver', () => {
    for (const id of ['subway', 'arcade', 'supermarket']) {
      expect(THEME_IDS, id).toContain(id);
      expect(ROAM_THEMES, id).toContain(id);
      expect(Object.keys(LAYOUTS[id]), id).toHaveLength(3);
    }
  });

  it('alle ni planløsninger genererer rent, møbleres med gjenstander som passer, og er gangbare', () => {
    const cases = [
      ['subway', 'platforms'], ['subway', 'ticketHall'], ['subway', 'underpass'],
      ['arcade', 'arcadeFloor'], ['arcade', 'lanes'], ['arcade', 'backroom'],
      ['supermarket', 'aisles'], ['supermarket', 'warehouse'], ['supermarket', 'backofhouse'],
    ];
    for (const [theme, layout] of cases) {
      const level = generateLevel({ theme, w: 50, h: 36, seed: 3, layout });
      expect(level.layout, `${theme}:${layout}`).toContain(layout);
      expect(level.objects.length, `${theme}:${layout}`).toBeGreaterThan(5);
      for (const o of level.objects) expect(objectFits(level, o), `${theme}:${layout} ${o.id} ${o.x},${o.z}`).toBe(true);
      expect(reachShare(level), `${theme}:${layout}`).toBeGreaterThan(0.85);
    }
  }, 60000);
});

describe('to nye sjeldne biomer: conservatory og cinema', () => {
  it('vinterhagen har glasskuppel, smijernsbuer, paviljong, dammer, lykter, tett med planter og er gangbar', () => {
    expect(THEME_IDS).not.toContain(CONSERVATORY_THEME);
    expect(getTheme(CONSERVATORY_THEME)).toMatchObject({ hidden: true, atrium: true });
    expect(RARE_LEVELS.conservatory.theme).toBe(CONSERVATORY_THEME);
    const level = conservatoryLevel(mulberry32(7), 'The Conservatory');
    expect(level.tiles.some((t) => t === TILE.WATER)).toBe(true);
    expect(level.objects.some((o) => o.id === 'gazebo')).toBe(true);
    expect(level.objects.some((o) => o.id === 'fountain')).toBe(true);
    expect(level.objects.some((o) => o.id === 'gardenbench')).toBe(true);
    expect(level.objects.some((o) => o.id === 'gardenlamp')).toBe(true);
    expect(level.objects.length).toBeGreaterThan(30);
    for (const o of level.objects) expect(objectFits(level, o), `conservatory ${o.id}`).toBe(true);
    expect(reachShare(level)).toBeGreaterThan(0.9);
  });

  it('kinosalen har trappeformet sal, røde kinostoler, kinolerret, maskinrom, filmplakater og røde LED-striper', () => {
    expect(THEME_IDS).not.toContain(CINEMA_THEME);
    expect(getTheme(CINEMA_THEME)).toMatchObject({ hidden: true });
    expect(RARE_LEVELS.cinema.theme).toBe(CINEMA_THEME);
    const level = cinemaLevel(mulberry32(7), 'The Cinema');
    expect(Math.max(...level.floors)).toBeGreaterThanOrEqual(12);
    expect(level.leds.some((l) => l === 8)).toBe(true);
    expect(level.objects.filter((o) => o.id === 'cinemaseat').length).toBeGreaterThan(30);
    expect(level.objects.some((o) => o.id === 'popcorn')).toBe(true);
    expect(level.objects.some((o) => o.id === 'cinemascreen')).toBe(true);
    expect(level.objects.some((o) => o.id === 'projectorbooth')).toBe(true);
    expect(level.objects.some((o) => o.id === 'movieposter')).toBe(true);
    for (const o of level.objects) expect(objectFits(level, o), `cinema ${o.id}`).toBe(true);
    expect(reachShare(level)).toBeGreaterThan(0.9);
  });
});

describe('de fem nye biomene i Noclip', () => {
  it('ligger på sine faste nivåer med alle varianter og planløsninger, og fungerer i makeZone', () => {
    expect(NOCLIP_LEVELS.filter((l) => l.theme === 'subway').map((l) => [l.depth, l.variant, l.layout]))
      .toEqual([[3, 'classic', null], [10, 'classic', 'platforms'], [34, 'transfer', 'ticketHall'], [76, 'lasttrain', 'scene-bell']]); // scenene fra brevene (gen/noclip-scenes.js) på 9, 76 og 99; 3: T-banen inn til byen (gen/city-metro.js)
    expect(NOCLIP_LEVELS.filter((l) => l.theme === 'arcade').map((l) => [l.depth, l.variant, l.layout]))
      .toEqual([[9, 'classic', 'scene-song'], [60, 'retro', 'lanes'], [73, 'afterhours', 'backroom']]);
    expect(NOCLIP_LEVELS.filter((l) => l.theme === 'supermarket').map((l) => [l.depth, l.variant, l.layout]))
      .toEqual([[51, 'wholesale', 'warehouse'], [66, 'wholesale', 'surgery'], [99, 'nightstock', 'scene-lamps']]); // 3 ble T-banen inn til byen; 66: pakkehallen (gen/overlook-scenes-b.js), håndbygd
    expect(noclipLevel(28)).toMatchObject({ theme: 'cinema', layout: null });
    expect(noclipLevel(61)).toMatchObject({ theme: 'conservatory', layout: null });
    for (const d of [3, 9, 10, 28, 61]) {
      const { level } = makeZone({ index: d - 1, letter: d - 1 });
      expect(level.theme).toBe(noclipLevel(d).theme);
      for (const o of level.objects) expect(objectFits(level, o), `L${d} ${o.id}`).toBe(true);
    }
  }, 60000);
});
