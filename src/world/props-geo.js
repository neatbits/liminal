// Enkle former for gjenstandene som bygges i koden (props.js, props-shop.js): bokser og
// sylindre, slått sammen til én geometri per farge/materiale.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { microSurface } from './props-microtex.js';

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
  wood: [0.62, 0],
  fabric: [0.88, 0],
};

/**
 * Slår sammen geometriene for hver del: [{ geometry, color, map, arm, unlit, overhang, photo, glass, finish }].
 * glass: gjennomsiktig (0–1 dekker). overhang: delen stikker utenfor fotavtrykket og teller ikke ved sentrering.
 * photo: bildet i en ramme. finish: metall, lakk, tre eller stoff (FINISH); deler uten egen tekstur får delt
 * mikrotekstur og ARM-ruhet (world/props-microtex.js) så prosedyrelle flater ikke ser ut som glatt plast.
 */
export function parts(groups) {
  return groups.map(({ geoms, color, map = null, arm = null, unlit = false, overhang = false, photo = false, glass = 0, finish = null, uvReactive = false, decal = false }) => {
    const geometry = mergeGeometries(geoms.map(withIndex));
    for (const g of geoms) g.dispose();
    const surf = !unlit && !glass && !photo && !uvReactive ? microSurface(finish ?? 'matte') : null;
    const finalMap = map ?? (surf && geometry.attributes.uv ? surf.map : null);
    const finalArm = arm ?? (surf ? surf.arm : null);
    return { geometry, map: finalMap, arm: finalArm, color: new THREE.Color(color), alphaTest: 0, side: glass ? THREE.DoubleSide : THREE.FrontSide, unlit, overhang, photo, glass, uvReactive, decal };
  });
}
