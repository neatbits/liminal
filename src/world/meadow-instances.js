// Hjelpere for gresset og blomstene i landskapet (world/meadow-grass.js, world/meadow-flowers.js) og bakken i engen
// (world/materials.js, USE_MEADOW): flekkene som tekstur, kart som flyttallsteksturer og instanser spredt i en rute.
import * as THREE from 'three';
import { patchNoise, PATCH_SIZE } from './meadow-patches.js';
import { mulberry32 } from '../core/rng.js';

let patchTexture = null;
/** Flekkene i engen (world/meadow-patches.js): én delt tekstur, laget første gang og aldri frigjort (16 kB). */
export function meadowPatchTexture() {
  if (patchTexture) return patchTexture;
  patchTexture = new THREE.DataTexture(patchNoise(), PATCH_SIZE, PATCH_SIZE, THREE.RGBAFormat);
  patchTexture.wrapS = patchTexture.wrapT = THREE.RepeatWrapping;
  patchTexture.magFilter = THREE.LinearFilter;
  patchTexture.minFilter = THREE.LinearMipmapLinearFilter;
  patchTexture.generateMipmaps = true;
  patchTexture.needsUpdate = true;
  return patchTexture;
}

/** RGBA-flyttall (world/meadow-cover.js) som halv presisjon: kan filtreres lineært på alle WebGL2-kort. */
export function floatTexture(data, w, h) {
  const half = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) half[i] = THREE.DataUtils.toHalfFloat(data[i]);
  const t = new THREE.DataTexture(half, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

const spread = new Map(); // antall, rute og frø → tallene: like for alle landskap med samme tetthet, og 10 ms å lage

function spreadOf(count, tile, seed) {
  const key = `${count}|${tile}|${seed}`;
  if (spread.has(key)) return spread.get(key);
  const rand = mulberry32(seed);
  const offset = new Float32Array(count * 2);
  const r = new Float32Array(count * 4);
  for (let k = 0; k < count; k++) {
    offset[k * 2] = rand() * tile;
    offset[k * 2 + 1] = rand() * tile;
    for (let c = 0; c < 4; c++) r[k * 4 + c] = rand();
  }
  if (spread.size >= 6) spread.delete(spread.keys().next().value);
  spread.set(key, { offset, r });
  return spread.get(key);
}

/** Instanser jevnt fordelt i ruten (tile × tile m): aOffset og fire tilfeldige tall (aRand). */
export function scatter(geometry, count, tile, seed) {
  const { offset, r } = spreadOf(count, tile, seed);
  const g = new THREE.InstancedBufferGeometry().copy(geometry);
  g.instanceCount = count;
  g.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offset, 2));
  g.setAttribute('aRand', new THREE.InstancedBufferAttribute(r, 4));
  geometry.dispose();
  return g;
}
