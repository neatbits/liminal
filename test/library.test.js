// Biblioteket (gen/library.js, gen/library-layouts.js, gen/furnish-library.js): salene med hyllerader på tvers av midtgangen,
// lesesalene med bord, lamper og stoler, magasinet med tette rader; alt står der det får plass og nås; og tre nivåer i Noclip.
import { describe, expect, it } from 'vitest';
import { TILE } from '../src/core/level.js';
import { OBJECTS, objectFits } from '../src/core/objects.js';
import { poser } from '../src/core/object-pose.js';
import { THEME_IDS, ROAM_THEMES } from '../src/core/themes.js';
import { generateLevel } from '../src/gen/index.js';
import { LAYOUTS } from '../src/gen/layouts.js';
import { SHELVING } from '../src/gen/furnish-library.js';
import { walkReach, blocked } from '../src/gen/zone-paths.js';
import { NOCLIP_LEVELS, LIBRARY_LEVELS } from '../src/gen/noclip-levels.js';
import { gateItem } from '../src/gen/gate-items.js';
import { OBJECT_GROUPS, OBJECT_ICONS } from '../src/ui/object-info.js';
import { LIBRARY_OBJECTS } from '../src/core/object-catalog-library.js';
import { getTheme } from '../src/core/themes.js';
import { mulberry32 } from '../src/core/rng.js';
import { stacksLevel, STACKS, STACKS_THEME } from '../src/gen/book-stacks.js';
import { RARE_LEVELS } from '../src/gen/rare-levels.js';
import { findLoops } from '../src/world/anomalies.js';
import { makeZone } from '../src/gen/zones.js';
import { noclipLevel } from '../src/gen/noclip-levels.js';

const make = (layout, seed = 1, w = 52, h = 44) => generateLevel({ theme: 'library', w, h, seed, layout });
const count = (level, id) => level.objects.filter((o) => o.id === id).length;

describe('biblioteket', () => {
  it('er et vanlig tema, også i utforskingen, med tre planløsninger', () => {
    expect(THEME_IDS).toContain('library');
    expect(ROAM_THEMES).toContain('library');
    expect(Object.keys(LAYOUTS.library)).toEqual(['halls', 'reading', 'closed']);
  });

  it('salene: rader av reoler, lenestoler og bokskap langs veggene; lesesalene: bord med lamper og stoler; magasinet: tette rader', () => {
    for (const seed of [1, 2, 3]) {
      const halls = make('halls', seed);
      expect(halls.layout).toContain('halls');
      expect(count(halls, 'librarystack'), `salene ${seed}`).toBeGreaterThan(30);
      expect(count(halls, 'librarybookcase')).toBeGreaterThan(4);
      const reading = make('reading', seed);
      expect(count(reading, 'librarytable'), `lesesalene ${seed}`).toBeGreaterThan(3);
      expect(count(reading, 'librarychair')).toBeGreaterThan(count(reading, 'librarytable'));
      expect(count(make('closed', seed), 'librarystack'), `magasinet ${seed}`).toBeGreaterThan(40);
    }
  });

  it('alt står på gulvet der det får plass (stolene ved bordene, ikke oppå), og man når nesten alt', () => {
    for (const layout of ['halls', 'reading', 'closed']) {
      const level = make(layout, 4);
      const pose = poser(level);
      for (const o of level.objects) {
        expect(objectFits(level, o), `${layout}: ${o.id} ${o.x},${o.z}`).toBe(true);
        if (['librarychair', 'librarytable', 'librarystack', 'librarybookcase', 'libraryarmchair'].includes(o.id)) expect(pose(o).y, o.id).toBeLessThan(0.05);
      }
      const stop = blocked(level);
      const reach = walkReach(level, level.spawn.x, level.spawn.z, stop);
      let open = 0;
      let got = 0;
      level.tiles.forEach((t, i) => { if (t === TILE.FLOOR && !stop.has(i)) { open++; got += reach[i] ? 1 : 0; } });
      expect(got / open, layout).toBeGreaterThan(0.9);
    }
  });

  it('store nivåer holder seg under taket på gjenstander og bygges raskt', () => {
    const t = Date.now();
    const level = make('closed', 3, 104, 88);
    expect(Date.now() - t).toBeLessThan(20000);
    expect(count(level, 'librarystack')).toBeLessThanOrEqual(SHELVING.BUDGET + 20);
    expect(level.objects.length).toBeLessThan(400); // core/objects.js MAX_OBJECTS
  }, 60000);

  it('modellene står i objektvelgeren, og møbleres inn i biblioteket', () => {
    for (const id of ['librarystack', ...Object.keys(LIBRARY_OBJECTS)]) {
      expect(OBJECTS[id], id).toBeTruthy();
      expect(OBJECT_GROUPS.some(([, ids]) => ids.includes(id)), id).toBe(true);
      expect(OBJECT_ICONS[id], id).toBeTruthy();
    }
    const all = [make('halls', 2), make('reading', 2)].flatMap((l) => l.objects.map((o) => o.id));
    for (const id of Object.keys(LIBRARY_OBJECTS).filter((k) => !['librarycabinet', 'openbook'].includes(k))) expect(all, id).toContain(id); // boka: bokgangen
  });

  it('i Noclip: nivå 21, 30 og 93, med salene, lesesalene og magasinet, og en ting som hører hjemme der', () => {
    expect(NOCLIP_LEVELS.filter((l) => l.theme === 'library').map((l) => [l.depth, l.layout])).toEqual([[21, 'halls'], [30, 'scene-ice'], [93, 'closed']]); // 30: isen (gen/scene-early.js)
    expect(Object.keys(LIBRARY_LEVELS).map(Number)).toEqual([21, 30, 93]);
    expect(gateItem(30)).toMatchObject({ id: 'bankerslamp', verb: 'pull the chain' });
    expect(gateItem(93)).toMatchObject({ id: 'librarychair' });
  });
});

describe('bokgangen (gen/book-stacks.js)', () => {
  it('er en uendelig gang mellom bokhyller 14 m opp, med en åpen bok der den slutter – og nivå 50 i Noclip', () => {
    const level = stacksLevel(mulberry32(4), 'x');
    expect(getTheme(level.theme)).toMatchObject({ hidden: true, defaultHeight: 14 });
    expect(level.endless).toEqual(STACKS.LAPS);
    const loops = findLoops(level);
    expect(loops).toHaveLength(1);
    expect(loops[0].u1 - loops[0].u0).toBeGreaterThan(96); // litt over 2 · 48 m (temaets loopRepeats)
    expect(level.objects.map((o) => o.id)).toEqual(['openbook']);
    expect(RARE_LEVELS.bookstacks.theme).toBe(STACKS_THEME);
    expect(noclipLevel(50)).toMatchObject({ theme: STACKS_THEME, layout: null, special: null });
    expect(gateItem(50)).toMatchObject({ id: 'openbook', verb: 'read the open page' });
    const { level: zone } = makeZone({ index: 49, letter: 49 });
    expect(zone.objects.find((o) => o.gate === 50)?.id).toBe('openbook');
    expect(findLoops(zone)).toHaveLength(1);
  }, 60000);
});