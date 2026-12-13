// Gjenstander til de håndbygde scenene i Noclip (gen/noclip-scenes.js), bygget av enkle former, forsiden mot +z og bunnen i y = 0:
// skoleklokka uten visere (viserne går etter den virkelige tiden: world/live-clocks.js, nivå 29) og møblene under laken i det
// mørke dampbadet (nivå 74, brev 74: «The dark here isn't empty. It's furnished.»).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';

/** En rund skoleklokke på veggen: svart kant, hvit skive og streker for timene. Baksiden mot veggen (z = 0). */
export function schoolclock() {
  const disc = (r, d, z) => cylinder(r, d, 0, 0, 0, 32).rotateX(Math.PI / 2).translate(0, 0.18, z);
  const ticks = [];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const long = k % 3 === 0;
    ticks.push(box(long ? 0.012 : 0.007, long ? 0.035 : 0.022, 0.003, 0, 0, 0).translate(0, 0.142, 0).rotateZ(-a).translate(0, 0.18, 0.043));
  }
  return parts([
    { color: '#26272a', geoms: [disc(0.18, 0.04, 0.02)] },
    { color: '#f1efe8', geoms: [disc(0.162, 0.006, 0.039)] },
    { color: '#2a2a2a', geoms: [...ticks, cylinder(0.01, 0.006, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(0, 0.18, 0.045)] },
  ]);
}

const CLOTH = '#d9d5cc'; // et gammelt, hvitt laken
const FOLD = '#c7c2b7'; // foldene og kanten mot gulvet

/** Et laken over en form: kroppen (boxes), og et skjørt som henger litt utenfor ned mot gulvet. */
function sheeted(w, d, skirt, body) {
  return parts([
    { color: CLOTH, geoms: body },
    { color: FOLD, geoms: [box(w + 0.04, skirt, d + 0.04, 0, skirt / 2, 0)] },
  ]);
}

export const sheetchair = () => sheeted(0.5, 0.52, 0.12, [box(0.48, 0.34, 0.5, 0, 0.3, 0), box(0.46, 0.5, 0.1, 0, 0.72, -0.2)]);

export const sheetarmchair = () => sheeted(0.92, 0.86, 0.14, [
  box(0.9, 0.42, 0.84, 0, 0.32, 0), box(0.86, 0.48, 0.2, 0, 0.74, -0.31),
  box(0.16, 0.22, 0.74, -0.37, 0.62, 0.02), box(0.16, 0.22, 0.74, 0.37, 0.62, 0.02),
]);

export const sheetsofa = () => sheeted(2.0, 0.9, 0.14, [
  box(1.98, 0.4, 0.88, 0, 0.31, 0), box(1.94, 0.46, 0.22, 0, 0.72, -0.31),
  box(0.18, 0.2, 0.8, -0.89, 0.6, 0.02), box(0.18, 0.2, 0.8, 0.89, 0.6, 0.02),
]);

export const sheetwardrobe = () => sheeted(1.16, 0.6, 0.18, [box(1.14, 1.86, 0.58, 0, 0.98, 0), box(1.18, 0.06, 0.62, 0, 1.92, 0)]);

export const sheetpiano = () => sheeted(1.52, 0.62, 0.16, [
  box(1.5, 1.28, 0.42, 0, 0.7, -0.08), box(1.5, 0.16, 0.6, 0, 0.82, 0.01), box(1.52, 0.06, 0.46, 0, 1.33, -0.08),
]);

export function sheetlamp() {
  const shade = new THREE.CylinderGeometry(0.17, 0.25, 0.34, 16).translate(0, 1.5, 0);
  return parts([
    { color: CLOTH, geoms: [shade, cylinder(0.05, 1.3, 0, 0.7, 0, 10)] },
    { color: FOLD, geoms: [cylinder(0.2, 0.08, 0, 0.04, 0, 16)] },
  ]);
}
