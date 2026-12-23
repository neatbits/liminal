// Arkitektonisk innramming på hevede blomsterkasser / plantebed (FINISH.LAWN over lavere gulv):
// overhengende kappstein (sandstein) med hjørneklosser, mørk jord-/barkkant på innsiden av kanten,
// og 3D-gresstuster spredd over gressflaten. Alt samlet i 3 InstancedMesh-er med bakt romlys.
import * as THREE from 'three';
import { TILE, inBounds } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { floorAt } from '../core/heights.js';
import { propTextures } from './prop-textures.js';

const COPING_W = 0.17; // m bredde på kappsteinen
const COPING_H = 0.068; // m tykkelse
const OVERHANG = 0.032; // m utstikk utenfor bedkanten
const SOIL_W = 0.085; // m mørk jordkant innenfor kappsteinen

function hash(a, b, c = 0) {
  let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Enkel 3D-gresstust (tre kryssende strå-blad i en liten vifte). */
function tuftGeometry() {
  const pos = [];
  const norm = [];
  const blades = 3;
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI + 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const hw = 0.022;
    const h = 0.085;
    const lean = 0.025;
    const [x0, z0] = [-ca * hw, -sa * hw];
    const [x1, z1] = [ca * hw, sa * hw];
    const [xt, zt] = [-sa * lean, ca * lean];
    // For- og bakside av hvert strå (DoubleSide brukes ikke nødvendigvis; 2 sider gir myk silhuett).
    pos.push(x0, 0, z0, x1, 0, z1, xt, h, zt);
    norm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  return g;
}

function sampleLight(field, x, y, z) {
  if (!field) return [0.85, 0.85, 0.85];
  const s = field.sample(x, y, z, 0, 1, 0);
  const f = (s[3] + s[4] + s[5] + s[6]) * 0.45;
  return [s[0] + f * field.color[0], s[1] + f * field.color[1], s[2] + f * field.color[2]];
}

/**
 * Bygger kappstein, jordkant og 3D-gresstuster for alle hevede FINISH.LAWN-bed i nivået.
 * @returns {{ group: THREE.Group, dispose(): void }}
 */
export function buildPlanterCurbs(level, field) {
  const group = new THREE.Group();
  group.name = 'planterCurbs';
  if (!level.finish) return { group, dispose() {} };

  const stones = []; // { x, y, z, sx, sz, tint }
  const soils = []; // { x, y, z, sx, sz }
  const tufts = []; // { x, y, z, ry, s, tone }

  const isRaisedEdge = (x, z, y, dx, dz) => {
    const nx = x + dx, nz = z + dz;
    if (!inBounds(level, nx, nz)) return false;
    const ni = nz * level.w + nx;
    if (level.tiles[ni] !== TILE.FLOOR && level.tiles[ni] !== TILE.WATER) return false;
    if (level.finish[ni] === FINISH.LAWN && Math.abs(floorAt(level, nx, nz) - y) < 0.08) return false;
    return y > floorAt(level, nx, nz) + 0.12;
  };

  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) {
      const i = z * level.w + x;
      if (level.tiles[i] !== TILE.FLOOR || level.finish[i] !== FINISH.LAWN) continue;
      const y = floorAt(level, x, z);
      const eN = isRaisedEdge(x, z, y, 0, -1);
      const eS = isRaisedEdge(x, z, y, 0, 1);
      const eW = isRaisedEdge(x, z, y, -1, 0);
      const eE = isRaisedEdge(x, z, y, 1, 0);
      const isBed = eN || eS || eW || eE
        || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => {
          const nx = x + dx, nz = z + dz;
          return inBounds(level, nx, nz) && level.finish[nz * level.w + nx] === FINISH.LAWN && y > 0.12;
        });
      if (!isBed) continue;

      const shift = COPING_W / 2 - OVERHANG;
      const soilShift = COPING_W - OVERHANG + SOIL_W / 2;
      const stoneY = y + COPING_H / 2 - 0.008;
      const soilY = y + 0.006;

      // Kappstein langs hver eksponert ytterkant (litt kortere ved hjørner så hjørneklossen ikke z-fighter).
      const addRun = (cx, cz, sx, sz, seed) => {
        const tint = 0.94 + hash(x, z, seed) * 0.12;
        stones.push({ x: cx, y: stoneY, z: cz, sx, sz, tint });
      };
      if (eN) {
        addRun(x + 0.5, z + shift, 0.992, COPING_W, 1);
        soils.push({ x: x + 0.5, y: soilY, z: z + soilShift, sx: 0.98, sz: SOIL_W });
      }
      if (eS) {
        addRun(x + 0.5, z + 1 - shift, 0.992, COPING_W, 2);
        soils.push({ x: x + 0.5, y: soilY, z: z + 1 - soilShift, sx: 0.98, sz: SOIL_W });
      }
      if (eW) {
        const z0 = eN ? COPING_W - OVERHANG : 0;
        const z1 = eS ? 1 - (COPING_W - OVERHANG) : 1;
        if (z1 > z0 + 0.05) {
          addRun(x + shift, z + (z0 + z1) / 2, COPING_W, z1 - z0 - 0.006, 3);
          soils.push({ x: x + soilShift, y: soilY, z: z + (z0 + z1) / 2, sx: SOIL_W, sz: Math.max(0.05, z1 - z0 - 0.04) });
        }
      }
      if (eE) {
        const z0 = eN ? COPING_W - OVERHANG : 0;
        const z1 = eS ? 1 - (COPING_W - OVERHANG) : 1;
        if (z1 > z0 + 0.05) {
          addRun(x + 1 - shift, z + (z0 + z1) / 2, COPING_W, z1 - z0 - 0.006, 4);
          soils.push({ x: x + 1 - soilShift, y: soilY, z: z + (z0 + z1) / 2, sx: SOIL_W, sz: Math.max(0.05, z1 - z0 - 0.04) });
        }
      }

      // 3D-gresstuster spredd naturlig på innsiden av plantebedet.
      const minX = eW ? 0.24 : 0.08, maxX = eE ? 0.76 : 0.92;
      const minZ = eN ? 0.24 : 0.08, maxZ = eS ? 0.76 : 0.92;
      for (let k = 0; k < 10; k++) {
        const tx = x + minX + hash(x, z, 100 + k) * (maxX - minX);
        const tz = z + minZ + hash(x, z, 200 + k) * (maxZ - minZ);
        tufts.push({
          x: tx,
          y: y + 0.002,
          z: tz,
          ry: hash(x, z, 300 + k) * Math.PI * 2,
          s: 0.65 + hash(x, z, 400 + k) * 0.75,
          tone: 0.78 + hash(x, z, 500 + k) * 0.38,
        });
      }
    }
  }

  if (!stones.length) return { group, dispose() {} };

  const disposables = [];
  const sandstone = typeof document !== 'undefined' ? propTextures().sandstone : null;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const col = new THREE.Color();

  // 1. Kappstein i lys sandstein / travertin.
  const stoneGeo = new THREE.BoxGeometry(1, COPING_H, 1);
  const stoneMat = new THREE.MeshBasicMaterial({ map: sandstone, color: 0xe6dfd0 });
  const stoneMesh = new THREE.InstancedMesh(stoneGeo, stoneMat, stones.length);
  stones.forEach((s, idx) => {
    m.compose(pos.set(s.x, s.y, s.z), q.identity(), sc.set(s.sx, 1, s.sz));
    stoneMesh.setMatrixAt(idx, m);
    const L = sampleLight(field, s.x, s.y + 0.05, s.z);
    stoneMesh.setColorAt(idx, col.setRGB(L[0] * s.tint, L[1] * s.tint, L[2] * s.tint));
  });
  stoneMesh.instanceMatrix.needsUpdate = true;
  stoneMesh.instanceColor.needsUpdate = true;
  group.add(stoneMesh);
  disposables.push(stoneGeo, stoneMat);

  // 2. Mørk bark-/jordkant på innsiden av kappsteinen.
  if (soils.length) {
    const soilGeo = new THREE.BoxGeometry(1, 0.014, 1);
    const soilMat = new THREE.MeshBasicMaterial({ color: 0x3a2d20 });
    const soilMesh = new THREE.InstancedMesh(soilGeo, soilMat, soils.length);
    soils.forEach((s, idx) => {
      m.compose(pos.set(s.x, s.y, s.z), q.identity(), sc.set(s.sx, 1, s.sz));
      soilMesh.setMatrixAt(idx, m);
      const L = sampleLight(field, s.x, s.y + 0.04, s.z);
      soilMesh.setColorAt(idx, col.setRGB(L[0], L[1], L[2]));
    });
    soilMesh.instanceMatrix.needsUpdate = true;
    soilMesh.instanceColor.needsUpdate = true;
    group.add(soilMesh);
    disposables.push(soilGeo, soilMat);
  }

  // 3. 3D-gresstuster over plantebedet.
  if (tufts.length) {
    const tGeo = tuftGeometry();
    const tMat = new THREE.MeshBasicMaterial({ color: 0x5c7538, side: THREE.DoubleSide });
    const tMesh = new THREE.InstancedMesh(tGeo, tMat, tufts.length);
    const axisY = new THREE.Vector3(0, 1, 0);
    tufts.forEach((t, idx) => {
      q.setFromAxisAngle(axisY, t.ry);
      m.compose(pos.set(t.x, t.y, t.z), q, sc.set(t.s, t.s, t.s));
      tMesh.setMatrixAt(idx, m);
      const L = sampleLight(field, t.x, t.y + 0.05, t.z);
      tMesh.setColorAt(idx, col.setRGB(L[0] * t.tone, L[1] * t.tone, L[2] * t.tone));
    });
    tMesh.instanceMatrix.needsUpdate = true;
    tMesh.instanceColor.needsUpdate = true;
    group.add(tMesh);
    disposables.push(tGeo, tMat);
  }

  return {
    group,
    dispose() {
      for (const d of disposables) d.dispose();
      for (const ch of group.children) ch.dispose?.();
    },
  };
}
