// MeshData (world/mesher.js) → BufferGeometry med de bakte lysattributtene som flateshaderne (world/materials.js) leser.
import * as THREE from 'three';

/** Gjør MeshData om til en BufferGeometry med lysattributter. */
export function toGeometry(data) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
  g.setAttribute('aLight', new THREE.Float32BufferAttribute(data.light, 3));
  g.setAttribute('aFlick', new THREE.Float32BufferAttribute(data.flick, 4));
  if (data.ao?.length) g.setAttribute('aAo', new THREE.Float32BufferAttribute(data.ao, 1)); // lyskartene (world/lightmapper.js)
  if (data.nrm?.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(data.nrm, 3)); // runde rør (MeshData.smooth)
  g.setIndex(data.vertexCount > 65535 ? new THREE.Uint32BufferAttribute(data.index, 1) : new THREE.Uint16BufferAttribute(data.index, 1));
  g.computeBoundingSphere();
  return g;
}
