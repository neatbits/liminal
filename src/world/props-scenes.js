// Gjenstander til de håndbygde scenene i Noclip (gen/noclip-scenes.js), forsiden mot +z og bunnen i y = 0:
// skoleklokka uten visere (viserne går etter den virkelige tiden: world/live-clocks.js, nivå 29) og møblene under laken i det
// mørke dampbadet (nivå 74, brev 74: «The dark here isn't empty. It's furnished.») med myke, draperte tøyfolder og linvev.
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
    { color: '#26272a', finish: 'steel', geoms: [disc(0.18, 0.04, 0.02)] },
    { color: '#f1efe8', finish: 'paint', geoms: [disc(0.162, 0.006, 0.039)] },
    { color: '#2a2a2a', finish: 'paint', geoms: [...ticks, cylinder(0.01, 0.006, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(0, 0.18, 0.045)] },
  ]);
}

const CLOTH = '#dcd7cd'; // gammelt, hvitt linlaken
const FOLD = '#c6c0b4';  // dypere folder og skjørtkant mot gulvet

/**
 * Skulpterer en finkornet drapert kloss med myke loddrette tøyfolder og lett utsving nederst,
 * slik at lakenmøblene på nivå 74 ser ut som tungt tøy over møbler i stedet for skarpe bokser.
 */
function drape(w, h, d, cx, cy, cz, seed = 1) {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(6, Math.round(w * 10)), Math.max(5, Math.round(h * 8)), Math.max(6, Math.round(d * 10)));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const t = Math.max(0, Math.min(1, 0.5 - y / h)); // 0 ved toppen, 1 ved bunnen
    const a = Math.atan2(z, x);
    // Myke vertikale tøyfolder som tiltar nedover, og lett avrundede øvre hjørner.
    const pleat = 1 + (0.045 * Math.sin(a * 7 + seed) + 0.025 * Math.cos(a * 11 - seed * 1.7)) * (0.25 + 0.75 * t);
    const flare = 1 + 0.07 * t * t;
    const round = 1 - 0.05 * (1 - t) * (1 - t);
    const sx = pleat * flare * round;
    const sag = t < 0.15 ? -0.015 * Math.cos((x / (w * 0.5 + 0.001)) * Math.PI * 0.5) * Math.cos((z / (d * 0.5 + 0.001)) * Math.PI * 0.5) : 0;
    p.setXYZ(i, x * sx + cx, y + cy + sag, z * sx + cz);
  }
  g.computeVertexNormals();
  return g;
}

/** Et drapert laken over en form (kropp + foldet skjørt som faller mykt mot gulvet). */
function sheeted(w, d, skirt, body, seed = 1) {
  return parts([
    { color: CLOTH, finish: 'fabric', geoms: body },
    { color: FOLD, finish: 'fabric', geoms: [drape(w + 0.05, skirt, d + 0.05, 0, skirt / 2, 0, seed + 3)] },
  ]);
}

export const sheetchair = () => sheeted(0.5, 0.52, 0.16, [drape(0.5, 0.36, 0.52, 0, 0.3, 0, 1), drape(0.46, 0.52, 0.12, 0, 0.72, -0.2, 2)], 1);

export const sheetarmchair = () => sheeted(0.92, 0.86, 0.18, [
  drape(0.92, 0.44, 0.86, 0, 0.32, 0, 4), drape(0.86, 0.5, 0.22, 0, 0.74, -0.31, 5),
  drape(0.18, 0.24, 0.74, -0.37, 0.62, 0.02, 6), drape(0.18, 0.24, 0.74, 0.37, 0.62, 0.02, 7),
], 4);

export const sheetsofa = () => sheeted(2.0, 0.9, 0.18, [
  drape(1.98, 0.42, 0.88, 0, 0.31, 0, 8), drape(1.94, 0.48, 0.24, 0, 0.72, -0.31, 9),
  drape(0.2, 0.22, 0.8, -0.89, 0.6, 0.02, 10), drape(0.2, 0.22, 0.8, 0.89, 0.6, 0.02, 11),
], 8);

export const sheetwardrobe = () => sheeted(1.16, 0.6, 0.22, [drape(1.14, 1.88, 0.58, 0, 0.98, 0, 12)], 12);

export const sheetpiano = () => sheeted(1.52, 0.62, 0.2, [
  drape(1.5, 1.28, 0.44, 0, 0.7, -0.08, 14), drape(1.5, 0.2, 0.6, 0, 0.82, 0.01, 15),
], 14);

export function sheetlamp() {
  const shade = new THREE.CylinderGeometry(0.17, 0.27, 0.38, 20, 4);
  const p = shade.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const f = 1 + 0.05 * Math.sin(a * 9) * (0.5 - y / 0.38);
    p.setXYZ(i, x * f, y + 1.5, z * f);
  }
  shade.computeVertexNormals();
  return parts([
    { color: CLOTH, finish: 'fabric', geoms: [shade, cylinder(0.055, 1.32, 0, 0.7, 0, 12)] },
    { color: FOLD, finish: 'fabric', geoms: [cylinder(0.21, 0.09, 0, 0.045, 0, 18)] },
  ]);
}
