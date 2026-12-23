// Innredning av enkle former til skole, sykehus og parkering (core/object-catalog-rooms.js), forsiden mot +z og
// bunnen i y = 0: basketkurv, operasjonsbord og -lampe, likskap, båre og tildekket bil.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';

const STEEL = '#a8aeb1';
const DARK = '#2c2e31';

export function hoop() {
  return parts([
    { color: '#e8e8e2', geoms: [box(1.8, 1.05, 0.03, 0, 0.62, -0.35)] },
    { color: '#c9472b', geoms: [box(0.6, 0.02, 0.008, 0, 0.72, -0.33), box(0.6, 0.02, 0.008, 0, 0.3, -0.33), box(0.02, 0.44, 0.008, -0.3, 0.51, -0.33), box(0.02, 0.44, 0.008, 0.3, 0.51, -0.33)] },
    { color: '#d9522a', geoms: [...Array.from({ length: 16 }, (_, k) => {
      const a = (k / 16) * Math.PI * 2;
      return box(0.05, 0.02, 0.02, Math.cos(a) * 0.23, 0.32, 0.05 + Math.sin(a) * 0.23, -a);
    })] },
    { color: '#6c7074', geoms: [box(0.1, 0.1, 0.5, 0, 0.56, -0.12)] },
  ]);
}

export function ortable() {
  const tex = propTextures();
  return parts([
    { color: '#384244', map: tex.vinylPad, arm: tex.vinylArm, geoms: [box(0.6, 0.08, 2, 0, 0.9, 0), box(0.54, 0.06, 0.4, 0, 0.97, -0.75)] },
    { color: STEEL, map: tex.brushedSteel, arm: tex.steelArm, geoms: [box(0.2, 0.84, 0.3, 0, 0.44, 0), box(0.7, 0.04, 1, 0, 0.02, 0)] },
  ]);
}

export function surgicallamp() {
  return parts([
    { color: '#c9cfd2', geoms: [cylinder(0.42, 0.1, 0, 0.1, 0, 24), cylinder(0.03, 0.5, 0, 0.4, 0, 8)] },
    { color: '#f4fbff', unlit: true, geoms: [cylinder(0.34, 0.02, 0, 0.045, 0, 24)] },
  ]);
}

export function morguewall() {
  const [w, h] = [1.9, 2.1];
  const fronts = [];
  const handles = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const [x, y] = [-0.47 + c * 0.94, 0.38 + r * 0.68];
      fronts.push(box(0.88, 0.62, 0.02, x, y, 0.36));
      handles.push(box(0.2, 0.03, 0.03, x, y + 0.16, 0.385));
    }
  }
  const tex = propTextures();
  return parts([
    { color: '#868d90', map: tex.brushedSteel, arm: tex.steelArm, geoms: [box(w, h, 0.72, 0, h / 2, 0)] },
    { color: '#ffffff', map: tex.morgueDoor, arm: tex.steelArm, geoms: fronts },
    { color: DARK, geoms: handles },
  ]);
}

/** Båren: et laken over noe som ikke skal ses for tydelig. */
export function gurney() {
  const sheet = new THREE.BoxGeometry(0.62, 0.3, 1.9, 6, 3, 18);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const hump = 0.5 + 0.5 * Math.sin((z + 0.95) * 1.65) + (z > 0.55 ? 0.35 : 0);
    if (y > 0) p.setY(i, y - 0.15 + 0.06 + 0.22 * hump * Math.max(0, 1 - (x / 0.31) ** 4));
  }
  sheet.computeVertexNormals();
  sheet.translate(0, 0.92, 0);
  const tex = propTextures();
  return parts([
    { color: '#e2e5e0', map: tex.vinylPad, geoms: [sheet] },
    { color: STEEL, map: tex.brushedSteel, arm: tex.steelArm, geoms: [box(0.66, 0.04, 2, 0, 0.8, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.03, 0.78, 0.03, x * 0.3, 0.39, z * 0.9)))] },
  ]);
}

