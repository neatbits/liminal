// Dørbladene som ferdige modeller (core/door-models.js): når modellen er lastet, byttes det bygde bladet (med beslag) i hver dør
// ut med modellen, strukket til bladets mål (bredde, høyde) og med lyset bakt der døra står. Karmen er fortsatt spillets egen.
// Til det er lastet, vises det bygde bladet – og det står igjen om modellen mangler. Veggdørene (walldoor) får samme modell.
import * as THREE from 'three';
import { getTheme } from '../core/themes.js';
import { DOOR_HEIGHT } from '../core/level.js';
import { doorModelFor } from '../core/door-models.js';
import { leafPose } from '../core/doors.js';
import { loadModel } from './model-load.js';
import { mergeParts } from './object-parts.js';
import { bakeLightSliced } from './object-light.js';
import { objectMaterial } from './object-material.js';
import { DEFAULT_DOOR } from './world-meshes.js';

const IDENTITY = new THREE.Matrix4();
const LIFT = 0.01; // bladet går fra 1 cm over gulvet (som det bygde, world/doors.js)
const HEIGHT = DOOR_HEIGHT - 0.015 - LIFT;

/** Modellen og fargen for et temas dørstil, eller null. */
export function doorModelOf(level) {
  return doorModelFor({ ...DEFAULT_DOOR, ...getTheme(level.theme).door });
}

/** Midtplanet i bladet: snittet av de store flatene foran og bak (vektet med areal), ikke håndtakene som stikker ut. */
function leafMid(parts) {
  let sum = 0, area = 0;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const n = new THREE.Vector3();
  for (const { geometry: g } of parts) {
    const pos = g.attributes.position;
    const count = g.index ? g.index.count : pos.count;
    for (let k = 0; k < count; k += 3) {
      const at = (j) => (g.index ? g.index.getX(k + j) : k + j);
      a.fromBufferAttribute(pos, at(0)); b.fromBufferAttribute(pos, at(1)); c.fromBufferAttribute(pos, at(2));
      n.crossVectors(b.clone().sub(a), c.clone().sub(a));
      const s = n.length() / 2;
      if (s === 0 || Math.abs(n.z) / (2 * s) < 0.9) continue;
      sum += ((a.z + b.z + c.z) / 3) * s;
      area += s;
    }
  }
  return area ? sum / area : 0;
}

/** Modellens deler med mål: { parts, box, mid }. Delt mellom alle dørene i alle verdener. */
const prepared = new Map();
function prepare(file) {
  if (!prepared.has(file)) {
    prepared.set(file, loadModel(file).then((raw) => {
      const parts = mergeParts(raw);
      const box = new THREE.Box3();
      for (const p of parts) { p.geometry.computeBoundingBox(); box.union(p.geometry.boundingBox); }
      return { parts, box, mid: leafMid(parts) };
    }));
  }
  return prepared.get(file);
}

/** Speilvendt (negativ determinant): trekantene snus, ellers vender forsiden innover. */
function flipWinding(g) {
  if (g.index) {
    const idx = g.index.array;
    for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
    g.index.needsUpdate = true;
    return;
  }
  for (const attr of Object.values(g.attributes)) {
    const s = attr.itemSize, arr = attr.array;
    for (let k = 0; k < attr.count; k += 3) {
      for (let i = 0; i < s; i++) [arr[(k + 1) * s + i], arr[(k + 2) * s + i]] = [arr[(k + 2) * s + i], arr[(k + 1) * s + i]];
    }
    attr.needsUpdate = true;
  }
}

/**
 * Matrisen fra modellen til et blad: x i modellen langs `u` (fra hengselsiden til håndtaket, speilvendt når håndtaket sitter
 * på −x), høyden fra y0, tykkelsen langs `t` med bladets midtplan i `o`. Bredde og høyde strekkes, tykkelsen følger høyden.
 */
