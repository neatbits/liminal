import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { MODEL_BUDGET, glbBudget } from './model-budget.js';
import { INTERIOR_OBJECTS } from '../src/core/object-catalog-interiors.js';
import { createLevel, TILE } from '../src/core/level.js';
import { objectFits, objectPose, placeObject, OBJECTS, RETIRED } from '../src/core/objects.js';
import { levelFromJSON, levelToJSON, encodeLevel, decodeLevel } from '../src/core/serialize.js';
import { generateLevel } from '../src/gen/index.js';

const fixture = (theme = 'office') => {
  const level = createLevel({ theme, w: 14, h: 14, height: 3 });
  for (let z = 1; z < 13; z++) for (let x = 1; x < 13; x++) level.tiles[z * 14 + x] = TILE.FLOOR;
  return level;
};

describe('nye interiørmodeller', () => {
  it('bevarer korrekt CC BY-kreditering fra kildefilene, med endringsmerknad', () => {
    for (const def of Object.values(INTERIOR_OBJECTS)) {
      const license = readFileSync(`3dmodels/${def.file}/license.txt`, 'utf8');
      const a = def.attribution;
      for (const value of [a.title, a.author, a.source, a.authorUrl]) expect(license).toContain(value);
      expect(license).toContain('CC-BY-4.0');
      expect(a.license).toBe('CC BY 4.0');
      expect(a.changes).toContain('optimized');
    }
  });

  it('leverer GLB-er med avgrenset geometri og teksturer for gjentatt møblering', () => {
    for (const def of Object.values(INTERIOR_OBJECTS)) {
      const file = `models/${def.file}.glb`;
      const { triangles, textures } = glbBudget(file);
      expect(triangles, file).toBeLessThan(MODEL_BUDGET.TRIANGLES);
      for (const size of textures) expect(Math.max(...size), file).toBeLessThanOrEqual(MODEL_BUDGET.TEXTURE);
    }
  });

  it('holder de to utsatte lisensene utenfor katalog og bygg', () => {
    for (const file of ['book_shelf', 'school_desk']) {
      expect(Object.values(INTERIOR_OBJECTS).some(d => d.file === file)).toBe(false);
      expect(JSON.parse(readFileSync(`3dmodels/${file}/model.json`)).disabled).toBeTruthy();
      expect(existsSync(`models/${file}.glb`)).toBe(false);
    }
  });

  it('plasserer småting på moderne pulter og avviser overlapp', () => {
    for (const id of ['mug', 'desklamp']) {
      const l = fixture();
      expect(placeObject(l, 7, 7, 'moderndesk')).toBe(1);
      expect(placeObject(l, 7, 7, id)).toBe(1);
      expect(l.objects[1].id).toBe(id);
      expect(objectPose(l, l.objects[1]).y).toBeCloseTo(INTERIOR_OBJECTS.moderndesk.surface);
      const conflict = { id, x: 7, z: 7, rot: 0 };
      expect(objectFits(l, conflict, [...l.objects, conflict])).toBe(false);
    }
  });

  it('veggtavler krever vegg, henger over gulvet og følger veggen i alle retninger', () => {
    const spots = [[7, 1], [12, 7], [7, 12], [1, 7]];
    for (let rot = 0; rot < 4; rot++) {
      const l = fixture(), [x, z] = spots[rot];
      const o = { id: 'wallboard', x, z, rot };
      expect(objectFits(l, o, [o])).toBe(true);
      expect(objectPose(l, o).y).toBeCloseTo(1.05);
      expect(objectFits(l, { ...o, x: 7, z: 7 })).toBe(false);
      l.objects = [o, { id: 'moderndesk', x, z, rot }];
      expect(objectPose(l, o).y).toBeCloseTo(1.05);
    }
  });

  it('bevarer alle nye objekter via romfil og delingslenke', async () => {
    const l = fixture();
    l.objects = Object.keys(INTERIOR_OBJECTS).map((id, i) => ({ id, x: 2 + i % 4 * 3, z: 2 + Math.floor(i / 4) * 3, rot: i % 4 }));
    expect(levelFromJSON(levelToJSON(l)).objects).toEqual(l.objects);
    expect((await decodeLevel(await encodeLevel(l))).objects).toEqual(l.objects);
  });

  it('møblerer nye modeller i riktige temaer uten geometrisk overlapp', () => {
    const seen = new Set();
    const expected = {
      office: ['moderndesk', 'mug', 'desklamp', 'whiteboard', 'wallboard'], // den rutete lenestolen er tatt ut (RETIRED, core/objects.js)
      school: ['schoolcabinet', 'whiteboard', 'wallboard'],
      ward: ['hospitalbed', 'medicalscreen', 'medicalcabinet', 'medicaltrolley', 'waitingchairs'],
      hotel: [], basement: ['woodstove'], // hotellet og kjelleren gås gjennom for at alle modellene skal sees (vedovnen i kjelleren)
    };
    for (const [theme, wanted] of Object.entries(expected)) {
      const themed = new Set();
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) { // planløsningene har ulikt innhold
        const l = generateLevel({ theme, w: 44, h: 38, seed });
        for (const o of l.objects.filter(o => INTERIOR_OBJECTS[o.id])) {
          seen.add(o.id); themed.add(o.id);
          expect(objectFits(l, o), `${theme} ${seed}: ${o.id}`).toBe(true);
          if (theme === 'school' && ['schoolcabinet', 'wallboard', 'whiteboard'].includes(o.id)) expect(l.finish[o.z * l.w + o.x]).toBe(0);
        }
      }
      for (const id of wanted) expect(themed.has(id), `${theme}: ${id} er aldri møblert inn`).toBe(true);
    }
    expect([...seen].sort()).toEqual(Object.keys(INTERIOR_OBJECTS).sort());
    for (const theme of ['pool', 'playroom', 'garage', 'backrooms']) {
      const l = generateLevel({ theme, w: 40, h: 32, seed: 1 });
      expect(l.objects.some(o => INTERIOR_OBJECTS[o.id])).toBe(false);
    }
  }, 30000); // 54 hele nivåer: rundt 2,5 s, men over 5 s når maskinen er travel
});

describe('gjenstander som er tatt ut (core/objects.js RETIRED)', () => {
  it('den rutete lenestolen finnes ikke lenger, og lagrede rom og lenker får en annen lenestol i stedet', async () => {
    expect(OBJECTS.armchair).toBeUndefined();
    expect(OBJECTS[RETIRED.armchair]).toBeTruthy();
    const l = fixture();
    const data = levelToJSON(l);
    data.objects = [{ id: 'armchair', x: 3, z: 3, rot: 1 }];
    expect(levelFromJSON(data).objects).toEqual([{ id: 'tubchair', x: 3, z: 3, rot: 1 }]);
    for (const theme of ['office', 'hotel', 'basement', 'library']) {
      expect(generateLevel({ theme, w: 44, h: 38, seed: 3 }).objects.some((o) => o.id === 'armchair'), theme).toBe(false);
    }
  });

  it('flipperspillet står ikke i Level 0 lenger', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) expect(generateLevel({ theme: 'backrooms', w: 56, h: 56, seed }).objects.some((o) => o.id === 'pinball'), seed).toBe(false);
  });
});