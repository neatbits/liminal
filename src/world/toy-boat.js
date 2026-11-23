// Lekebåten i Pool Day (toy_boat, Pablo88, CC BY 4.0; core/object-catalog.js toyboat): tegnet for seg, der rundgangen har den
// (world/duck-loop.js boat). Lyset hentes fra lysfeltet der den er (som endene), og lommelykten lyser den opp.
import * as THREE from 'three';
import { loadModel } from './objects.js';
import { withFlash } from './flashlight.js';
import { OBJECTS } from '../core/objects.js';
import { waveTilt } from './swell.js';

const SINK = 0.045; // så dypt skroget ligger i vannet (m)

/** Båten: { group, update(boat, time), dispose() }. lightAt(x, y, z) → [r, g, b]. */
export function createToyBoat(lightAt) {
  const def = OBJECTS.toyboat;
  const group = new THREE.Group();
  group.name = 'toyBoat';
  group.visible = false;
  const inner = new THREE.Group();
  inner.scale.setScalar(def.scale);
  if (def.turn) inner.rotation.y = def.turn;
  group.add(inner);
  const materials = [];
  loadModel(def.file).then((parts) => {
    for (const part of parts) {
      const material = withFlash(new THREE.MeshBasicMaterial({ map: part.map, color: part.color.clone() }), [0.8, 0.8, 0.8]);
      material.userData.base = part.color.clone();
      materials.push(material);
      inner.add(new THREE.Mesh(part.geometry, material));
    }
  });
  let lit = -1;
  return {
    group,
    /**
     * boat: DuckLoop.boat (eller null). Gynger litt i bassengene og vipper på bølgene i det store (slopeAt(x, z) → [gx, gz]: helningen,
     * view3d/pool-controls.js), så skroget ligger langs bølgen i stedet for å dykke ned i den. Lyset regnes et par ganger i sekundet.
     */
    update(boat, time, slopeAt = null) {
      group.visible = Boolean(boat);
      if (!boat) return;
      const floating = boat.state === 'upper' || boat.state === 'lower';
      group.position.set(boat.x, boat.y - SINK, boat.z);
      const [pitch, roll] = floating && boat.state === 'lower' && slopeAt ? waveTilt(slopeAt(boat.x, boat.z), boat.yaw) : [0, 0];
      const rock = floating ? 1 : 0;
      group.rotation.set(pitch + Math.sin(time * 1.4 + boat.phase) * 0.04 * rock, boat.yaw, roll + Math.sin(time * 1.1) * 0.03 * rock, 'YXZ');
      if (Math.floor(time * 3) === lit) return;
      lit = Math.floor(time * 3);
      const [r, g, b] = lightAt(boat.x, boat.y, boat.z);
      for (const m of materials) m.color.copy(m.userData.base).multiply(new THREE.Color(r, g, b));
    },
    dispose() {
      group.removeFromParent();
      for (const m of materials) m.dispose();
    },
  };
}
