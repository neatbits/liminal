import { describe, expect, it } from 'vitest';
import { STORY, CHALK, placeStory } from '../src/gen/story.js';
import { LETTERS } from '../src/gen/letters.js';
import { makeZone, SEAM, seamWest } from '../src/gen/zones.js';
import { noclipMood } from '../src/gen/noclip.js';
import { reachableCells } from '../src/gen/tapes.js';
import { objectFits, OBJECTS } from '../src/core/objects.js';
import { mulberry32 } from '../src/core/rng.js';
import { TILE, getTile, createLevel } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { footprintCells } from '../src/core/object-pose.js';
import { resolveCircle } from '../src/world/collision.js';

describe('tingene brevene snakker om (gen/story.js)', () => {
  it('hører til brev som finnes og nevner dem, og peker på gjenstander og kritt som finnes', () => {
    for (const [n, items] of Object.entries(STORY)) {
      expect(LETTERS[+n], `brev ${+n + 1}`).toBeTruthy();
      for (const item of items) {
        if (item.set) { expect(item.set).toBe('nest'); continue; }
        expect(OBJECTS, `brev ${+n + 1}`).toHaveProperty(item.id);
        if (item.v !== undefined) expect(CHALK[item.v], `brev ${+n + 1}`).toBeTruthy();
      }
    }
    // Det brevene sier, står i krittet: Surveyorens tall og Ellis' egne.
    expect(LETTERS[3]).toMatch(/S and the number 41/);
    expect(CHALK[0].lines.join(' ')).toMatch(/S 41/);
    expect(LETTERS[37]).toMatch(/SOMEONE IS REMEMBERING THEM BADLY/);
    expect(CHALK[8].lines.join(' ')).toMatch(/SOMEONE IS REMEMBERING THEM BADLY/);
    for (const c of CHALK) for (const line of c.lines) expect(line).not.toMatch(/[æøå]/i);
  });

  it('legges ut på nivået med brevet: alt får plass, ikke bak skjøten, og veien gjennom er åpen', () => {
    for (const n of [30, 80, 87, 95, 50, 15, 63]) { // stolreiret, de hundre brevene, kanten, kvitteringen, kritt på gulvet, bjella, skuffen
      const zone = makeZone({ index: n, mood: noclipMood(n + 1), letter: n });
      const { level } = zone;
      const want = STORY[n].filter((i) => i.id).map((i) => i.id);
      for (const id of want) expect(level.objects.some((o) => o.id === id), `brev ${n + 1}: ${id}`).toBe(true);
      for (const o of level.objects.filter((q) => want.includes(q.id))) {
        expect(objectFits(level, o), `${o.id}`).toBe(true);
        expect(o.x).toBeGreaterThan(seamWest());
        if (OBJECTS[o.id].flat || OBJECTS[o.id].mount || o === level.objects.find((q) => q.id === 'receipt')) continue;
        // Aldri i en trang åpning eller inntil en dør, der kroppen ikke kommer forbi.
        for (const i of footprintCells({ ...level, objects: [o] })) {
          const [x, z] = [i % level.w, Math.floor(i / level.w)];
          const open = (a, b) => getTile(level, a, b) === TILE.FLOOR;
          expect((open(x - 1, z) || open(x + 1, z)) && (open(x, z - 1) || open(x, z + 1)), `${o.id} ${x},${z}`).toBe(true);
        }
      }
      // Fra inngangen til gangen ut, fortsatt til fots.
      const reach = reachableCells(level, SEAM.S, zone.entry + 1);
      expect(reach[(zone.exit + 1) * level.w + level.w - 2], `brev ${n + 1}`).toBe(1);
    }
  }, 120000);

  it('kvitteringen ligger under brevet, og den høye sitter ved døren på nivå 100 (gen/zones.js), ikke på nivå 94', () => {
    expect(STORY[93]).toBeUndefined();
    const zone = makeZone({ index: 95, letter: 95 });
    const letter = zone.level.objects.find((o) => o.id === 'letter');
    const receipt = zone.level.objects.find((o) => o.id === 'receipt');
    expect([receipt.x, receipt.z]).toEqual([letter.x, letter.z]);
  }, 60000);

  it('teppet og boksen går man over, også i en smal åpning', () => {
    const level = createLevel({ w: 9, h: 5 });
    fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 7, z1: 3 }), TILE.FLOOR);
    fillTiles(level, rectIndices(level, { x0: 4, z0: 1, x1: 4, z1: 3 }), TILE.WALL);
    level.tiles[2 * level.w + 4] = TILE.FLOOR; // åpningen
    for (const id of ['blanket', 'peachtin']) {
      level.objects = [{ id, x: 4, z: 2, rot: 0 }];
      const [x, z] = resolveCircle(level, 4.5, 2.5, 0.3, 0);
      expect([x, z], id).toEqual([4.5, 2.5]);
    }
    level.objects = [{ id: 'bellstand', x: 4, z: 2, rot: 0 }]; // høyere: står i veien
    expect(resolveCircle(level, 4.5, 2.5, 0.3, 0)).not.toEqual([4.5, 2.5]);
  });

  it('pilen i krittet på nivå 4 peker videre innover (+x, mot neste skjøt)', () => {
    const chalk = makeZone({ index: 3, letter: 3 }).level.objects.find((o) => o.id === 'chalk' && o.v === 0);
    expect(chalk).toBeTruthy();
    expect(chalk.rot).toBe(0); // vender mot +z: høyre for den som leser er +x
  }, 60000);

  it('brev uten ting gir ingenting, og samme frø gir det samme', () => {
    const zone = makeZone({ index: 2 });
    expect(placeStory(zone.level, 1, mulberry32(1), { start: [SEAM.S, zone.entry + 1] })).toEqual([]);
    const a = makeZone({ index: 30, letter: 30 }).level.objects;
    const b = makeZone({ index: 30, letter: 30 }).level.objects;
    expect(a).toEqual(b);
  }, 60000);
});
