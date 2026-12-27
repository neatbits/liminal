// Hotellets vegglampe og nøkkelskap, og lysene langs midtgangen i kinosalen (core/object-catalog-museum.js).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { rod, seeded } from './props-seam-kit.js';

const WOOD = '#5c3820', BRASS = '#c9a252';

/** Vegglampen: rosett og arm i messing, og en stoffskjerm som lyser. Ryggen i z = −0,12. */
export function hotelsconce() {
  return parts([
    { color: BRASS, finish: 'brass', geoms: [
      new THREE.CylinderGeometry(0.055, 0.065, 0.025, 16).rotateX(Math.PI / 2).translate(0, 0.12, -0.107),
      rod(0.011, [0, 0.12, -0.1], [0, 0.09, 0]), rod(0.011, [0, 0.09, 0], [0, 0.2, 0]), cylinder(0.03, 0.012, 0, 0.2, 0, 14),
    ] },
    { color: '#ffd9a2', unlit: true, geoms: [new THREE.CylinderGeometry(0.075, 0.115, 0.2, 20, 1, true).translate(0, 0.31, 0)] },
    { color: '#8a5a34', geoms: [new THREE.CylinderGeometry(0.078, 0.078, 0.012, 20).translate(0, 0.414, 0), new THREE.CylinderGeometry(0.118, 0.118, 0.012, 20, 1, true).translate(0, 0.21, 0)] },
  ]);
}

/** Nøkkelskapet bak resepsjonen: åtte ganger fem rom med nøkler på krok. Noen mangler, og i noen få ligger en beskjed. */
export function keyrack() {
  const [W, H, NX, NY] = [2.2, 1.2, 8, 5], [dx, dy] = [(W - 0.08) / NX, (H - 0.08) / NY];
  const wood = [box(W, H, 0.02, 0, H / 2, -0.07)], keys = [], fobs = [], notes = [], rand = seeded(23);
  for (let i = 0; i <= NX; i++) wood.push(box(i % NX ? 0.018 : 0.04, H, 0.14, -W / 2 + 0.04 + i * dx, H / 2, 0));
  for (let j = 0; j <= NY; j++) wood.push(box(W, j % NY ? 0.018 : 0.04, 0.14, 0, 0.04 + j * dy, 0));
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x = -W / 2 + 0.04 + (i + 0.5) * dx, y = 0.04 + j * dy, r = rand();
    if (r < 0.62) {
      keys.push(box(0.012, 0.06, 0.005, x, y + 0.13, -0.01), cylinder(0.013, 0.006, x, y + 0.165, -0.01, 10));
      fobs.push(box(0.036, 0.06, 0.012, x, y + 0.07, 0));
    } else if (r > 0.86) notes.push(box(0.11, 0.15, 0.003, x, y + 0.09, -0.03, 0.12));
  }
  return parts([{ color: WOOD, finish: 'paint', geoms: wood }, { color: BRASS, finish: 'brass', geoms: keys }, { color: '#8c2a2a', geoms: fobs }, { color: '#e8dfc8', geoms: notes }]);
}

/** Et lite lys i gulvet langs midtgangen: en hette i messing og en varm stripe mot gangen. */
export const steplight = () => parts([
  { color: BRASS, finish: 'brass', geoms: [box(0.3, 0.03, 0.12, 0, 0.085, 0), box(0.3, 0.085, 0.05, 0, 0.0425, -0.035)] },
  { color: '#ffbe6a', unlit: true, geoms: [box(0.26, 0.04, 0.012, 0, 0.045, -0.004)] },
]);
