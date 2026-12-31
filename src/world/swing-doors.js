// Dører som kan åpnes og lukkes mens man går: hvert dørblad er et eget objekt som dreies om
// hengslet. Lyset er bakt i stillingen dørbladet hadde da rommet ble bygget.
import * as THREE from 'three';
import { leafPose } from '../core/doors.js';
import { toGeometry } from './materials.js';
import { RestBatches } from './rest-batches.js';
import { runJobs } from './object-batches.js';
import { finish } from './steps.js';

const SPEED = 2.6; // rad/s

/** Vinkelen til dørbladet sett ovenfra (atan2 av retningen fra hengslet). */
const angleOf = (info) => {
  const { u } = leafPose(info);
  return Math.atan2(u[1], u[0]);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * @param list `swing` fra buildDoors
 * @returns {{ group, set(i, state), update(dt), dispose() }}
 */
export const createSwingDoors = (...args) => finish(swingDoorSteps(...args));

/** Det samme i steg, én dør om gangen (world/steps.js). */
export function* swingDoorSteps(list, leafMaterial, knobMaterial) {
  const group = new THREE.Group();
  const doors = new Map();
  const geometries = [];
  const resting = new RestBatches(group);
  for (const d of list) {
    yield;
    const pivot = new THREE.Group();
    pivot.position.set(d.hinge[0], 0, d.hinge[1]);
    for (const [data, material] of [
      [d.leaf, leafMaterial],
      [d.knob, knobMaterial],
    ]) {
      const g = toGeometry(data);
      g.translate(-d.hinge[0], 0, -d.hinge[1]);
      geometries.push(g);
      pivot.add(new THREE.Mesh(g, material));
    }
    group.add(pivot);
    doors.set(d.i, { pivot, info: d.info, hinge: d.hinge, floor: d.floor ?? 0, fixed: !!d.fixed, base: angleOf(d.info), target: 0 });
  }
  return {
    group,
    count: doors.size,
    /** Alle dørene: { pivot, info, hinge, floor, fixed } – dørmodellene henges i pivot (world/door-models.js). */
    list: () => [...doors.values()],
    /** Dreier dør nr. i (rute-indeks) mot en ny tilstand (DOOR). Enveis dører (fixed) står. */
    set(i, state) {
      const d = doors.get(i);
      if (d?.fixed) return;
      // rotation.y = θ dreier retningen φ til φ − θ: fra bygget stilling til den nye.
      if (d) d.target = wrap(d.base - angleOf({ ...d.info, state }));
    },
    /** Bladene tegnes samlet til de åpnes: når modellene henger på plass (world/door-models.js). En dør som er på vei, står utenfor. */
    batch(alive) {
      const entries = [...doors.values()].map((d) => ({ holder: d.pivot, meshes: d.pivot.children.filter((m) => m.visible) }));
      return runJobs(resting.jobs(entries), alive, (batch) => geometries.push(batch.geometry));
    },
    update(dt) {
      for (const d of doors.values()) {
        const diff = d.target - d.pivot.rotation.y;
        if (Math.abs(diff) < 1e-4) continue;
        d.pivot.rotation.y += Math.sign(diff) * Math.min(Math.abs(diff), SPEED * dt);
        resting.follow(d.pivot);
      }
    },
    dispose() {
      for (const g of geometries) g.dispose();
    },
  };
}
