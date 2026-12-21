// Leiren i Noclip (core/object-catalog-camp.js, gen/camp-site.js): sekken, teltet, luftmadrassen og campinglykta er modeller; puten er
// bygget her (en gjenstand i editoren). Forsiden mot +z og bunnen i y = 0.
import * as THREE from 'three';
import { box, parts } from './props-geo.js';

/** En pute av en boks: kantene trukket inn, så den buler på midten. */
function puffed(w, h, d, x, y, z, puff = 0.55) {
  const g = new THREE.BoxGeometry(w, h, d, 8, 2, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) / (w / 2), p.getZ(i) / (d / 2)];
    p.setY(i, p.getY(i) * (1 - puff * Math.max(u * u, v * v) ** 2));
  }
  g.computeVertexNormals();
  return g.translate(x, y, z);
}

/** Puten: myk og hvitgrå, buler på midten. */
export function campillow() {
  return parts([
    { color: '#d9d3c6', geoms: [puffed(0.48, 0.11, 0.3, 0, 0.055, 0)] },
    { color: '#9aa6b0', geoms: [box(0.5, 0.012, 0.012, 0, 0.02, 0.15), box(0.5, 0.012, 0.012, 0, 0.02, -0.15)] }, // sømmen
  ]);
}
