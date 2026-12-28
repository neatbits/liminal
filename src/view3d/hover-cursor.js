// Live 3D tile hover cursor (tracks the 2D plan pointer) and "Walk from view" start solver.
import * as THREE from 'three';
import { TILE, inBounds } from '../core/level.js';
import { floorAt } from '../core/heights.js';
import { resolveSpawn, yawFromDir } from '../core/spawn.js';

export class HoverCursor {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.group.renderOrder = 20;

    const fillGeo = new THREE.PlaneGeometry(0.96, 0.96);
    fillGeo.rotateX(-Math.PI / 2);
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0x26b8ab,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const fill = new THREE.Mesh(fillGeo, fillMat);

    const h = 0.49;
    const pts = [
      new THREE.Vector3(-h, 0.01, -h), new THREE.Vector3(h, 0.01, -h),
      new THREE.Vector3(h, 0.01, -h), new THREE.Vector3(h, 0.01, h),
      new THREE.Vector3(h, 0.01, h), new THREE.Vector3(-h, 0.01, h),
      new THREE.Vector3(-h, 0.01, h), new THREE.Vector3(-h, 0.01, -h),
    ];
    const edgeGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x5ff5e6, transparent: true, opacity: 0.95, depthTest: false });
    const edge = new THREE.LineSegments(edgeGeo, edgeMat);

    this.group.add(fill, edge);
    this._geos = [fillGeo, edgeGeo];
    this._mats = [fillMat, edgeMat];
    scene.add(this.group);
  }

  /** Position the 3D marker on cell [x, z] of the shown storey, or hide when null. */
  setCell(level, cell, baseY = 0) {
    if (!level || !cell || !inBounds(level, cell[0], cell[1])) {
      this.group.visible = false;
      return;
    }
    const [x, z] = cell;
    const tile = level.tiles[z * level.w + x];
    const localY = tile === TILE.WALL ? level.height : floorAt(level, x, z);
    this.group.position.set(x + 0.5, baseY + localY + 0.03, z + 0.5);
    this.group.visible = true;
  }

  dispose() {
    this.group.parent?.remove(this.group);
    for (const g of this._geos) g.dispose();
    for (const m of this._mats) m.dispose();
  }
}

/** Resolve a walk start point at the current 3D overview camera target without mutating level.spawn. */
export function walkStartFromView(viewer) {
  const storey = Math.min(viewer.storeys.shown, Math.max(0, viewer.storeys.levels.length - 1));
  const level = viewer.storeys.levels[storey] ?? viewer.level;
  if (!level) return null;
  const target = viewer.overview.controls.target;
  const cam = viewer.camera.position;
  const dx = target.x - cam.x;
  const dz = target.z - cam.z;
  const a = Math.hypot(dx, dz) > 0.05 ? yawFromDir(dx, dz) : level.spawn.a;
  const x = Math.max(0.5, Math.min(level.w - 0.5, target.x));
  const z = Math.max(0.5, Math.min(level.h - 0.5, target.z));
  const spawn = resolveSpawn({ ...level, spawn: { x, z, a } });
  return spawn ? { spawn, storey } : null;
}