export function leafMatrix({ box, mid }, handle, o, u, w, y0, height) {
  const sx = (w / (box.max.x - box.min.x)) * (handle < 0 ? -1 : 1);
  const sy = height / (box.max.y - box.min.y);
  const t = [-u[1], u[0]];
  const cx = (box.min.x + box.max.x) / 2;
  const m = new THREE.Matrix4().set(
    u[0] * sx, 0, t[0] * sy, 0,
    0, sy, 0, 0,
    u[1] * sx, 0, t[1] * sy, 0,
    0, 0, 0, 1,
  );
  const shift = new THREE.Matrix4().makeTranslation(-cx, -box.min.y, -mid);
  const place = new THREE.Matrix4().makeTranslation(o[0] + u[0] * w / 2, y0, o[1] + u[1] * w / 2);
  return place.multiply(m).multiply(shift);
}

/** Delene i en ny stilling (klonet), med fargen fra dørstilen. */
function placed(model, prep, matrix) {
  const tint = model.tint ? new THREE.Color(model.tint) : null;
  return prep.parts.map((p) => {
    const geometry = p.geometry.clone().applyMatrix4(matrix);
    if (matrix.determinant() < 0) flipWinding(geometry);
    return { ...p, geometry, color: tint ? p.color.clone().multiply(tint) : p.color };
  });
}

/**
 * Bladet til en veggdør (walldoor, core/objects.js `doorLeaf: [bredde, høyde, z]`): temaets modell, sentrert i x med håndtaket
 * mot +x, fra gulvet. Delene er `overhang`, så karmen alene bestemmer midten (world/model-load.js center).
 */
const leaves = new Map();
export function doorLeafParts(level, [w, h, z]) {
  const model = doorModelOf(level) ?? doorModelFor({ leaf: 'doorFlatCream' });
  const key = `${model.file}:${model.tint}:${w}:${h}:${z}`;
  if (!leaves.has(key)) {
    leaves.set(key, prepare(model.file).then((prep) => {
      const matrix = leafMatrix(prep, model.handle, [-w / 2, z], [1, 0], w, 0, h);
      return placed(model, prep, matrix).map((p) => ({ ...p, overhang: true }));
    }).catch(() => []));
  }
  return leaves.get(key);
}

/**
 * Bytter bladene i dørene (world/swing-doors.js) ut med temaets modell. @returns {{ ready, dispose() }}
 */
export function dressDoors(level, doors, field, shared) {
  const model = doorModelOf(level);
  const owned = [];
  let disposed = false;
  const alive = () => !disposed;
  const ready = !model || !doors.count ? Promise.resolve() : prepare(model.file).then(async (prep) => {
    const materials = new Map();
    const materialFor = (p) => {
      const key = `${p.materialName}:${p.color.getHexString()}:${p.map?.uuid}`;
      if (!materials.has(key)) {
        const m = objectMaterial(p, shared);
        materials.set(key, m);
        owned.push(m);
      }
      return materials.get(key);
    };
    for (const d of doors.list()) {
      if (disposed) return;
      const { o, u, w } = leafPose(d.info);
      const matrix = leafMatrix(prep, model.handle, o, u, w, d.floor + LIFT, HEIGHT);
      const meshes = [];
      for (const p of placed(model, prep, matrix)) {
        const geometry = await bakeLightSliced(p.geometry, IDENTITY, field, false, alive);
        p.geometry.dispose();
        if (!geometry) return;
        geometry.translate(-d.hinge[0], 0, -d.hinge[1]);
        owned.push(geometry);
        meshes.push(new THREE.Mesh(geometry, materialFor(p)));
      }
      if (disposed) return;
      for (const child of d.pivot.children) { // det bygde bladet og beslagene
        child.visible = false;
        child.userData.replaced = true;
      }
      d.pivot.add(...meshes);
    }
    await doors.batch(alive);
  }).catch((err) => console.warn(err));
  return {
    ready,
    dispose() {
      disposed = true;
      for (const x of owned) x.dispose();
    },
  };
}
