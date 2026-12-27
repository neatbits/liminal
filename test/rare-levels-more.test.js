// De nyere sjeldne nivåene (gen/rare-levels.js): parkeringsplassen, snøfeltet og glassgården – i utforskingen og på faste plasser i Noclip.
import { describe, expect, it } from 'vitest';
import { TILE } from '../src/core/level.js';
import { mulberry32 } from '../src/core/rng.js';
import { getTheme, hasAtrium } from '../src/core/themes.js';
import { doorInfo } from '../src/core/doors.js';
import { isOutdoor } from '../src/core/terrain.js';
import { houses } from '../src/core/houses.js';
import { objectFits, glowSources, OBJECTS } from '../src/core/objects.js';
import { mallRoof } from '../src/core/mall-roof.js';
import { fountainJets } from '../src/core/fountain-jets.js';
import { isEscalator } from '../src/core/escalators.js';
import { windows } from '../src/core/windows.js';
import { reachableCells } from '../src/gen/tapes.js';
import { lotLevel } from '../src/gen/empty-lot.js';
import { whiteoutLevel, LAMP_GAP } from '../src/gen/whiteout.js';
import { atriumLevel, ATRIUM_DECK, BED } from '../src/gen/atrium.js';
import { FINISH } from '../src/core/finishes.js';
import { GUARD_DROP } from '../src/core/railings.js';
import { buildSurfaces } from '../src/world/surfaces.js';
import { noclipLevel } from '../src/gen/noclip-levels.js';
import { LETTERS } from '../src/gen/letters.js';
import { STEP } from '../src/gen/terrain-shape.js';

