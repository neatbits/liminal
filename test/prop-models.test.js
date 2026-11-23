import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { MODEL_BUDGET, glbBudget } from './model-budget.js';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { PROP_OBJECTS } from '../src/core/object-catalog-props.js';
import { OBJECT_GROUPS, OBJECT_ICONS } from '../src/ui/object-info.js';
import { createLevel, TILE } from '../src/core/level.js';
import { placeObject, objectPose } from '../src/core/objects.js';
import { generateLevel } from '../src/gen/index.js';
import { PLANS } from '../src/gen/furnish.js';

// Kildemappen for hver modellfil (kontorpakken og pappkassene er delt i flere filer, model.json split).
const SOURCE = { cardboard_box: 'four_cardbox_models', cardboard_box_big: 'four_cardbox_models', water_cooler: 'office_props_pack', file_cabinet: 'office_props_pack',
  drawer_unit: 'office_props_pack', office_stool: 'office_props_pack', desk_phone: 'office_props_pack', desk_cactus: 'office_props_pack' };
const source = (def) => SOURCE[def.file] ?? def.file;

describe('flere importerte gjenstander (object-catalog-props.js)', () => {
  let io;
  beforeAll(async () => {
    await MeshoptDecoder.ready;
    io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  });

  it('krediteres slik lisensfilene sier (CC BY 4.0), med hva som er endret', () => {
    for (const [id, def] of Object.entries(PROP_OBJECTS)) {
      const license = readFileSync(`3dmodels/${source(def)}/license.txt`, 'utf8');
      const a = def.attribution;
      for (const value of [a.title, a.source, a.authorUrl]) expect(license, id).toContain(value);
      expect(license).toContain('CC-BY-4.0');
      expect(a.changes, id).toMatch(/optimized/);
    }
  });

  it('har teksturer innenfor budsjettet, og størrelsen i katalogen er modellens mål ganger scale', async () => {
    for (const [id, def] of Object.entries(PROP_OBJECTS)) {
      const file = `models/${def.file}.glb`;
      for (const size of glbBudget(file).textures) expect(Math.max(...size), file).toBeLessThanOrEqual(MODEL_BUDGET.TEXTURE);
      const doc = await io.read(file);
      const b = getBounds(doc.getRoot().listScenes()[0]);
      const s = def.scale ?? 1;
      const across = Math.abs(Math.sin(def.turn ?? 0)) > 0.5; // dreid en kvart omgang: x og z bytter plass
      b.max.forEach((v, i) => expect(Math.abs((v - b.min[i]) * s - def.size[across && i !== 1 ? 2 - i : i]), `${id} akse ${i}`).toBeLessThan(0.02 + def.size[i] * 0.02));
      let triangles = 0;
      for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) triangles += (p.getIndices()?.getCount() ?? 0) / 3;
      expect(triangles, id).toBeLessThan(MODEL_BUDGET.TRIANGLES);
    }
  });

  it('står i objektvelgeren med ikon, og er møblert inn der de passer', () => {
    const grouped = new Set(OBJECT_GROUPS.flatMap(([, ids]) => ids));
    const planned = new Set(Object.values(PLANS).flat().map((p) => p.id));
    for (const id of Object.keys(PROP_OBJECTS)) {
      expect(grouped.has(id), id).toBe(true);
      expect(OBJECT_ICONS[id], id).toBeTruthy();
    }
    // Tavla og kantinebordet møbleres etter rommene på skolen (gen/furnish-institutions.js), telefonen og kaktusen står på pultene.
    for (const id of ['pinball', 'luggage', 'cardbox', 'cardboxbig', 'wheelchair', 'watercooler', 'filecabinet', 'drawerunit', 'stool']) expect(planned.has(id), id).toBe(true);
  });

  it('telefonen og kaktusen står oppå et bord; tavla henger på veggen', () => {
    const level = createLevel({ theme: 'office', w: 10, h: 10, height: 3 });
    for (let z = 1; z < 9; z++) for (let x = 1; x < 9; x++) level.tiles[z * 10 + x] = TILE.FLOOR;
    expect(placeObject(level, 4, 4, 'table')).toBe(1);
    for (const id of ['deskphone', 'cactus']) {
      expect(placeObject(level, 4, 4, id), id).toBe(1);
      expect(objectPose(level, level.objects.at(-1)).y, id).toBeGreaterThan(0.7);
    }
    expect(placeObject(level, 5, 1, 'chalkboard')).toBe(1);
    expect(objectPose(level, level.objects.at(-1)).y).toBeCloseTo(PROP_OBJECTS.chalkboard.lift, 1);
  });

  it('skolens kantine får langbord med benker, og klasserommene av og til kritt-tavle', () => {
    const counts = { cafeteriatable: 0, chalkboard: 0 };
    for (let seed = 1; seed <= 8; seed++) {
      for (const layout of ['cafeteria', 'classrooms']) {
        for (const o of generateLevel({ theme: 'school', w: 48, h: 40, seed, layout }).objects) if (o.id in counts) counts[o.id]++;
      }
    }
    expect(counts.cafeteriatable).toBeGreaterThan(0);
    expect(counts.chalkboard).toBeGreaterThan(0);
  }, 60000);
});
