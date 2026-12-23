// Gjenstandene i heisen, kjølerommet, T-banevognen og svingdøra (core/object-catalog-seam.js, gen/seam-pieces.js). Forsiden mot +z,
// bunnen i y = 0; det som er symmetrisk om midten, står der det skal etter sentreringen (world/objects.js).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture } from './props-story.js';
import { plane, rod, arc, brushed, label, digits } from './props-seam-kit.js';

const TRIM = '#5f6468';
const BRONZE = '#7a6440';
const AMBER = '#ffb347';

/** Rammen rundt heisdøra (key liftportal:n): stålkledning, karm, etasjetallet med pil og knappen. Døråpningen er 1 × 2,1 m. */
export function liftportal(key) {
  const n = +key.split(':')[1] || 0;
  return parts([
    { color: '#ffffff', map: brushed(), geoms: [box(1.04, 2.48, 0.06, -1.02, 1.24, 0), box(1.04, 2.48, 0.06, 1.02, 1.24, 0), box(1.24, 0.38, 0.06, 0, 2.29, 0)] },
    { color: TRIM, geoms: [box(0.11, 2.16, 0.1, -0.55, 1.08, 0.02), box(0.11, 2.16, 0.1, 0.55, 1.08, 0.02), box(1.22, 0.1, 0.1, 0, 2.15, 0.02), box(0.12, 0.26, 0.02, 0.8, 1.1, 0.04)] },
    { color: '#ffffff', map: digits(n, '▲'), unlit: true, geoms: [plane(0.36, 0.16, 0, 2.3, 0.052)] },
    { color: AMBER, unlit: true, geoms: [cylinder(0.022, 0.012, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(0.8, 1.1, 0.05)] },
  ]);
}

/** Et dørblad: tett børstet stål som overlapper karm og midtfuge så man ikke ser gjennom til neste nivå. */
export function liftdoor() {
  return parts([
    { color: '#ffffff', map: brushed(), geoms: [box(0.56, 2.24, 0.06, 0, 1.12, 0)] },
    { color: '#24272a', geoms: [box(0.018, 2.24, 0.066, 0, 1.12, 0)] },
  ]);
}

/** Heiskabinen (bredden langs x, dybden langs z: døra inn ved −z, ut ved +z): tette stålvegger, håndlister, knapper og gulv. */
export function liftcab() {
  const walls = [];
  for (const s of [-1, 1]) {
    walls.push(box(0.04, 2.48, 2.04, s * 1.48, 1.24, 0));
    for (const z of [-0.99, 0.99]) walls.push(box(1.06, 2.48, 0.05, s * 1.02, 1.24, z));
  }
  for (const z of [-0.99, 0.99]) walls.push(box(1.12, 0.38, 0.05, 0, 2.29, z));
  const rails = [];
  for (const s of [-1, 1]) {
    rails.push(rod(0.02, [s * 1.38, 0.95, -0.8], [s * 1.38, 0.95, 0.8]));
    for (const z of [-0.7, 0.7]) rails.push(rod(0.012, [s * 1.38, 0.95, z], [s * 1.47, 0.95, z]));
  }
  const buttons = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) buttons.push(cylinder(0.016, 0.01, 0, 0, 0, 10).rotateZ(Math.PI / 2).translate(-1.455, 1.42 - r * 0.07, -0.74 + c * 0.07));
  return parts([
    { color: '#ffffff', map: brushed(), geoms: walls },
    { color: TRIM, geoms: [box(0.03, 0.2, 2.0, -1.465, 0.1, 0), box(0.03, 0.2, 2.0, 1.465, 0.1, 0), box(0.02, 0.5, 0.25, -1.465, 1.3, -0.7)] },
    { color: '#c9cdd0', geoms: rails },
    { color: '#34373a', geoms: [box(2.94, 0.01, 1.98, 0, 0.005, 0)] },
    { color: AMBER, unlit: true, geoms: buttons },
  ]);
}

/** Tallet inne i kabinen (key liftnum:n; 0 = bare en strek mens den går). */
export function liftnum(key) {
  const n = +key.split(':')[1] || 0;
  return parts([{ color: '#ffffff', map: digits(n, n ? '▲' : ''), unlit: true, geoms: [box(0.36, 0.16, 0.03, 0, 0.08, 0)] }]);
}

/** Emaljeskiltet over døra til kjølerommet. */
export function coldsign() {
  const map = label('cold', 0.9, 0.3, '#e9f1f4', [
    { text: 'COLD STORE', size: 0.42, y: 0.4, color: '#1d4f86' },
    { text: '+2 °C  ·  KEEP DOOR CLOSED', size: 0.17, y: 0.8, color: '#1d4f86', weight: '' },
  ]);
  return parts([{ color: '#ffffff', map, geoms: [box(0.9, 0.3, 0.04, 0, 0.15, 0)] }]);
}

export function stripbar() {
  return parts([{ color: '#8f9599', geoms: [box(1.0, 0.06, 0.05, 0, 0.05, 0), box(0.04, 0.08, 0.08, -0.48, 0.04, 0), box(0.04, 0.08, 0.08, 0.48, 0.04, 0)] }]);
}