const exits = (l) => {
  const out = [];
  for (let z = 0; z < l.h; z++) for (let x = 0; x < l.w; x++) if (doorInfo(l, x, z)?.oneSided) out.push([x, z]);
  return out;
};
const reachable = (l) => {
  const reach = reachableCells(l, l.spawn.x, l.spawn.z);
  return exits(l).every(([x, z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => reach[(z + dz) * l.w + x + dx]));
};
const count = (l, id) => l.objects.filter((o) => o.id === id).length;

describe('de nyere sjeldne nivåene', () => {
  it('parkeringsplassen: flat asfalt i skumringen, feltrader og tente lykter, biler i feltene og en butikk med lys i vinduene', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const l = lotLevel(mulberry32(seed), 'Level 3');
      expect(isOutdoor(l)).toBe(true);
      expect(l.sky).toBe('dusk');
      expect(Math.max(...l.floors)).toBe(0); // flat
      expect(count(l, 'stallrow')).toBeGreaterThan(10);
      expect(count(l, 'lotlamp')).toBeGreaterThan(4);
      expect(count(l, 'sedan') + count(l, 'smallcar')).toBeGreaterThan(0);
      // Lyktene lyser fra hodet, høyt over plassen, og suser ikke som en skjerm.
      const lamps = glowSources(l).filter((g) => g.lamp && g.y > 5); // de lave er butikkvinduene (litwindow)
      expect(lamps.length).toBe(count(l, 'lotlamp'));
      for (const g of lamps) expect(g.y).toBeCloseTo(OBJECTS.lotlamp.glowAt, 3);
      // Butikken: ett hus med nesten flatt tak, vinduer mot plassen og lys inne.
      const [store] = houses(l);
      expect(houses(l)).toHaveLength(1);
      expect(store.rise).toBeLessThan(1.6);
      expect(windows(l).length).toBeGreaterThan(10);
      expect(windows(l).every((w) => w.through)).toBe(true); // ekte gjennomsiktige butikkvinduer mot plassen
      expect(exits(l).length).toBeGreaterThanOrEqual(2);
      expect(reachable(l)).toBe(true);
      for (const o of l.objects) expect(objectFits(l, o), o.id).toBe(true);
    }
  });

  it('snøfeltet: slake drev under en hvit himmel, en rekke lykter i tåken og et busskur der de slutter', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const l = whiteoutLevel(mulberry32(seed), 'Level 3');
      expect(isOutdoor(l)).toBe(true);
      expect(l.sky).toBe('overcast');
      for (let i = 0; i < l.tiles.length - l.w; i++) {
        if (l.tiles[i] !== TILE.FLOOR) continue;
        for (const j of [i + 1, i + l.w]) if (l.tiles[j] === TILE.FLOOR) expect(Math.abs(l.floors[i] - l.floors[j]) / 10).toBeLessThanOrEqual(STEP + 0.051);
      }
      const lamps = l.objects.filter((o) => o.id === 'snowlamp');
      expect(lamps.length).toBeGreaterThan(4);
      for (let k = 1; k < lamps.length; k++) expect(lamps[k].x - lamps[k - 1].x).toBe(LAMP_GAP);
      const shelter = l.objects.find((o) => o.id === 'busshelter');
      expect(shelter.x).toBeGreaterThan(lamps.at(-1).x); // der lyktene slutter
      expect(getTheme(l.theme).fog.density).toBeGreaterThan(0.04); // tett: man ser bare den neste
      expect(exits(l).length).toBeGreaterThanOrEqual(2);
      expect(reachable(l)).toBe(true);
    }
  });

  it('glassgården: balkong rundt med rulletrapper opp og ned, fontene midt i, glasskuppel og trær', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const l = atriumLevel(mulberry32(seed), 'Level 3');
      expect(hasAtrium(l)).toBe(true);
      expect(isOutdoor(l)).toBe(false);
      expect(Math.max(...l.decks) / 10).toBeCloseTo(ATRIUM_DECK);
      const escalators = [...l.tiles.keys()].filter((i) => isEscalator(l, i % l.w, Math.floor(i / l.w)));
      expect(escalators.length).toBeGreaterThanOrEqual(2 * 2 * 4);
      expect(mallRoof(l)).not.toBeNull();
      expect(fountainJets(l).length).toBe(1);
      expect(count(l, 'pottedtree') + count(l, 'palmplant')).toBeGreaterThan(12);
      // Plantebedene: hevet, med gress, lave nok til å slippe rekkverk, og plantene står i dem med potten senket ned.
      const beds = [...l.finish.keys()].filter((i) => l.finish[i] === FINISH.LAWN);
      expect(beds.length).toBeGreaterThan(60);
      for (const i of beds) expect(l.floors[i] / 10).toBeCloseTo(BED.H);
      expect(BED.H).toBeLessThanOrEqual(GUARD_DROP);
      const planted = l.objects.filter((o) => l.finish[o.z * l.w + o.x] === FINISH.LAWN);
      expect(planted.length).toBeGreaterThan(10);
      for (const o of planted) expect(o.lift).toBeLessThan(0);
      expect(buildSurfaces(l, null)[`finishFloor_${FINISH.LAWN}`].vertexCount).toBeGreaterThan(0);
      expect(exits(l).length).toBeGreaterThanOrEqual(2);
      expect(reachable(l)).toBe(true);
      // Balkongen nås: rulletrappens øverste trinn ligger inntil den.
      const reach = reachableCells(l, l.spawn.x, l.spawn.z);
      expect(escalators.every((i) => reach[i])).toBe(true);
    }
  });

  it('i Noclip: der de to labyrintene i Level 0 og et sykehusnivå var, og brevene der beskriver stedet', () => {
    expect([noclipLevel(24).theme, noclipLevel(49).theme, noclipLevel(96).theme]).toEqual(['atrium', 'lot', 'whiteout']);
    expect(LETTERS[23]).toMatch(/glass (?:roof|dome)/);
    expect(LETTERS[23]).toMatch(/don't stay/); // The Surveyor satt fast her
    expect(LETTERS[95]).toMatch(/lamp post|streetlamp/);
    expect(LETTERS[95]).toMatch(/bus shelter/);
    expect(LETTERS[95]).toMatch(/receipt/); // kvitteringen ligger der fortsatt (gen/story.js)
    expect(LETTERS[48]).toMatch(/car park/);
    expect(LETTERS[48]).toMatch(/four[- ]bar/); // musikken, som før
  });
});
