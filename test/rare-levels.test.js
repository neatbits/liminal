import { describe, expect, it } from 'vitest';
import { TILE } from '../src/core/level.js';
import { mulberry32 } from '../src/core/rng.js';
import { THEME_IDS, ROAM_THEMES, getTheme } from '../src/core/themes.js';
import { doorInfo } from '../src/core/doors.js';
import { windows } from '../src/core/windows.js';
import { isOutdoor } from '../src/core/terrain.js';
import { pillarInfo } from '../src/core/pillars.js';
import { submergedPillar } from '../src/core/pillar-water.js';
import { walkLevels, storeyAt } from '../src/core/stairwells.js';
import { storeyCount } from '../src/core/storeys.js';
import { windowViewFor } from '../src/core/window-views.js';
import { nextLevel } from '../src/gen/endless.js';
import { RARE_LEVELS, RARE_THEMES_IDS, rareLevel } from '../src/gen/rare-levels.js';
import { dunesLevel } from '../src/gen/dunes.js';
import { cisternLevel, CISTERN_DEPTH } from '../src/gen/cistern.js';
import { skybridgeLevel } from '../src/gen/skybridge.js';
import { stairwellLevel, STAIRWELL_STOREYS } from '../src/gen/stairwell.js';
import { reachableCells } from '../src/gen/tapes.js';
import { makeZone } from '../src/gen/zones.js';
import { Loops, textureRepeats } from '../src/world/anomalies.js';
import { meadowCover } from '../src/world/meadow-cover.js';
import { STEP } from '../src/gen/terrain-shape.js';

/** Dørene til ingensteds: [[x, z]]. */
function exits(level) {
  const out = [];
  for (let z = 0; z < level.h; z++) for (let x = 0; x < level.w; x++) if (doorInfo(level, x, z)?.oneSided) out.push([x, z]);
  return out;
}