/** En plaststrimmel: halvklar, blågrå, med en tykkere rand. */
export function pvcstrip() {
  return parts([
    { color: '#cfe4ec', glass: 0.38, geoms: [box(0.22, 2.0, 0.006, 0, 1.0, 0)] },
    { color: '#a9c6d1', glass: 0.55, geoms: [box(0.012, 2.0, 0.008, -0.104, 1.0, 0), box(0.012, 2.0, 0.008, 0.104, 1.0, 0)] },
  ]);
}

/** Fordamperen på den kalde siden: hvit kasse med to vifter og ribber. */
export function frostunit() {
  const grille = [];
  for (const x of [-0.3, 0.3]) {
    const g = new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24);
    g.rotateX(Math.PI / 2);
    g.translate(x, 0.22, 0.255);
    grille.push(g);
  }
  const fins = [];
  for (let k = 0; k < 9; k++) fins.push(box(1.1, 0.006, 0.02, 0, 0.06 + k * 0.035, 0.255));
  return parts([
    { color: '#e4e8ea', geoms: [box(1.2, 0.42, 0.5, 0, 0.24, 0), box(1.24, 0.03, 0.54, 0, 0.015, 0)] },
    { color: '#41474c', geoms: grille },
    { color: '#c3c9cc', geoms: fins },
  ]);
}

/** Lyset fra et tog som passerer ute i tunnelen: en varm stripe som glir over vinduene (view3d/seam-pieces.js). */
export function trainstreak() {
  const map = canvasTexture(1.4, 0.45, (g, W, H) => {
    const grad = g.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, 'rgba(255,240,200,0)');
    grad.addColorStop(0.5, 'rgba(255,240,200,1)');
    grad.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = grad;
    g.fillRect(0, H * 0.2, W, H * 0.6);
  });
  return parts([{ color: '#ffffff', map, unlit: true, glass: 0.8, geoms: [plane(1.4, 0.45, 0, 0.225, 0)] }]);
}

const R = 1.05; // svingdøras radius

/** Trommelen: taket med lysring, matten, glassbuene mot nord og sør med bronsestolper, og glassveggen ut til gangens vegger. */
export function revdrum() {
  const glass = [], bronze = [];
  for (const mid of [Math.PI / 2, -Math.PI / 2]) {
    glass.push(...arc(R, mid - 0.75, mid + 0.75, 10, 2.22, 0.012, 1.13));
    bronze.push(...arc(R, mid - 0.75, mid + 0.75, 10, 0.05, 0.04, 0.03), ...arc(R, mid - 0.75, mid + 0.75, 10, 0.06, 0.04, 2.22));
    for (const a of [mid - 0.75, mid + 0.75]) bronze.push(cylinder(0.03, 2.25, Math.cos(a) * R, 1.125, -Math.sin(a) * R, 10));
  }
  for (const s of [-1, 1]) {
    glass.push(box(0.012, 2.25, 0.45, 0, 1.125, s * 1.275));
    bronze.push(box(0.05, 2.25, 0.05, 0, 1.125, s * 1.475), box(0.05, 0.05, 0.45, 0, 0.025, s * 1.275), box(0.05, 0.05, 0.45, 0, 2.225, s * 1.275));
  }
  return parts([
    { color: '#d6e6ea', glass: 0.2, geoms: glass },
    { color: BRONZE, geoms: [...bronze, cylinder(R + 0.08, 0.15, 0, 2.325, 0, 40)] },
    { color: '#fff1d2', unlit: true, geoms: [cylinder(R - 0.12, 0.01, 0, 2.245, 0, 40)] },
    { color: '#2b2622', geoms: [cylinder(R - 0.02, 0.012, 0, 0.006, 0, 40)] },
  ]);
}

/** Vingene: fire glassfelt med bronseramme og skyvestang, om et tynt nav. Dreies av view3d/seam-pieces.js. */
export function revwings() {
  const glass = [], frame = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const at = (r) => [Math.cos(a) * r, -Math.sin(a) * r];
    const [mx, mz] = at(0.53);
    glass.push(box(0.86, 2.02, 0.012, mx, 1.12, mz, a));
    frame.push(box(0.9, 0.05, 0.04, mx, 0.07, mz, a), box(0.9, 0.05, 0.04, mx, 2.16, mz, a));
    const [ex, ez] = at(0.965);
    frame.push(box(0.04, 2.15, 0.045, ex, 1.12, ez, a));
    const [px, pz] = at(0.55);
    for (const side of [-1, 1]) frame.push(box(0.6, 0.03, 0.03, px - Math.sin(a) * side * 0.04, 1.0, pz - Math.cos(a) * side * 0.04, a));
  }
  return parts([
    { color: '#d6e6ea', glass: 0.22, geoms: glass },
    { color: BRONZE, geoms: [...frame, cylinder(0.06, 2.25, 0, 1.125, 0, 12)] },
  ]);
}

/** Navet (og stolpene i buene): en bronsestolpe man ikke går gjennom. */
export function revcore() {
  return parts([{ color: BRONZE, geoms: [cylinder(0.1, 2.3, 0, 1.15, 0, 16)] }]);
}

/** Rammen rundt glassfeltet ved siden av trommelen (glasset er trommelens). */
export function revpane() {
  // 3 mm høyere/lavere enn skinnene i trommelen (revdrum), som de møter: samme høyde flimret.
  return parts([{ color: BRONZE, geoms: [box(0.4, 0.053, 0.05, 0, 0.0265, 0), box(0.4, 0.053, 0.05, 0, 2.2735, 0)] }]);
}
