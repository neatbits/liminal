// Faste gjenstander tegnes samlet: deler med samme materiale innenfor en 16 × 16 m-gruppe slås
// sammen til én mesh, så like møbler deler tegnekall. Lyset er allerede bakt per vertex, så
// ingenting endres i utseendet. (32 m-grupper ga knapt færre kall, men 10 % flere trekanter.)
//
// De opprinnelige meshene blir liggende skjult i gjenstandsgruppene (`items`), med geometri som
// peker inn i den samlede (i forelderens koordinater, uten egen kopi) og en matrise som opphever
// gjenstandens. Grenser, materialer og antall deler kan dermed fortsatt leses per gjenstand.
// Bare faste gjenstander kan slås sammen slik: det som flyttes (flyter, snurrer) må holdes utenfor, og det som av og til flyttes
// (fysikk, dører) samles i world/rest-batches.js.
import * as THREE from 'three';
import { SURFACE_CHUNK } from './chunks.js';
import { inBudget } from './frame-budget.js';

/**
 * @param meshes faste meshes, alle under `parent`
 * @param parent gruppen de samlede meshene legges i
 * @param orderFree materialer der tegnerekkefølgen ikke betyr noe (gjennomsiktige ellers holdes utenfor)
 * @returns {THREE.Mesh[]} de samlede meshene
 */
export function batchMeshes(meshes, parent, options) {
  return batchJobs(meshes, parent, options).map((merge) => merge());
}

/** Som batchMeshes, men som en liste med sammenslåinger som kan gjøres én om gangen (hver gir den samlede meshen). */
export function batchJobs(meshes, parent, options) {
  return groupMeshes(meshes, parent, options).map((list) => () => merge(list, parent));
}

/** Gjør sammenslåingene (batchJobs, rest-batches.js) litt om gangen i tidsbudsjettet: alt på én gang ga et bilde på 150 ms. */
export function runJobs(jobs, alive, done) {
  return inBudget((ms) => {
    const end = performance.now() + ms;
    while (jobs.length && performance.now() < end) done(jobs.shift()());
    return !jobs.length;
  }, alive);
}

const MAX_BATCH_VERTS = 45000; // deler store møbelgrupper (f.eks. 15 bokhyller) så hver merge holder seg innenfor 6 ms-budsjettet

