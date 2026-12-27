// Ting på sykehuset (core/object-catalog-dress.js): forhenget mellom sengene, dryppstativet, panelet over sengen og vaktskranken.
// Forsiden mot +z.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { label, plane, rod } from './props-seam-kit.js';
import { sphere } from './props-boutique.js';

/** Forhenget mellom to senger, 2,2 m langt (langs x), på skinne; o.v 1: trukket halvveis til side. */
export function bedcurtain(key) {
  const half = +key.split(':')[1] % 2 === 1, L = 2.2, w = half ? 0.9 : 2.1, folds = half ? 11 : 13;
  const g = new THREE.PlaneGeometry(w, 1.72, folds * 6, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(((p.getX(i) + w / 2) / w) * folds * Math.PI * 2) * (half ? 0.075 : 0.045) * (1.1 - p.getY(i) * 0.12));
  g.computeVertexNormals();
  g.translate(half ? -L / 2 + 0.5 : 0, 1.2, 0);
  const back = g.clone();
  back.index.array.reverse();
  back.attributes.normal.array.forEach((n, i, a) => { a[i] = -n; });
  return parts([
    { color: '#8fb8ae', geoms: [g, back] },
    { color: '#c4cacc', finish: 'steel', geoms: [rod(0.014, [-L / 2, 2.09, 0], [L / 2, 2.09, 0]), ...[-1, 1].flatMap((s) => [rod(0.016, [s * L / 2, 0.02, 0], [s * L / 2, 2.1, 0]), rod(0.014, [s * L / 2, 0.02, -0.18], [s * L / 2, 0.02, 0.18])])] },
  ]);
}

/** Dryppstativet: fem hjul, to poser og en slange som ikke går noe sted. */
export function ivstand() {
  const feet = Array.from({ length: 5 }, (_, k) => rod(0.012, [0, 0.09, 0], [Math.cos(k * 1.257) * 0.25, 0.05, Math.sin(k * 1.257) * 0.25], 6));
  const wheels = Array.from({ length: 5 }, (_, k) => sphere(0.026, Math.cos(k * 1.257) * 0.25, 0.026, Math.sin(k * 1.257) * 0.25, 1, 8));
  return parts([
    { color: '#c9ced1', finish: 'chrome', geoms: [...feet, cylinder(0.012, 1.85, 0, 1.0, 0, 10), rod(0.008, [-0.17, 1.9, 0], [0.17, 1.9, 0], 6)] },
    { color: '#2a2d30', geoms: wheels },
    { color: '#dfe9ea', geoms: [box(0.13, 0.22, 0.035, -0.14, 1.75, 0), box(0.11, 0.17, 0.03, 0.14, 1.78, 0)] },
    { color: '#4f86b0', geoms: [box(0.09, 0.05, 0.002, -0.14, 1.77, 0.019), box(0.12, 0.17, 0.08, 0.05, 1.25, 0.05)] },
    { color: '#e9eef0', geoms: [rod(0.004, [-0.14, 1.64, 0], [-0.05, 1.1, 0.06], 4), rod(0.004, [-0.05, 1.1, 0.06], [-0.2, 0.75, 0.1], 4)] },
  ]);
}

/** Panelet over sengen: lyslist, uttak for oksygen og strøm, ringesnor og et lite nummer (o.v). */
export function bedpanel(key) {
  const n = +key.split(':')[1] || 1;
  const map = label(`bed:${n}`, 0.18, 0.18, '#f2f0e6', [{ text: String(n), size: 0.7, y: 0.54, color: '#35524c' }]);
  return parts([
    { color: '#dfe2dc', geoms: [box(1.6, 0.26, 0.07, 0, 0.16, 0)] },
    { color: '#8f7a56', geoms: [box(1.62, 0.03, 0.09, 0, 0.02, 0)] },
    { color: '#fff3d6', unlit: true, geoms: [box(1.2, 0.05, 0.04, 0, 0.315, 0.01)] },
    { color: '#2f3538', geoms: [-0.1, 0.02, 0.14].map((x) => box(0.07, 0.07, 0.01, x, 0.15, 0.037)) },
    { color: '#3f7fb8', geoms: [box(0.08, 0.08, 0.03, 0.42, 0.15, 0.045)] },
    { color: '#e9e4d4', geoms: [box(0.08, 0.08, 0.03, 0.56, 0.15, 0.045)] },
    { color: '#c8443d', geoms: [rod(0.004, [-0.3, 0.12, 0.04], [-0.32, -0.2, 0.05], 4), box(0.03, 0.05, 0.03, -0.32, -0.22, 0.05)] },
    { color: '#ffffff', map, geoms: [plane(0.18, 0.18, -0.62, 0.16, 0.037)] },
  ]);
}

/** Vaktskranken: en vinkel med høy front, to skjermer med rolige kurver, telefonhylle og lyskasse med VAKT på engelsk. */
export function nursestation() {
  const pulse = label('pulse', 0.42, 0.28, '#06140f', [{ text: '––––––', size: 0.5, y: 0.45, color: '#4fe09a' }, { text: 'BED 0', size: 0.18, y: 0.82, color: '#a9d8c4' }]);
  const map = label('nurses', 1.6, 0.3, '#2f6d62', [{ text: 'NURSES', size: 0.66, y: 0.54, color: '#f1f6ee' }]);
  return parts([
    { color: '#dcdfd6', geoms: [box(3, 1.08, 0.2, 0, 0.54, 0.5), box(0.2, 1.08, 1.0, -1.4, 0.54, -0.1), box(0.2, 1.08, 1.0, 1.4, 0.54, -0.1)] },
    { color: '#9c7b50', geoms: [box(3.1, 0.045, 0.34, 0, 1.1, 0.48), box(2.6, 0.04, 0.6, 0, 0.74, 0.1), box(3.02, 0.12, 0.01, 0, 0.62, 0.605)] },
    { color: '#3a4346', geoms: [box(3, 0.1, 0.18, 0, 0.05, 0.5), ...[-0.6, 0.5].flatMap((x) => [box(0.46, 0.32, 0.04, x, 1.02, 0.18), cylinder(0.02, 0.14, x, 0.82, 0.18, 8)]), box(0.2, 0.06, 0.18, 1.0, 0.79, 0.05), ...[-0.7, 0.7].map((x) => rod(0.012, [x, 1.1, 0.5], [x, 2.0, 0.5], 6)), box(1.68, 0.36, 0.1, 0, 2.15, 0.5)] },
    { color: '#ffffff', map: pulse, unlit: true, geoms: [-0.6, 0.5].map((x) => plane(0.42, 0.28, x, 1.02, 0.158, Math.PI)) },
    { color: '#ffffff', map, unlit: true, geoms: [plane(1.6, 0.3, 0, 2.15, 0.553), plane(1.6, 0.3, 0, 2.15, 0.447, Math.PI)] },
  ]);
}
