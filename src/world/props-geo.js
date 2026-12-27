// Enkle former for gjenstandene som bygges i koden (props.js, props-shop.js): bokser og
// sylindre, slått sammen til én geometri per farge/materiale.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Geometrien med indeks (den samme, eller punktene i rekkefølge): uten indeks tegnes gjenstandene ikke samlet (object-batches.js). */
export function withIndex(g) {
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  return g;
}

/** Boks med midtpunkt (x, y, z) og størrelse (w, h, d), dreid ry om loddaksen. */
export function box(w, h, d, x, y, z, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

export function cylinder(r, h, x, y, z, seg = 16) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  g.translate(x, y, z);
  return g;
}

/** Overflatene en del kan ha (finish): ruhet og metall, som i modellenes ARM-teksturer (world/object-shader.js). */
export const FINISH = {
  chrome: [0.18, 1],
  steel: [0.32, 1],
  brass: [0.28, 1],
  paint: [0.42, 0],
};
const arms = new Map();
/** En 1 × 1 ARM-tekstur (ao, ruhet, metall), delt for samme overflate så delene fortsatt slås sammen (world/object-parts.js). */
function finishArm(name) {
  if (!arms.has(name)) {
    const [rough, metal] = FINISH[name];
    const t = new THREE.DataTexture(new Uint8Array([255, Math.round(rough * 255), Math.round(metal * 255), 255]), 1, 1, THREE.RGBAFormat);
    t.needsUpdate = true;
    arms.set(name, t);
  }
  return arms.get(name);
}

/**
 * Slår sammen geometriene for hver del: [{ geometry, color, map, unlit, overhang, photo, glass, finish }]. glass: gjennomsiktig (0–1 dekker). overhang: delen
 * stikker utenfor fotavtrykket (kioskens markise) og teller ikke når gjenstanden sentreres. photo: bildet i en ramme (PHOTO i
 * world/object-shader.js; setPhoto i world/objects.js). finish: blankt metall eller lakk (FINISH), ellers matt.
 */
export function parts(groups) {
  return groups.map(({ geoms, color, map = null, unlit = false, overhang = false, photo = false, glass = 0, finish = null }) => {
    const geometry = mergeGeometries(geoms.map(withIndex));
    for (const g of geoms) g.dispose();
    const arm = finish && !unlit ? finishArm(finish) : null;
    return { geometry, map, arm, color: new THREE.Color(color), alphaTest: 0, side: glass ? THREE.DoubleSide : THREE.FrontSide, unlit, overhang, photo, glass };
  });
}
