import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { MODEL_BUDGET, glbBudget } from './model-budget.js';
import { OBJECTS } from '../src/core/objects.js';
import { OBJECT_GROUPS, OBJECT_ICONS } from '../src/ui/object-info.js';
import { PLANS } from '../src/gen/furnish.js';
import { DOOR_MODELS, LEAF_MODELS, doorModelFor } from '../src/core/door-models.js';
import { getTheme, THEME_IDS } from '../src/core/themes.js';
import { generateLevel } from '../src/gen/index.js';
import { buildDoors } from '../src/world/doors.js';
import { DEFAULT_DOOR } from '../src/world/world-meshes.js';
import { leafMatrix } from '../src/world/door-models.js';

// Modellene brukeren fant til gjenstandene som var bygget av enkle former (og tre nye), og dørbladene.
const SWAPPED = ['radio', 'key', 'lotlamp', 'coveredcar', 'peachtin', 'busshelter', 'picketfence'];
const ADDED = ['oldmetrocar', 'departureboard', 'metaldetector'];
// I overgangene (core/object-catalog-seam.js): ikke i objektvelgeren.
const SEAM = ['traincar', 'xraybelt', 'detector', 'cablecab'];
// Unntak fra budsjettet: teksten på tavla må kunne leses, vogna er et helt interiør man går gjennom (bare i én overgang), og man står
// inne i kabinen i taubanen (bare Noclip 91).
const TEXTURE = { departureboard: 2048, cablecab: 2048 };
const TRIANGLES = { traincar: 34000, cablecab: 26000 };
// Klippet ut av én scene (model.json split): lisensen ligger i kildemappen.
const SOURCE = { xray_belt: 'airport_security', security_portal: 'airport_security' };

describe('de nye modellene (3dmodels/, CC BY 4.0)', () => {
  let io;
  beforeAll(async () => {
    await MeshoptDecoder.ready;
    io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  });

  it('er modeller nå (ikke bygget), krediteres slik lisensfilene sier, og står i objektvelgeren', () => {
    for (const id of [...SWAPPED, ...ADDED, ...SEAM]) {
      const def = OBJECTS[id];
      expect(def.build, id).toBeUndefined();
      const license = readFileSync(`3dmodels/${SOURCE[def.file] ?? def.file}/license.txt`, 'utf8');
      for (const value of [def.attribution.title, def.attribution.source, def.attribution.authorUrl]) expect(license, id).toContain(value);
      expect(license, id).toContain('CC-BY-4.0');
      if (SEAM.includes(id)) continue;
      expect(OBJECT_GROUPS.some(([, ids]) => ids.includes(id)), id).toBe(true);
      expect(OBJECT_ICONS[id], id).toBeTruthy();
    }
  });

  it('størrelsen i katalogen er modellens mål ganger scale, innenfor budsjettet', async () => {
    for (const id of [...SWAPPED, ...ADDED, ...SEAM]) {
      const def = OBJECTS[id];
      const file = `models/${def.file}.glb`;
      for (const size of glbBudget(file).textures) expect(Math.max(...size), file).toBeLessThanOrEqual(TEXTURE[id] ?? MODEL_BUDGET.TEXTURE);
      const doc = await io.read(file);
      const b = getBounds(doc.getRoot().listScenes()[0]);
      const across = Math.abs(Math.sin(def.turn ?? 0)) > 0.5;
      // Høyden på vogna måles ulikt med komprimert geometri (hjulene under skinnene): bare bredde og lengde.
      for (const i of id === 'oldmetrocar' ? [0, 2] : [0, 1, 2]) {
        expect(Math.abs((b.max[i] - b.min[i]) * def.scale - def.size[across && i !== 1 ? 2 - i : i]), `${id} akse ${i}`).toBeLessThan(0.02 + def.size[i] * 0.02);
      }
      let triangles = 0;
      for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) triangles += (p.getIndices()?.getCount() ?? 0) / 3;
      expect(triangles, id).toBeLessThan(TRIANGLES[id] ?? MODEL_BUDGET.TRIANGLES);
    }
  });

  it('de nye gjenstandene møbleres inn (flyplassen, kjelleren), og vogna står på perrongene', () => {
    const planned = new Set(Object.values(PLANS).flat().map((p) => p.id));
    expect(planned.has('departureboard')).toBe(true);
    expect(planned.has('metaldetector')).toBe(true);
    let cars = 0;
    for (let seed = 1; seed <= 8 && !cars; seed++) {
      cars += generateLevel({ theme: 'subway', w: 54, h: 40, seed, layout: 'platforms' }).objects.filter((o) => o.id === 'oldmetrocar').length;
    }
    expect(cars).toBeGreaterThan(0);
  }, 60000);
});

