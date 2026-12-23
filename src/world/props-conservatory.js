// 3D-modeller / placeholders for vinterhagen (core/object-catalog-biomes.js): viktorianske smijerns-glasshusbuer,
// sentralt lysthus/paviljong over speildammen, støpejerns hagelykter og drivhus-plantebord med terrakottapotter.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';

const IRON = '#233b30';
const IRON_LIGHT = '#375848';
const WOOD = '#6e4f34';
const CLAY = '#b66340';
const LEAF = '#3f6e44';

/** Viktoriansk smijerns-glasshusbue som spenner tvers over vinterhagen under taket (key conservatoryarch:<span m>). */
export function conservatoryarch(key) {
  const span = Math.max(8, Math.min(22, Number(key.split(':')[1]) || 14));
  const rise = 1.35;
  const segs = 12;
  const geoms = [box(span, 0.07, 0.07, 0, 0.06, 0)]; // tverrbjelke i bånn av buen
  for (let k = 0; k < segs; k++) {
    const t0 = k / segs;
    const t1 = (k + 1) / segs;
    const [x0, y0] = [(t0 - 0.5) * span, Math.sin(t0 * Math.PI) * rise];
    const [x1, y1] = [(t1 - 0.5) * span, Math.sin(t1 * Math.PI) * rise];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const a = Math.atan2(y1 - y0, x1 - x0);
    const rib = new THREE.BoxGeometry(len + 0.04, 0.14, 0.14);
    rib.rotateZ(a);
    rib.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
    geoms.push(rib);
    if (k > 0 && k < segs) geoms.push(box(0.05, Math.max(0.08, y0), 0.05, x0, y0 / 2, 0)); // stående sprosser
  }
  const tex = propTextures();
  return parts([{ color: '#9bb3a6', map: tex.patinaIron, arm: tex.ironArm, overhang: true, geoms }]);
}

/** SKETCHFAB-PLACEHOLDER: Viktoriansk smijerns-lysthus / paviljong (4,4 × 4,4 × 4,4 m) som står over speildammen. */
export function gazebo() {
  const R = 2.05;
  const H = 3.1;
  const iron = [];
  const trim = [];
  const N = 8;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    const b = ((k + 1) / N) * Math.PI * 2;
    const [x, z] = [Math.cos(a) * R, Math.sin(a) * R];
    const [nx, nz] = [Math.cos(b) * R, Math.sin(b) * R];
    iron.push(cylinder(0.055, H, x, H / 2, z, 8));
    // Tverrbjelke øverst mellom stolpene + bue-ribbe opp til toppen av kuppelen.
    const side = Math.hypot(nx - x, nz - z);
    const ang = Math.atan2(nx - x, nz - z);
    iron.push(box(0.08, 0.14, side, (x + nx) / 2, H, (z + nz) / 2, ang));
    trim.push(box(0.05, 0.06, side * 0.85, (x + nx) / 2, H - 0.32, (z + nz) / 2, ang));
    // Kuppelribbe i to ledd opp mot toppen (y = 4.25 m).
    const r1 = new THREE.BoxGeometry(0.06, 1.35, 0.06);
    r1.rotateZ(0.68);
    r1.rotateY(-a);
    r1.translate(Math.cos(a) * (R * 0.62), H + 0.52, Math.sin(a) * (R * 0.62));
    const r2 = new THREE.BoxGeometry(0.05, 1.15, 0.05);
    r2.rotateZ(1.1);
    r2.rotateY(-a);
    r2.translate(Math.cos(a) * (R * 0.24), H + 1.02, Math.sin(a) * (R * 0.24));
    iron.push(r1, r2);
  }
  iron.push(cylinder(0.14, 0.35, 0, H + 1.28, 0, 10), cylinder(0.025, 0.45, 0, H + 1.55, 0, 8)); // kuppeltopp og spir
  const tex = propTextures();
  return parts([
    { color: '#9bb3a6', map: tex.patinaIron, arm: tex.ironArm, geoms: iron },
    { color: '#b0c8bb', map: tex.patinaIron, geoms: trim },
  ]);
}

/** SKETCHFAB-PLACEHOLDER: Støpejerns hage-/vinterhagelykt (0,42 × 2,75 × 0,42 m) med varm glødende kule. */
export function gardenlamp() {
  return parts([
    { color: IRON, geoms: [
      cylinder(0.18, 0.38, 0, 0.19, 0, 10),
      cylinder(0.055, 2.05, 0, 1.35, 0, 10),
      cylinder(0.14, 0.08, 0, 2.34, 0, 10),
      cylinder(0.2, 0.06, 0, 2.71, 0, 10),
    ] },
    { color: '#fff2cc', unlit: true, geoms: [cylinder(0.16, 0.3, 0, 2.53, 0, 12)] },
  ]);
}

/** SKETCHFAB-PLACEHOLDER: Drivhus-plantebord i tre (1,7 × 1,05 × 0,72 m) med terrakottapotter og grønne spirer. */
export function pottingbench() {
  const legs = [[-0.78, -0.3], [0.78, -0.3], [-0.78, 0.3], [0.78, 0.3]].map(([x, z]) => box(0.07, 0.85, 0.07, x, 0.425, z));
  const pots = [
    cylinder(0.09, 0.17, -0.52, 0.94, 0.06, 10),
    cylinder(0.11, 0.2, -0.18, 0.95, -0.05, 10),
    cylinder(0.08, 0.15, 0.22, 0.93, 0.08, 10),
    cylinder(0.1, 0.18, 0.56, 0.94, -0.04, 10),
    cylinder(0.12, 0.2, -0.35, 0.38, 0, 10),
    cylinder(0.1, 0.18, 0.3, 0.37, 0.05, 10),
  ];
  const leaves = [
    box(0.16, 0.14, 0.16, -0.52, 1.08, 0.06, 0.4),
    box(0.22, 0.18, 0.2, -0.18, 1.12, -0.05, 0.2),
    box(0.18, 0.16, 0.18, 0.56, 1.09, -0.04, 0.6),
  ];
  const tex = propTextures();
  return parts([
    { color: '#b89674', map: tex.woodGrain, geoms: [...legs, box(1.7, 0.06, 0.72, 0, 0.84, 0), box(1.62, 0.04, 0.62, 0, 0.26, 0), box(1.7, 0.16, 0.04, 0, 0.94, -0.34)] },
    { color: CLAY, geoms: pots },
    { color: LEAF, geoms: leaves },
  ]);
}
