import { Object3D } from 'three';

// Plasseringer som bare regnes ut når noe har flyttet seg. three.js regner ellers ut matrisen til hvert eneste objekt i hvert bilde
// (og tvinger alle under til å gjøre det samme), også de tusenvis som aldri flyttes: 5–6 % av CPU-tiden i Noclip.
// Objektene kan fortsatt flyttes som før (position, quaternion/rotation, scale); de kan også bytte forelder.

/** updateMatrix for et objekt som husker hvor det sto sist. Bare når matrixAutoUpdate er på, som ellers. */
function updateIfMoved() {
  const { position: p, quaternion: q, scale: s, lastPose: l } = this;
  if (l.parent === this.parent && l.px === p.x && l.py === p.y && l.pz === p.z
    && l.qx === q.x && l.qy === q.y && l.qz === q.z && l.qw === q.w && l.sx === s.x && l.sy === s.y && l.sz === s.z) return;
  l.parent = this.parent;
  l.px = p.x; l.py = p.y; l.pz = p.z;
  l.qx = q.x; l.qy = q.y; l.qz = q.z; l.qw = q.w;
  l.sx = s.x; l.sy = s.y; l.sz = s.z;
  this.matrix.compose(p, q, s);
  this.matrixWorldNeedsUpdate = true; // også alt under
}

/**
 * updateWorldMatrix (getWorldPosition, worldToLocal …) regner bare ut rekken opp til scenen, og three.js tar da bort merket om flytting.
 * Ellers settes det på nytt i hvert bilde, men ikke her: uten at det blir stående, fikk resten av det som ble flyttet, aldri vite det
 * (Noclip 19 sto igjen 52 m unna da man gikk inn).
 */
function updateChain(updateParents, updateChildren, force = false) {
  if (updateParents && this.parent) this.parent.updateWorldMatrix(true, false);
  if (this.matrixAutoUpdate) this.updateMatrix();
  const moved = this.matrixWorldNeedsUpdate;
  this.matrixWorldNeedsUpdate = true; // delen selv regnes alltid ut: en forelder kan være flyttet
  Object3D.prototype.updateWorldMatrix.call(this, false, updateChildren, force);
  this.matrixWorldNeedsUpdate = moved && !updateChildren;
}

/** updateMatrixWorld for noe der delene aldri flyttes hver for seg: står det stille, besøkes de ikke. */
function updateWhole(force) {
  if (this.matrixAutoUpdate) this.updateMatrix();
  if (force || this.matrixWorldNeedsUpdate) Object3D.prototype.updateMatrixWorld.call(this, true);
}

/** Som restMatrices, for en gjenstand der bare hele gruppen kan flyttes (staysPut i core/loose-props.js). */
export function restWhole(root) {
  restMatrices(root).updateMatrixWorld = updateWhole;
  return root;
}

/** Alt under root (og root) regnes bare om når det er flyttet. Det som legges til senere, må tas med for seg. */
export function restMatrices(root) {
  root.traverse((o) => {
    if (o.lastPose || o.isCamera || o.isLight || o.isBone || o.isSkinnedMesh || o.pivot) return;
    o.lastPose = { parent: undefined, px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 0, sx: 0, sy: 0, sz: 0 };
    o.updateMatrix = updateIfMoved;
    o.updateWorldMatrix = updateChain;
  });
  return root;
}
