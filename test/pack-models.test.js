// Modellpakkene (core/object-catalog-packs.js, object-catalog-home.js) og modellene som erstattet bygde former
// (nattbord, kopimaskin, bokhylle, veggreol): kreditering, mål, størrelse, objektvelgeren og møbleringen.
import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { MODEL_BUDGET, glbBudget } from './model-budget.js';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { PACK_OBJECTS } from '../src/core/object-catalog-packs.js';
import { HOME_OBJECTS } from '../src/core/object-catalog-home.js';
import { OBJECTS, objectPose } from '../src/core/objects.js';
import { OBJECT_GROUPS, OBJECT_ICONS } from '../src/ui/object-info.js';
import { createLevel, TILE } from '../src/core/level.js';
import { cafeSet } from '../src/gen/furnish-sets.js';
import { generateLevel } from '../src/gen/index.js';
import { FACING } from '../src/core/object-pose.js';

const REPLACED = ['nightstand', 'copier', 'bookshelf', 'wallshelf'];
const ALL = { ...PACK_OBJECTS, ...HOME_OBJECTS, ...Object.fromEntries(REPLACED.map((id) => [id, OBJECTS[id]])) };
// Kildemappen for filene som er delt ut av en pakke (model.json split).
const PACKS = {
  hospital_props: ['ventilator', 'extinguisher_box', 'mop_bucket', 'hospital_bench', 'computer_cart', 'reception_desk'],
  hotel_props: ['desk_bell', 'bell_cart', 'old_suitcase', 'table_lamp', 'side_table', 'tub_chair'],
  office_props: ['corkboard', 'typewriter', 'rolodex', 'coffee_brewer', 'binder', 'exit_sign', 'paper_stack'],
  trailer_park_props: ['fuse_box', 'alarm_clock', 'kettle', 'stove', 'fridge', 'trash_can', 'garbage_bag', 'clothesline', 'vase', 'figurine', 'plaid_armchair', 'folding_chair', 'home_lamp'],
  street_lamps: ['streetlamp', 'streetlamp_sign'],
  snowy_tree_pack: ['snowy_pine_1', 'snowy_pine_2', 'snowy_pine_3'],
  various_inflatable_rings: ['ring_pink', 'ring_yellow', 'ring_orange', 'ring_melon'],
  store_shelves: ['gondola'], rack: ['rack'],
};
const source = (file) => Object.keys(PACKS).find((k) => PACKS[k].includes(file)) ?? file;
const BIG = { icecream: 26000 }; // iskiosken står høyst én gang i et område

describe('modellpakkene', () => {
  let io;
  beforeAll(async () => {
    await MeshoptDecoder.ready;
    io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  });

  it('krediteres slik lisensfilene sier (CC BY 4.0), med hva som er endret', () => {
    for (const [id, def] of Object.entries(ALL)) {
      const license = readFileSync(`3dmodels/${source(def.file)}/license.txt`, 'utf8');
      const a = def.attribution;
      for (const value of [a.title, a.author, a.source, a.authorUrl]) expect(license, id).toContain(value);
      expect(license).toContain('CC-BY-4.0');
      expect(a.changes, id).toMatch(/optimized/);
    }
  });

  it('har få trekanter og teksturer innenfor budsjettet, og størrelsen i katalogen er modellens mål ganger scale (etter dreiningen)', async () => {
    for (const [id, def] of Object.entries(ALL)) {
      const file = `models/${def.file}.glb`;
      for (const size of glbBudget(file).textures) expect(Math.max(...size), file).toBeLessThanOrEqual(MODEL_BUDGET.TEXTURE);
      const doc = await io.read(file);
      const b = getBounds(doc.getRoot().listScenes()[0]);
      const s = def.scale ?? 1;
      const across = Math.abs(Math.sin(def.turn ?? 0)) > 0.5; // dreid 90°: bredde og dybde bytter plass
      const dims = b.max.map((v, i) => (v - b.min[i]) * s);
      const want = across ? [def.size[2], def.size[1], def.size[0]] : def.size;
      dims.forEach((v, i) => expect(Math.abs(v - want[i]), `${id} akse ${i}`).toBeLessThan(0.02 + want[i] * 0.02));
      let triangles = 0;
      for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) triangles += (p.getIndices()?.getCount() ?? 0) / 3;
      expect(triangles, id).toBeLessThan(BIG[id] ?? MODEL_BUDGET.TRIANGLES);
      if (id.startsWith('snowpine')) {
        for (const mat of doc.getRoot().listMaterials()) {
          expect(mat.getAlphaMode(), id).toBe('MASK');
          expect(mat.getAlphaCutoff(), id).toBeGreaterThan(0);
        }
      }
    }
  });

  it('står i objektvelgeren med ikon, og møbleres inn et sted', () => {
    const grouped = new Set(OBJECT_GROUPS.flatMap(([, ids]) => ids));
    const gen = ['furnish.js', 'furnish-sets.js', 'furnish-rooms.js', 'furnish-cellar.js', 'furnish-institutions.js', 'furnish-airport.js', 'mall-shops.js', 'meadow.js', 'meadow-furnish.js', 'whiteout.js', 'scene-surveyor.js']
      .map((f) => readFileSync(`src/gen/${f}`, 'utf8')).join('\n');
    for (const id of Object.keys(ALL)) {
      expect(grouped.has(id), id).toBe(true);
      expect(OBJECT_ICONS[id], id).toBeTruthy();
      expect(gen.includes(`'${id}'`), `${id} møbleres ingen steder`).toBe(true);
    }
  });

  it('kafébordet får to til fire stoler rundt seg, vendt inn mot bordet og inntil det', () => {
    const level = createLevel({ theme: 'mall', w: 9, h: 9, height: 3 });
    for (let z = 1; z < 8; z++) for (let x = 1; x < 8; x++) level.tiles[z * 9 + x] = TILE.FLOOR;
    let r = 0.3;
    expect(cafeSet(level, () => (r = (r * 7.31) % 1), 4, 4)).toBeTruthy();
    const chairs = level.objects.filter((o) => o.id === 'cafechair');
    expect(chairs.length).toBeGreaterThanOrEqual(2);
    for (const c of chairs) {
      const p = objectPose(level, c);
      const [fx, fz] = FACING[c.rot];
      expect(Math.sign(4.5 - p.x) || 0).toBe(fx);
      expect(Math.sign(4.5 - p.z) || 0).toBe(fz);
      expect(Math.hypot(p.x - 4.5, p.z - 4.5)).toBeLessThan(0.75);
    }
  });

  it('butikkene får hyllereoler side om side, og kafeene kafébord med stoler', () => {
    const ids = new Set();
    for (const seed of [1, 2, 3, 4, 5, 6]) for (const o of generateLevel({ theme: 'mall', w: 56, h: 40, seed }).objects) ids.add(o.id);
    for (const id of ['gondola', 'cafetable', 'cafechair']) expect(ids, id).toContain(id);
  }, 60000);
});