/** Kan man gå fra startpunktet til hver utgang (ruten innenfor døren)? */
function exitsReachable(level, spawn = level.spawn) {
  const reach = reachableCells(level, spawn.x, spawn.z);
  return exits(level).every(([x, z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => reach[(z + dz) * level.w + x + dx]));
}

describe('de sjeldne nivåene (gen/rare-levels.js)', () => {
  it('har skjulte temaer: ikke i temalisten eller blant de vanlige nivåene', () => {
    for (const theme of RARE_THEMES_IDS) {
      expect(THEME_IDS).not.toContain(theme);
      expect(ROAM_THEMES).not.toContain(theme);
      expect(getTheme(theme).id).toBe(theme);
    }
    expect(Object.keys(RARE_LEVELS)).toEqual(['dunes', 'cistern', 'stairwell', 'skybridge', 'lot', 'whiteout', 'atrium', 'bookstacks', 'conservatory', 'cinema']);
  });

  it('kommer sjelden, fra Level 2, aldri etter et sjeldent nivå, ikke uten avvik og ikke i Lights out', { timeout: 240000 }, () => { // ~2400 nivåer: tregt når alle testene går samtidig
    const seen = new Set();
    let rare = 0;
    const N = 400;
    for (let s = 1; s <= N; s++) {
      const next = nextLevel(4, 'office', mulberry32(s));
      if (next.kind !== 'rare') continue;
      rare++;
      seen.add(next.level.theme);
      expect(next.label).toBe(getTheme(next.level.theme).label);
      // Samme frø: der dette ga et sjeldent nivå, gir det det ikke på Level 1, etter et sjeldent nivå eller i Lights out.
      expect(nextLevel(1, 'office', mulberry32(s)).kind).not.toBe('rare');
      expect(nextLevel(4, 'cistern', mulberry32(s)).kind).not.toBe('rare');
      expect(nextLevel(4, 'concrete', mulberry32(s)).kind).not.toBe('rare');
      expect(nextLevel(4, 'office', mulberry32(s), { corridor: 0.2, rare: false }).kind).not.toBe('rare');
      expect(nextLevel(4, 'office', mulberry32(s), { corridor: 0, loops: 0 }).kind).not.toBe('rare'); // Normal
    }
    expect(rare / N).toBeGreaterThan(0.04);
    expect(rare / N).toBeLessThan(0.13);
    expect(seen.size).toBeGreaterThanOrEqual(5); // alle ti: rareLevel under
  });

  it('rareLevel trekker alle de ti, og aldri samme tema som forrige nivå', () => {
    const seen = new Set();
    for (let s = 1; s <= 40; s++) {
      const { level, theme } = rareLevel(mulberry32(s), 'Level 3', 0.6, 'dunes');
      expect(theme).not.toBe('dunes');
      expect(level.theme).toBe(theme);
      seen.add(theme);
    }
    expect(seen.size).toBe(Object.keys(RARE_LEVELS).length - 1); // alle unntatt forrige
  });

  it('dynene: under åpen himmel, slake nok til å gå i, utganger i kanten man når, og ikke noe gress', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const l = dunesLevel(mulberry32(seed), 'Level 3');
      expect(isOutdoor(l)).toBe(true);
      const out = exits(l);
      expect(out.length).toBeGreaterThanOrEqual(2);
      for (const [x, z] of out) expect(x === 0 || z === 0 || x === l.w - 1 || z === l.h - 1).toBe(true);
      expect(exitsReachable(l)).toBe(true);
      let top = 0;
      for (let z = 1; z < l.h - 1; z++) {
        for (let x = 1; x < l.w - 1; x++) {
          const i = z * l.w + x;
          if (l.tiles[i] !== TILE.FLOOR) continue;
          top = Math.max(top, l.floors[i] / 10);
          for (const j of [i + 1, i + l.w]) if (l.tiles[j] === TILE.FLOOR) expect(Math.abs(l.floors[i] - l.floors[j]) / 10).toBeLessThanOrEqual(STEP + 0.051);
        }
      }
      expect(top).toBeGreaterThan(1); // det er dyner
      expect(meadowCover(l, null)).toBe(null);
    }
  });

  it('cisternen: ankeldypt vann, runde søyler som står i det, og dører man når gjennom vannet', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const l = cisternLevel(mulberry32(seed), 'Level 3');
      let water = 0;
      let pillars = 0;
      for (let z = 0; z < l.h; z++) {
        for (let x = 0; x < l.w; x++) {
          const i = z * l.w + x;
          if (l.tiles[i] === TILE.WATER) {
            water++;
            expect(l.depths[i]).toBe(CISTERN_DEPTH);
          }
          if (l.tiles[i] !== TILE.PILLAR) continue;
          pillars++;
          expect(pillarInfo(l, x, z).round).toBe(true);
          expect(submergedPillar(l, x, z)).toBe(true);
        }
      }
      expect(water).toBeGreaterThan(l.w * l.h * 0.6);
      expect(pillars).toBeGreaterThan(40);
      expect(exits(l).length).toBeGreaterThanOrEqual(2);
      expect(exitsReachable(l)).toBe(true);
    }
  });

  it('glassbroen: en gang som er uendelig et par runder, og utsikten gjentar seg like langt som man flyttes', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const l = skybridgeLevel(mulberry32(seed), 'Level 3');
      const theme = getTheme(l.theme);
      const loops = new Loops(l, mulberry32(seed), l.endless, textureRepeats(theme)).loops;
      expect(loops).toHaveLength(1);
      expect(loops[0].shift).toBe(48);
      const view = windowViewFor(theme);
      expect(view.period * view.spacing).toBe(48); // byen utenfor er lik etter flyttingen
      expect(windows(l).filter((w) => w.z < l.h / 2).length).toBeGreaterThan(20);
      expect(exits(l).length).toBeGreaterThanOrEqual(1);
      expect(exitsReachable(l)).toBe(true);
    }
    // I Noclip (nivå 71, gen/zone-own.js): også uendelig, med gangene inn og ut i lobbyene.
    const { level } = makeZone({ index: 70, letter: 70 });
    expect(level.theme).toBe('skybridge');
    expect(new Loops(level, mulberry32(1), level.endless, textureRepeats(getTheme(level.theme))).loops.map((l) => l.shift)).toEqual([48]);
  });

  it('trapperommet: sikksakk opp gjennom etasjene, låst over bakken, og like etasjer der man går rundt', () => {
    const room = stairwellLevel(mulberry32(5), 'Level 3');
    expect(storeyCount(room)).toBe(STAIRWELL_STOREYS);
    const { levels, wells } = walkLevels(room);
    // Ett løp (to baner) opp fra hver etasje unntatt den øverste, annenhver vei.
    expect(wells.map((w) => w.k)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect(wells[0].dir[0]).toBe(-wells[2].dir[0]);
    // Opp fra etasje 2 er man i etasje 3 – som ser ut som etasje 1 (der view3d/storeys.js sender en).
    const { top, to } = room.wrap;
    expect([top, to]).toEqual([3, 1]);
    for (const key of ['tiles', 'floors', 'ceilings', 'meta', 'lights']) expect(Array.from(levels[top][key])).toEqual(Array.from(levels[to][key]));
    const up = wells.find((w) => w.k === top - 1);
    const [lx, lz] = [(up.landing % room.w) + 0.5 + up.dir[0] * 0.3, Math.floor(up.landing / room.w) + 0.5];
    expect(storeyAt(wells, top - 1, lx, lz, room.w)).toBe(top);
    // Dørene: ut nederst, låst over.
    expect(exits(levels[0]).length).toBe(2);
    expect(levels[0].sealed).toBeFalsy();
    for (let k = 1; k < levels.length; k++) {
      expect(levels[k].sealed).toBe(true);
      expect(exits(levels[k]).length).toBe(2);
    }
    // Fra startpunktet når man foten av trappen og dørene.
    const reach = reachableCells(levels[0], room.spawn.x, room.spawn.z);
    const foot = wells[0].run[0] - wells[0].dir[0];
    expect(reach[foot]).toBe(1);
    expect(exitsReachable(levels[0], room.spawn)).toBe(true);
  });
});
