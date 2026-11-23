// De nyere planløsningene i Poolrooms (gen/pool-halls.js): konkurransehallen, badehuset og strandbassenget – også i Noclip.
import { describe, expect, it } from 'vitest';
import { generateLevel } from '../src/gen/index.js';
import { TILE, WATER_SURFACE } from '../src/core/level.js';
import { objectPose, OBJECTS } from '../src/core/objects.js';
import { propKey } from '../src/world/props.js';
import { depthAt, floorAt } from '../src/core/heights.js';
import { slidePath } from '../src/core/slides.js';
import { levelToJSON, levelFromJSON } from '../src/core/serialize.js';
import { objectFits } from '../src/core/objects.js';
import { reachableCells } from '../src/gen/tapes.js';
import { LAYOUTS, isMaze } from '../src/gen/layouts.js';
import { noclipLayouts, NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { VARIANTS } from '../src/gen/variants.js';

const make = (layout, w = 48, h = 28, seed = 1) => generateLevel({ theme: 'pool', w, h, seed, layout });
const ids = (level, id) => level.objects.filter((o) => o.id === id);
const reachShare = (level) => {
  const r = reachableCells(level, level.spawn.x, level.spawn.z);
  let open = 0;
  let got = 0;
  level.tiles.forEach((t, i) => { if (t !== TILE.WALL && t !== TILE.PILLAR) { open++; got += r[i]; } });
  return got / open;
};

describe('flere planløsninger i Poolrooms (gen/pool-halls.js)', () => {
  it('konkurransehallen: baner med banetau like lange som bassenget, en startpall per bane, stupegrop og tribune', () => {
    for (const seed of [1, 2, 3]) {
      const l = make('competition', 48, 28, seed);
      expect(l.layout).toBe('competition');
      const ropes = ids(l, 'lanerope');
      const blocks = ids(l, 'startblock');
      expect(ropes.length).toBeGreaterThanOrEqual(3);
      expect(blocks.length).toBe(ropes.length + 1); // én bane mer enn tau
      for (const o of ropes) {
        expect(l.tiles[o.z * l.w + o.x]).toBe(TILE.WATER); // tauet står i vannet (inWater)
        expect(objectFits(l, o)).toBe(true);
        expect(o.v % 2).toBe(1); // et oddetall meter: tauet står midt i bassenget
        // Flottørene ligger i vannflaten: tauet står på bunnen, og propKey løfter dem opp til vannflaten.
        const pose = objectPose(l, o);
        expect(pose.y).toBeCloseTo(floorAt(l, o.x, o.z), 5);
        const rise = Number(propKey(OBJECTS.lanerope, l, o).split(':')[2]) / 100;
        expect(pose.y + rise).toBeCloseTo(WATER_SURFACE, 1);
      }
      const depths = new Set([...l.tiles].flatMap((t, i) => (t === TILE.WATER ? [depthAt(l, i % l.w, Math.floor(i / l.w))] : [])));
      expect([...depths].sort()).toEqual(expect.arrayContaining([2, 3]));
      expect(new Set([...l.tiles].flatMap((t, i) => (t === TILE.FLOOR ? [floorAt(l, i % l.w, Math.floor(i / l.w))] : []))).size).toBeGreaterThanOrEqual(3); // tribunen
      expect(reachShare(l)).toBeGreaterThan(0.9);
    }
  });

  it('badehuset: garderober, dusjer på veggen, boblebad og fotbad i gangene – alt nås', () => {
    for (const seed of [1, 2, 3]) {
      const l = make('bathhouse', 48, 28, seed);
      expect(l.layout).toBe('bathhouse');
      expect(ids(l, 'shower').length).toBeGreaterThan(4);
      const depths = [...l.tiles].flatMap((t, i) => (t === TILE.WATER ? [depthAt(l, i % l.w, Math.floor(i / l.w))] : []));
      expect(depths).toContain(0.3); // fotbadene (så grunt det går, DEPTH_MIN)
      expect(depths).toContain(1.1); // boblebadene
      expect(reachShare(l)).toBeGreaterThan(0.97);
    }
  });

  it('benkene innendørs er innebenken, ikke parkbenken (tribunen og dusjrommene)', () => {
    const benches = (l) => l.objects.filter((o) => /bench/.test(o.id) && o.id !== 'tvbench').map((o) => o.id);
    const all = [1, 2, 3].flatMap((seed) => [...benches(make('competition', 48, 28, seed)), ...benches(make('bathhouse', 48, 28, seed))]);
    expect(all).toContain('indoorbench');
    expect(all).not.toContain('mallbench');
  });

  it('strandbassenget: dybden øker jevnt utover, og bølgesklien går fra plattformen ut der det er dypt', () => {
    for (const seed of [1, 2, 3]) {
      const l = make('beach', 48, 28, seed);
      expect(l.layout).toBe('beach');
      const wave = l.slides.find((s) => s.wave);
      expect(wave).toBeDefined();
      const p = slidePath(l, wave);
      // Også etter lagring: før la motivene søyler i veien for den brede rennen, og bufferet så det ikke.
      const back = levelFromJSON(JSON.parse(JSON.stringify(levelToJSON(l))));
      expect(slidePath(back, back.slides.find((s) => s.wave)).problem).toBeNull();
      expect(p.problem).toBeNull();
      const end = p.samples.at(-1);
      expect(depthAt(l, Math.floor(end.x), Math.floor(end.z))).toBeGreaterThanOrEqual(1);
      const depths = [...l.tiles].flatMap((t, i) => (t === TILE.WATER ? [depthAt(l, i % l.w, Math.floor(i / l.w))] : []));
      expect(Math.min(...depths)).toBe(0.3);
      expect(Math.max(...depths)).toBeGreaterThanOrEqual(2.8);
      expect(reachShare(l)).toBeGreaterThan(0.85);
    }
  });

  it('er med i Noclip: alle planløsningene unntatt kanalene (en labyrint), og The Lido og The Steam Baths på nivå 18 og 74', () => {
    expect([...noclipLayouts('pool')].sort()).toEqual(Object.keys(LAYOUTS.pool).filter((id) => !isMaze('pool', id)).sort());
    expect(VARIANTS.pool.filter((v) => v.noclip === false)).toEqual([]);
    expect([18, 74].map((d) => NOCLIP_LEVELS[d - 1].variant)).toEqual(['lido', 'steam']);
    expect(NOCLIP_LEVELS[85]).toMatchObject({ variant: 'pastel', layout: 'beach' }); // det grunne bassenget (brev 86)
  });
});
