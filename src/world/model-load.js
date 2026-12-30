// Lasting av de ferdige modellene (models/*.glb, npm run models): hver fil lastes én gang og gjøres om til deler
// [{ geometry, map, arm, color, … }], sentrert midt på i x/z med bunnen i y = 0. Delt mellom gjenstandene (world/objects.js),
// dørbladene (world/door-models.js) og bilene utenfor (world/parked-cars.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { inBudget, isBoosted } from './frame-budget.js';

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

function extractMesh(m, file, turn) {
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
  const washPart = file === 'car_wash'
    ? ({ Object_26: 'left', Object_28: 'left', Object_30: 'right', Object_32: 'right', Object_34: 'crown', Object_36: 'crown' }[m.name] ?? '')
    : '';
  return {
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
    ...(washPart ? { washPart } : {}),
  };
}

/** Pakker ut delene i en GLB litt om gangen i tidsbudsjettet, så store modeller ikke lager ett langt bilde. */
function extractModelSliced(gltf, file, turn) {
  gltf.scene.updateMatrixWorld(true);
  const meshes = [];
  gltf.scene.traverse((m) => { if (m.isMesh) meshes.push(m); });
  const parts = [];
  let idx = 0;
  return new Promise((resolve) => {
    inBudget((ms) => {
      const end = performance.now() + ms;
      while (idx < meshes.length) {
        parts.push(extractMesh(meshes[idx++], file, turn));
        if (idx < meshes.length && performance.now() >= end) return false;
      }
      resolve(center(parts));
      return true;
    });
  });
}

const nextFrame = () => (typeof requestAnimationFrame === 'function' && !isBoosted()
  ? new Promise((r) => requestAnimationFrame(r))
  : Promise.resolve());

let parseQueue = Promise.resolve();
/** Kjører GLTFLoader.parse (Meshopt + Blob/createObjectURL) én modell per bilde mens man går, så 15 GLB-er fra SSD ikke brenner av i samme bilde. */
function parsePaced(buffer) {
  const job = parseQueue.then(async () => {
    await nextFrame();
    return new Promise((resolve, reject) => modelLoader.parse(buffer, '', resolve, reject));
  });
  parseQueue = job.catch(() => {});
  return job;
}

/** Laster og forbereder en modell: [{ geometry, map, arm, color }], sentrert (dreid `turn` om y, forsiden mot +z). */
export function loadModel(file, turn = 0) {
  const key = `${file}:${turn}`;
  if (!cache.has(key)) {
    const url = MODEL_URLS[file];
    const promise = url
      ? fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status} for ${file}.glb`))))
        .then((buf) => parsePaced(buf))
        .then((gltf) => extractModelSliced(gltf, file, turn))
      : Promise.reject(new Error(`Missing model file: ${file}.glb (run npm run models)`));
    cache.set(key, promise);
  }
  return cache.get(key);
}
