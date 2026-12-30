// Ekte GLB-trær rundt «Home & Home» (world/store-neighborhood.js): bruker loadModel (model-load.js)
// på furumodellene (snowy_pine_1..3, omfarget til grønne sommerfuruer) og løvtreet (potted_tree_01 uten potte),
// og tegner alle trærne i nabolaget som InstancedMesh med sol- og tåkeshader (ext-material.js).
import * as THREE from 'three';
import { loadModel } from './model-load.js';
import { createExtMaterial } from './ext-material.js';

const PINE_FILES = ['snowy_pine_1', 'snowy_pine_2', 'snowy_pine_3'];
let cached = null;

/** Konverterer kalde, lyse snøpiksler i furuteksturen til frisk sommergrønn barnålfarge (beholder bark og skygger). */
function summerPineTexture(map) {
  if (!map?.image || typeof document === 'undefined') return map;
  const img = map.image;
  const w = img.width || img.naturalWidth || 256;
  const h = img.height || img.naturalHeight || 256;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max > 0 ? (max - min) / max : 0;
    const lum = (r + g + b) / 3;
    if (lum > 118 && sat < 0.24) {
      const k = 0.55 + 0.45 * ((lum - 118) / 137);
      d[i] = Math.round(44 * k);
      d[i + 1] = Math.round(88 * k);
      d[i + 2] = Math.round(46 * k);
    } else if (g >= r && lum > 70 && sat < 0.35) {
      d[i] = Math.round(r * 0.58);
      d[i + 1] = Math.round(Math.min(255, g * 0.86));
      d[i + 2] = Math.round(b * 0.52);
    }
  }
  ctx.putImageData(data, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = map.flipY;
  tex.wrapS = map.wrapS;
  tex.wrapT = map.wrapT;
  tex.anisotropy = 4;
  return tex;
}

/** Skalerer og sentrerer Float32-deler fra loadModel til ønsket høyde med rot ved y = 0. */
function buildTemplate(parts, { skipMat = null, targetH = 9.0, deSnow = false } = {}) {
  const kept = parts.filter((p) => !(skipMat && skipMat.test(p.materialName ?? '')));
  if (!kept.length) return [];
  const box = new THREE.Box3();
  const cloned = kept.map((p) => {
    const geo = p.geometry.clone();
    geo.computeBoundingBox();
    box.union(geo.boundingBox);
    return { p, geo };
  });
  const size = box.getSize(new THREE.Vector3());
  const cx = (box.min.x + box.max.x) * 0.5, cz = (box.min.z + box.max.z) * 0.5;
  const s = targetH / Math.max(0.1, size.y);
  return cloned.map(({ p, geo }) => {
    geo.translate(-cx, -box.min.y, -cz);
    geo.scale(s, s, s);
    const map = deSnow ? summerPineTexture(p.map) : p.map;
    const isLeaf = /leaf|leaves/i.test(p.materialName ?? '');
    const alphaTest = p.alphaTest > 0 || isLeaf ? 0.42 : 0;
    const color = p.color ? `#${p.color.getHexString()}` : '#ffffff';
    return { geo, map, alphaTest, color, doubleSide: alphaTest > 0 || p.side === THREE.DoubleSide };
  });
}

function loadTreeTemplates() {
  if (typeof document === 'undefined') return Promise.resolve(null);
  cached ??= Promise.all([
    ...PINE_FILES.map((f, idx) => loadModel(f).then((parts) => buildTemplate(parts, { targetH: [8.8, 12.2, 9.6][idx], deSnow: true }))),
    loadModel('potted_tree_01').then((parts) => buildTemplate(parts, { skipMat: /pot|dirt/i, targetH: 8.6 })),
  ]).catch(() => null);
  return cached;
}

/**
 * Laster GLB-trærne (3 sommerfuruer + løvtre) og fyller `parent` med InstancedMesh på `spots`.
 * Hver spot: [x, y, z, scale, kind (0..2 = furu, 3 = løvtre), yaw].
 */
export function populateStoreTrees(parent, spots, { golden = false } = {}) {
  const owned = [];
  let alive = true;
  const ready = loadTreeTemplates().then((templates) => {
    if (!alive || !templates) return;
    const buckets = templates.map(() => []);
    for (const sp of spots) buckets[sp[4] % templates.length].push(sp);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    templates.forEach((parts, k) => {
      const list = buckets[k];
      if (!list.length || !parts.length) return;
      for (const part of parts) {
        const mat = createExtMaterial({
          map: part.map,
          color: part.color,
          alphaTest: part.alphaTest,
          side: part.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
          golden,
        });
        owned.push(mat);
        const inst = new THREE.InstancedMesh(part.geo, mat, list.length);
        list.forEach(([tx, ty, tz, scale, , yaw], i) => {
          q.setFromAxisAngle(up, yaw);
          m4.compose(p.set(tx, ty - 0.15, tz), q, sc.setScalar(scale));
          inst.setMatrixAt(i, m4);
        });
        inst.instanceMatrix.needsUpdate = true;
        inst.frustumCulled = false; // instansene ligger spredt rundt hele nabolaget (±150 m)
        inst.userData.noClip = true;
        parent.add(inst);
      }
    });
  });
  return {
    ready,
    dispose() {
      alive = false;
      for (const d of owned) d.dispose();
    },
  };
}
