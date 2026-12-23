// Lasting av de ferdige modellene (models/*.glb, npm run models): hver fil lastes én gang og gjøres om til deler
// [{ geometry, map, arm, color, … }], sentrert midt på i x/z med bunnen i y = 0. Delt mellom gjenstandene (world/objects.js),
// dørbladene (world/door-models.js) og bilene utenfor (world/parked-cars.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// Konverterte modeller (npm run models) – Vite gir hver fil en URL med hash.
export const MODEL_URLS = Object.fromEntries(
  Object.entries(import.meta.glob('../../models/*.glb', { query: '?url', import: 'default', eager: true })).map(([path, url]) => [
    path.split('/').pop().replace('.glb', ''),
    url,
  ]),
);

export const modelLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();

/** Attributt som Float32 (modellene er kvantiserte/normaliserte etter komprimeringen). */
function toFloat(attr, size) {
  const out = new Float32Array(attr.count * size);
  for (let i = 0; i < attr.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = attr.getComponent(i, k);
  return new THREE.BufferAttribute(out, size);
}

/**
 * Midt på i x/z og bunnen i y = 0 (deler som stikker utenfor fotavtrykket, overhang, teller ikke). Er alt overhang
 * (baneoppmerkingen, props-court.js), blir gjenstanden liggende slik den er bygget.
 */
export function center(parts) {
  const box = new THREE.Box3();
  for (const p of parts) {
    if (p.overhang) continue;
    p.geometry.computeBoundingBox();
    box.union(p.geometry.boundingBox);
  }
  if (box.isEmpty()) return parts;
  const c = box.getCenter(new THREE.Vector3());
  for (const p of parts) p.geometry.translate(-c.x, -box.min.y, -c.z);
  return parts;
}

/** Laster og forbereder en modell: [{ geometry, map, arm, color }], sentrert (dreid `turn` om y, forsiden mot +z). */
export function loadModel(file, turn = 0) {
  const key = `${file}:${turn}`;
  if (!cache.has(key)) {
    const url = MODEL_URLS[file];
    const promise = url
      ? modelLoader.loadAsync(url).then((gltf) => {
          gltf.scene.updateMatrixWorld(true);
          const parts = [];
          gltf.scene.traverse((m) => {
            if (!m.isMesh) return;
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', toFloat(m.geometry.attributes.position, 3));
            if (m.geometry.attributes.uv) g.setAttribute('uv', toFloat(m.geometry.attributes.uv, 2));
            if (m.geometry.index) g.setIndex(m.geometry.index);
            // Noen modeller (med «unlit»-materialer) har ingen normaler: regn dem ut.
            if (m.geometry.attributes.normal) g.setAttribute('normal', toFloat(m.geometry.attributes.normal, 3));
            else g.computeVertexNormals();
            g.applyMatrix4(m.matrixWorld);
            if (turn) g.rotateY(turn); // forsiden mot +z
            const mat = m.material;
            const glass = mat.transparent && !mat.alphaTest && (mat.opacity ?? 1) < 0.95 ? mat.opacity : 0;
            const texAlpha = file === 'car_2' && mat.transparent && !!mat.map;
            const slide = m.name.startsWith('SlideDoor_L') ? -1 : m.name.startsWith('SlideDoor_R') ? 1 : 0;
            parts.push({
              materialName: mat.name,
              geometry: g,
              map: mat.map ?? null,
              arm: mat.metalnessMap ?? mat.roughnessMap ?? null,
              color: mat.color ?? new THREE.Color(1, 1, 1),
              alphaTest: mat.alphaTest ?? 0,
              side: mat.side ?? THREE.FrontSide,
              ...(glass ? { glass } : {}),
              ...(texAlpha ? { texAlpha: true } : {}),
              ...(slide ? { slide } : {}),
            });
          });
          return center(parts);
        })
      : Promise.reject(new Error(`Missing model file: ${file}.glb (run npm run models)`));
    cache.set(key, promise);
  }
  return cache.get(key);
}
