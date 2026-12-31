// Flatene i et rom (world/world-meshes.js) som three.js-meshes med hvert sitt materiale, i steg (world/steps.js).
import * as THREE from 'three';
import { toGeometry } from './materials.js';
import { surfaceChunks } from './chunks.js';

/** Legger flatene i group. defs: world/world-materials.js. Gir { materials, geometries }. */
export function* surfaceSteps(defs, meshes, group) {
  const geometries = [];
  const materials = {};
  for (const [key, make] of Object.entries(defs)) {
    const data = meshes[key];
    if (!data.vertexCount) continue;
    materials[key] = make();
    yield;
    const parts = data.chunks ?? surfaceChunks(data); // delt opp på forhånd i en bakgrunnstråd (world/world-meshes.js presplit)
    const batch = parts.length > 1 ? new THREE.Group() : null;
    if (batch) { batch.name = key; group.add(batch); }
    for (const part of parts) {
      const geometry = toGeometry(part);
      geometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, materials[key]);
      mesh.name = key;
      (batch ?? group).add(mesh);
      yield;
    }
  }
  return { materials, geometries };
}
