import * as THREE from 'three';
import { inBudget } from './frame-budget.js';
import { vertexBaker } from './vertex-bake.js';
import { bakeVerticesRemote, vertexJob } from './bake-remote.js';

const normalMatrix = (matrix) => new THREE.Matrix3().getNormalMatrix(matrix);

/** Geometrien til kopien: kildens punkter, med det bakte lyset (world/vertex-bake.js). */
function lit(geometry, { light, flick, backLight, backFlick }) {
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) if (geometry.attributes[name]) g.setAttribute(name, geometry.attributes[name]);
  g.setIndex(geometry.index);
  g.setAttribute('aLight', new THREE.BufferAttribute(light, 3));
  g.setAttribute('aFlick', new THREE.BufferAttribute(flick, 4));
  if (backLight) {
    g.setAttribute('aBackLight', new THREE.BufferAttribute(backLight, 3));
    g.setAttribute('aBackFlick', new THREE.BufferAttribute(backFlick, 4));
  }
  return g;
}

/** Bakt lys per vertex for en kopi i verdenen (posisjon og normal etter dreiningen). */
export function bakeLight(geometry, matrix, field, doubleSided = false) {
  const b = vertexBaker(vertexJob(geometry, matrix, normalMatrix(matrix), doubleSided), field);
  b.run(Infinity);
  return lit(geometry, b.out);
}

/**
 * Som bakeLight, men i en bakgrunnstråd (world/bake-remote.js) – eller, uten den, i det felles tidsbudsjettet per bilde
 * (world/frame-budget.js): en tung modell ga ellers ett langt bilde.
 * alive(): verdenen finnes fortsatt; blir den kastet, stopper bakingen (og resultatet er null).
 */
export async function bakeLightSliced(geometry, matrix, field, doubleSided = false, alive = () => true) {
  const normals = normalMatrix(matrix);
  const remote = await bakeVerticesRemote(field, geometry, matrix, normals, doubleSided);
  if (!alive()) return null;
  if (remote) return lit(geometry, remote.out);
  const b = vertexBaker(vertexJob(geometry, matrix, normals, doubleSided), field);
  await inBudget((ms) => b.run(ms), alive);
  return alive() ? lit(geometry, b.out) : null;
}
