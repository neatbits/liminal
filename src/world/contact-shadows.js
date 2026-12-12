import * as THREE from 'three';
import { SHADOW_KINDS, shadowAlpha, contactShadowPlan } from '../core/contact-shadows.js';
import { TILE, getTile } from '../core/level.js';
import { pillarInfo } from '../core/pillars.js';
import { waterCell } from '../core/pillar-water.js';
import { floorAt } from '../core/heights.js';
import { onTerrain, terrainAt } from '../core/terrain.js';

// One small shared atlas for solid bases, round pots and furniture legs.
let atlas;
function shadowAtlas() {
  if (atlas) return atlas;
  const size = 64,
    data = new Uint8Array(size * size * SHADOW_KINDS.length * 4);
  SHADOW_KINDS.forEach((kind, row) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = ((row * size + y) * size + x) * 4;
        data[i + 3] = Math.round(
          shadowAlpha(kind, ((x + 0.5) / size) * 2 - 1, ((y + 0.5) / size) * 2 - 1) * 255,
        );
      }
  });
  atlas = new THREE.DataTexture(data, size, size * SHADOW_KINDS.length);
  atlas.magFilter = THREE.LinearFilter;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.needsUpdate = true;
  return atlas;
}

export function contactShadows(level, poseOf, owned) {
  const material = new THREE.MeshBasicMaterial({
    map: shadowAtlas(),
    transparent: true,
    depthWrite: false,
    color: 0x000000,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  owned.push(material);
  return o => {
    const plan = contactShadowPlan(level, o, poseOf);
    if (!plan) return null;
    const { x, z, y, box, patches, kind } = plan,
      pos = [],
      uv = [],
      indices = [];
    const row = SHADOW_KINDS.indexOf(kind);
    // I landskapet følger skyggen bakken (core/terrain.js) – flat ville skråningen stukket gjennom den og flimret. Bare for det som
    // står på bakken, ikke oppå noe.
    const ground = (px, pz) => {
      if (!onTerrain(level, Math.floor(px), Math.floor(pz))) return y;
      const g = terrainAt(level, px, pz);
      return Math.abs(g - y) < 0.3 ? g : y;
    };
    for (const [x0, z0, x1, z1] of patches) {
      const base = pos.length / 3;
      for (const [px, pz] of [
        [x0, z0],
        [x0, z1],
        [x1, z1],
        [x1, z0],
      ]) {
        pos.push(px - x, ground(px, pz) - y, pz - z);
        uv.push((px - box[0]) / (box[2] - box[0]), (row + (pz - box[1]) / (box[3] - box[1])) / 3);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    owned.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'contactShadow';
    mesh.position.set(x, y + 0.004, z);
    return mesh;
  };
}

/** Samlet myk kontaktskygge rundt foten av alle tørre søyler i rommet (ett tegnekall for hele bygget). */
export function buildPillarShadows(level) {
  const pos = [], uv = [], indices = [];
  const pad = 0.34;
  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) {
      if (getTile(level, x, z) !== TILE.PILLAR || waterCell(level, x, z)) continue;
      const p = pillarInfo(level, x, z);
      const fy = floorAt(level, x, z);
      const row = SHADOW_KINDS.indexOf(p.round ? 'round' : 'solid');
      const r = p.radius + pad;
      const [bx0, bz0, bx1, bz1] = [p.x - r, p.z - r, p.x + r, p.z + r];
      for (let cz = Math.floor(bz0); cz <= Math.floor(bz1); cz++) {
        for (let cx = Math.floor(bx0); cx <= Math.floor(bx1); cx++) {
          const t = getTile(level, cx, cz);
          if (t !== TILE.FLOOR && t !== TILE.PILLAR && t !== TILE.DOOR) continue;
          if (waterCell(level, cx, cz) || Math.abs(floorAt(level, cx, cz) - fy) > 0.02) continue;
          const [x0, z0, x1, z1] = [Math.max(bx0, cx), Math.max(bz0, cz), Math.min(bx1, cx + 1), Math.min(bz1, cz + 1)];
          if (x1 - x0 < 1e-4 || z1 - z0 < 1e-4) continue;
          const base = pos.length / 3;
          for (const [px, pz] of [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]) {
            pos.push(px, fy + 0.005, pz);
            uv.push((px - bx0) / (bx1 - bx0), (row + (pz - bz0) / (bz1 - bz0)) / SHADOW_KINDS.length);
          }
          indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
    }
  }
  if (!indices.length) return { mesh: null, dispose() {} };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({
    map: shadowAtlas(), transparent: true, opacity: 0.62, depthWrite: false, color: 0x000000,
    polygonOffset: true, polygonOffsetFactor: -1,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'pillarShadows';
  return { mesh, dispose() { geometry.dispose(); material.dispose(); } };
}