describe('dørbladene som modeller (core/door-models.js)', () => {
  it('hver dørstil med modell peker på en modell som finnes, med kreditering', () => {
    for (const [leaf, [id]] of Object.entries(LEAF_MODELS)) {
      const model = doorModelFor({ leaf });
      expect(model.id, leaf).toBe(id);
      expect(existsSync(`models/${model.file}.glb`), leaf).toBe(true);
      expect(readFileSync(`3dmodels/${model.file}/license.txt`, 'utf8')).toContain(DOOR_MODELS[id].attribution.source);
    }
    expect(doorModelFor({ leaf: 'doorLouverWhite' })).toBe(null); // ingen modell: det bygde bladet
    expect(doorModelFor({ leaf: 'doorSteel', model: null })).toBe(null);
    expect(doorModelFor({ leaf: 'doorSteel', tint: '#ff0000' }).tint).toBe('#ff0000');
  });

  it('alle temaene har en dørmodell, og husene i landskapet får ytterdøra', () => {
    for (const id of THEME_IDS) expect(doorModelFor({ ...DEFAULT_DOOR, ...getTheme(id).door }), id).not.toBe(null);
    expect(doorModelFor({ ...DEFAULT_DOOR, ...getTheme('meadow').door }).id).toBe('exterior');
  });

  it('bladet strekkes fra hengslet til den frie kanten, med håndtaket der – også når modellen må speilvendes', () => {
    const prep = { box: new THREE.Box3(new THREE.Vector3(-0.4, 0, -0.03), new THREE.Vector3(0.4, 2, 0.05)), mid: 0.01 };
    const o = [3, 5], u = [0, 1], w = 0.96;
    for (const handle of [1, -1]) {
      const m = leafMatrix(prep, handle, o, u, w, 0.01, 2.07);
      const free = new THREE.Vector3(0.4 * handle, 2, 0.01).applyMatrix4(m); // håndtakssiden, øverst
      const hinge = new THREE.Vector3(-0.4 * handle, 0, 0.01).applyMatrix4(m);
      expect([free.x, free.y, free.z].map((v) => +v.toFixed(6))).toEqual([3, 2.08, 5 + w]);
      expect([hinge.x, hinge.y, hinge.z].map((v) => +v.toFixed(6))).toEqual([3, 0.01, 5]);
      expect(Math.sign(m.determinant())).toBe(handle);
    }
  });

  it('med en modell står også de enveis dørene hver for seg (fixed), så bladet kan byttes; skapdørene er bygget', () => {
    const level = generateLevel({ theme: 'office', w: 40, h: 30, seed: 4 });
    const style = { ...DEFAULT_DOOR, ...getTheme('office').door };
    const out = buildDoors(level, style, null);
    const fixed = out.swing.filter((d) => d.fixed);
    expect(fixed.length).toBeGreaterThan(0);
    for (const d of fixed) expect(d.info.oneSided).toBe(true);
    expect(out.leaf.vertexCount).toBe(0);
    for (const d of out.swing) expect(d.floor).toBeTypeOf('number');
    const plain = buildDoors(level, { ...style, model: null }, null);
    expect(plain.swing.some((d) => d.fixed)).toBe(false);
    expect(plain.leaf.vertexCount).toBeGreaterThan(0);
  }, 30000);
});
