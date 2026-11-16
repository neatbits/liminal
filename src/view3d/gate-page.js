// Et hvitt A4-ark som mates ut av faksen på nivå 14 i Noclip (sperren, view3d/noclip-gate.js, event page): i små rykk, som en
// faks skriver ut, fram til det ligger i brettet foran. Lyset tas fra lysfeltet der faksen står (det er ikke bakt), og arket blir
// liggende så lenge området finnes.
import * as THREE from 'three';
import { FACING } from '../core/object-pose.js';

export const PAGE = {
  SIZE: [0.21, 0.297], // A4, m
  SLOT: 0.075, // m over bunnen av faksen: der arket kommer ut
  OUT: 0.2, // m: så langt foran midten av faksen ender arket
  TILT: 0.32, // rad: brettet heller ned mot en
  TIME: 2.6, // s
  STEPS: 9, // rykk
};

/** @param world verdenen (world/build.js) med group og field; pose: faksens (core/object-pose.js) i områdets koordinater. */
export function feedPage(world, pose) {
  const [fx, fz] = FACING[pose.rot & 3];
  const s = world.field?.sample(pose.x, pose.y + 0.3, pose.z, 0, 1, 0) ?? [1, 1, 1];
  const geometry = new THREE.PlaneGeometry(...PAGE.SIZE);
  geometry.rotateX(-Math.PI / 2); // flatt, lengden langs z
  const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(Math.min(1.2, s[0]) * 0.86, Math.min(1.2, s[1]) * 0.86, Math.min(1.2, s[2]) * 0.84), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'faxPage';
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = Math.atan2(fx, fz);
  mesh.rotation.x = PAGE.TILT;
  world.group.add(mesh);
  const place = (u) => {
    const along = -PAGE.SIZE[1] / 2 + u * (PAGE.OUT + PAGE.SIZE[1] / 2); // fra inne i faksen til ute i brettet
    mesh.position.set(pose.x + fx * along, pose.y + PAGE.SLOT - Math.sin(PAGE.TILT) * Math.max(0, along), pose.z + fz * along);
  };
  place(0);
  let t = 0;
  return {
    mesh,
    /** Returnerer true når arket ligger ferdig. */
    update(dt) {
      t = Math.min(PAGE.TIME, t + dt);
      const step = PAGE.TIME / PAGE.STEPS;
      const k = Math.floor(t / step), f = (t % step) / step;
      place(Math.min(1, (k + Math.min(1, f * 2.5)) / PAGE.STEPS)); // et rykk, så en pause
      return t >= PAGE.TIME;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