/** Gruppene som kan slås sammen: [[{ mesh, matrix (plasseringen i parent) }, …], …], hver med minst to. */
export function groupMeshes(meshes, parent, { orderFree = [], size = SURFACE_CHUNK } = {}) {
  parent.updateMatrixWorld(true);
  const toParent = parent.matrixWorld.clone().invert();
  const groups = new Map();
  for (const mesh of meshes) {
    if (!mesh.isMesh) continue; // viserne på en klokke ligger i en egen gruppe (world/live-clocks.js)
    const { geometry: g, material: m } = mesh;
    if (Array.isArray(m) || (m.transparent && !orderFree.includes(m)) || !g.index) continue;
    const names = Object.keys(g.attributes).sort();
    if (names.some((n) => !(g.attributes[n].array instanceof Float32Array) || g.attributes[n].isInterleavedBufferAttribute)) continue;
    const matrix = new THREE.Matrix4().multiplyMatrices(toParent, mesh.matrixWorld);
    const [x, z] = [matrix.elements[12], matrix.elements[14]];
    const key = `${m.uuid}|${Math.floor(x / size)},${Math.floor(z / size)}|${names.join()}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ mesh, matrix });
  }
  const out = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    let chunk = [], verts = 0;
    for (const entry of list) {
      const vc = entry.mesh.geometry.attributes.position.count;
      if (chunk.length >= 2 && verts + vc > MAX_BATCH_VERTS) { out.push(chunk); chunk = []; verts = 0; }
      chunk.push(entry); verts += vc;
    }
    if (chunk.length >= 2) out.push(chunk);
  }
  return out;
}

/** Punktene med plasseringen e (Matrix4), rett i arrayet: hundretusener av hjørner i et langt bilde ellers. */
function transform(a, base, count, e) {
  for (let i = base * 3, end = i + count * 3; i < end; i += 3) {
    const x = a[i], y = a[i + 1], z = a[i + 2];
    a[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
    a[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    a[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
}

/** Normalene med normalmatrisen e (Matrix3), i lengde 1. */
function turn(a, base, count, e) {
  for (let i = base * 3, end = i + count * 3; i < end; i += 3) {
    const x = a[i], y = a[i + 1], z = a[i + 2];
    const nx = e[0] * x + e[3] * y + e[6] * z, ny = e[1] * x + e[4] * y + e[7] * z, nz = e[2] * x + e[5] * y + e[8] * z;
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    a[i] = nx / l; a[i + 1] = ny / l; a[i + 2] = nz / l;
  }
}

/** Den samlede meshen (lagt i parent) og ranges: [første hjørne, antall, første indeks, antall] per mesh. Kildene er urørt. */
export function joinMeshes(list, parent) {
  const first = list[0].mesh.geometry;
  const names = Object.keys(first.attributes);
  let vertices = 0, indices = 0;
  for (const { mesh } of list) {
    vertices += mesh.geometry.attributes.position.count;
    indices += mesh.geometry.index.count;
  }
  const arrays = Object.fromEntries(names.map((n) => [n, new Float32Array(vertices * first.attributes[n].itemSize)]));
  // Bakkeskyggen i shaderen (world/object-shader.js) regnes fra foten av hver gjenstand: høyden den står i, følger med.
  if (arrays.aLight) arrays.aGround = new Float32Array(vertices);
  const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  const normalMatrix = new THREE.Matrix3();
  const ranges = [];
  let base = 0, at = 0;
  for (const { mesh, matrix } of list) {
    const g = mesh.geometry, count = g.attributes.position.count;
    for (const n of names) arrays[n].set(g.attributes[n].array.subarray(0, count * g.attributes[n].itemSize), base * g.attributes[n].itemSize);
    normalMatrix.getNormalMatrix(matrix);
    transform(arrays.position, base, count, matrix.elements);
    arrays.aGround?.fill(matrix.elements[13], base, base + count);
    if (arrays.normal) turn(arrays.normal, base, count, normalMatrix.elements);
    const own = g.index.array;
    for (let i = 0; i < g.index.count; i++) index[at + i] = own[i] + base;
    ranges.push([base, count, at, g.index.count]);
    base += count;
    at += g.index.count;
  }
  const geometry = new THREE.BufferGeometry();
  for (const n of names) geometry.setAttribute(n, new THREE.BufferAttribute(arrays[n], first.attributes[n].itemSize));
  if (arrays.aGround) geometry.setAttribute('aGround', new THREE.BufferAttribute(arrays.aGround, 1));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  // Rask boks/kule rett fra Float32Array i én pass (unngår three.js setFromBufferAttribute-løkken som tok 20+ ms per batch).
  const pos = arrays.position;
  let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5;
  geometry.boundingBox = new THREE.Box3(new THREE.Vector3(minX, minY, minZ), new THREE.Vector3(maxX, maxY, maxZ));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.hypot(maxX - cx, maxY - cy, maxZ - cz));
  const batch = new THREE.Mesh(geometry, list[0].mesh.material);
  batch.name = 'objectBatch';
  batch.userData.source = list[0].mesh.name; // f.eks. contactShadow (gulvspeilingen utelater dem)
  parent.add(batch);
  return { batch, ranges, arrays };
}

function merge(list, parent) {
  const { batch, ranges, arrays } = joinMeshes(list, parent);
  const { attributes } = list[0].mesh.geometry;
  const names = Object.keys(attributes);
  const sizes = names.map((n) => attributes[n].itemSize);
  list.forEach(({ mesh }, k) => {
    const [start, count] = ranges[k];
    const view = new THREE.BufferGeometry();
    names.forEach((n, i) => view.setAttribute(n, new THREE.BufferAttribute(arrays[n].subarray(start * sizes[i], (start + count) * sizes[i]), sizes[i])));
    view.computeBoundingBox();
    mesh.geometry.dispose(); // kan allerede være lastet opp mens resten av rommet ble bygget
    mesh.geometry = view;
    mesh.visible = false;
    mesh.userData.replaced = true; // skal aldri vises igjen (view3d/zone-show.js legger områder inn litt om gangen)
    // Punktene ligger nå i forelderens koordinater: opphev gjenstandens egen plassering.
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(mesh.parent.matrixWorld).invert().multiply(parent.matrixWorld);
    mesh.updateMatrixWorld(true);
  });
  return batch;
}
