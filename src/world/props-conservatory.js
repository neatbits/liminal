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

/** Patinert smijerns hage-/vinterhagelykt (0,42 × 2,75 × 0,42 m) med lykteribber, spir og varm glødende kuppel. */
export function gardenlamp() {
  const tex = propTextures();
  const ribs = [];
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    ribs.push(cylinder(0.011, 0.34, Math.cos(a) * 0.17, 2.53, Math.sin(a) * 0.17, 6));
  }
  return parts([
    { color: '#9bb3a6', map: tex.patinaIron, arm: tex.ironArm, geoms: [
      cylinder(0.18, 0.36, 0, 0.18, 0, 12),
      cylinder(0.11, 0.1, 0, 0.4, 0, 12),
      cylinder(0.052, 1.92, 0, 1.38, 0, 10),
      cylinder(0.15, 0.07, 0, 2.34, 0, 12),
      new THREE.ConeGeometry(0.21, 0.12, 12).translate(0, 2.74, 0),
      cylinder(0.016, 0.14, 0, 2.84, 0, 8), // spir på toppen
      ...ribs,
    ] },
    { color: '#fff2cc', unlit: true, geoms: [cylinder(0.15, 0.3, 0, 2.53, 0, 14)] },
  ]);
}

/** En klynge av vifteformede grønne blader ut fra en potte. */
function leafCluster(out, x, y, z, n, scale) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + (x * 3.1);
    const tilt = 0.35 + (k % 3) * 0.24;
    const g = new THREE.BoxGeometry(0.045 * scale, 0.16 * scale, 0.008);
    g.translate(0, 0.08 * scale, 0);
    g.rotateX(tilt);
    g.rotateY(a);
    g.translate(x, y, z);
    out.push(g);
  }
}

/** Drivhus-plantebord i tre (1,7 × 1,05 × 0,72 m) med profilerte terrakottapotter, jord, bladklynger og messing-vannkanne. */
export function pottingbench() {
  const legs = [[-0.78, -0.3], [0.78, -0.3], [-0.78, 0.3], [0.78, 0.3]].map(([x, z]) => box(0.07, 0.85, 0.07, x, 0.425, z));
  const potSpecs = [[-0.54, 0.87, 0.06, 0.09, 0.16, true], [-0.2, 0.87, -0.05, 0.11, 0.19, true], [0.16, 0.87, 0.08, 0.08, 0.14, false], [-0.36, 0.28, 0, 0.12, 0.19, false], [0.28, 0.28, 0.05, 0.1, 0.17, false]];
  const pots = [], soil = [], leaves = [];
  for (const [x, y, z, r, h, hasPlant] of potSpecs) {
    pots.push(
      new THREE.CylinderGeometry(r, r * 0.72, h, 12).translate(x, y + h / 2, z),
      cylinder(r * 1.08, 0.028, x, y + h - 0.012, z, 12), // kragekant
    );
    soil.push(cylinder(r * 0.92, 0.014, x, y + h - 0.01, z, 10));
    if (hasPlant) leafCluster(leaves, x, y + h - 0.005, z, 7, r * 11);
  }
  // Liten messing-vannkanne til høyre på bordplata.
  const can = [
    cylinder(0.085, 0.19, 0.56, 0.965, -0.02, 14),
    new THREE.CylinderGeometry(0.012, 0.02, 0.22, 8).rotateZ(-0.9).translate(0.42, 0.99, -0.02),
    cylinder(0.03, 0.025, 0.33, 1.06, -0.02, 10),
    new THREE.TorusGeometry(0.065, 0.01, 6, 12, Math.PI).rotateZ(-Math.PI / 2).translate(0.64, 0.97, -0.02),
  ];
  const tex = propTextures();
  return parts([
    { color: '#b89674', map: tex.woodGrain, geoms: [...legs, box(1.7, 0.06, 0.72, 0, 0.84, 0), box(1.62, 0.04, 0.62, 0, 0.26, 0), box(1.7, 0.16, 0.04, 0, 0.94, -0.34)] },
    { color: CLAY, geoms: pots },
    { color: '#3b2c20', geoms: soil },
    { color: LEAF, geoms: leaves },
    { color: '#cda44e', finish: 'brass', geoms: can },
  ]);
}
