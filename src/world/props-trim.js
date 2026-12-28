// Det som deler opp de store salene (gen/hall-trim.js): pilastre langs veggene, bjelker under taket og ventilasjonskanaler. Høyden
// og lengden følger rommet (propKey i props.js), fargene følger temaet. Lange flater er delt opp, så det bakte lyset får trinn.
import * as THREE from 'three';
import { box, parts } from './props-geo.js';
import { rod } from './props-seam-kit.js';

/** [flaten, listene] per tema; andre temaer får PLAIN. */
const STYLES = {
  airport: ['#bcc2c6', '#6f787f'], supermarket: ['#bfc8c6', '#b4473f'], hotel: ['#6a4027', '#b08a4a'], backrooms: ['#bda94f', '#8f7f38'],
  school: ['#cfccba', '#4d7466'], ward: ['#d3d8ce', '#8f7a56'], arcade: ['#2b2542', '#7c55a2'], mall: ['#ddd3c2', '#b08d4e'],
  playroom: ['#e8dabd', '#d0584a'], office: ['#b4b9bb', '#4a5d70'], library: ['#6b472c', '#a98a55'],
};
const PLAIN = ['#b8b8b2', '#7a7a74'];
export const styleOf = (theme) => STYLES[theme] ?? PLAIN;

const long = (w, h, d, x, y, z, nx, ny) => new THREE.BoxGeometry(w, h, d, Math.max(1, nx), Math.max(1, ny), 1).translate(x, y, z);

/** En pilaster mot veggen fra gulv til tak (key pilaster:<tema>:<høyde i dm>): sokkel, skaft med to riller og kapitél. */
export function pilaster(key) {
  const [, theme, dm] = key.split(':'), [face, trim] = styleOf(theme), H = Math.max(2, +dm / 10);
  const shaft = H - 0.55;
  const mat = theme === 'hotel' || theme === 'library' ? 'wood' : 'paint';
  return parts([
    { color: trim, finish: mat, geoms: [box(0.56, 0.3, 0.22, 0, 0.15, 0)] },
    { color: face, finish: mat, overhang: true, geoms: [long(0.46, shaft, 0.15, 0, 0.3 + shaft / 2, -0.03, 1, Math.round(H))] },
    { color: trim, finish: mat, overhang: true, geoms: [-0.12, 0.12].map((x) => long(0.035, shaft - 0.3, 0.012, x, 0.3 + shaft / 2, 0.05, 1, Math.round(H))) },
    { color: trim, finish: mat, overhang: true, geoms: [box(0.52, 0.07, 0.19, 0, H - 0.23, -0.01), box(0.6, 0.18, 0.22, 0, H - 0.1, 0)] },
  ]);
}

/** En bjelke under taket (key ceilingbeam:<tema>:<lengde i m>), langs x, med en list langs hver underkant. */
export function ceilingbeam(key) {
  const [, theme, m] = key.split(':'), [face, trim] = styleOf(theme), L = Math.max(1, +m);
  const mat = theme === 'hotel' || theme === 'library' ? 'wood' : 'paint';
  return parts([
    { color: face, finish: mat, geoms: [box(0.9, 0.44, 0.3, 0, 0.23, 0)] },
    { color: face, finish: mat, overhang: true, geoms: [long(L, 0.44, 0.3, 0, 0.23, 0, Math.round(L), 1)] },
    { color: trim, finish: mat, overhang: true, geoms: [-1, 1].map((s) => long(L, 0.06, 0.05, 0, 0.05, s * 0.16, Math.round(L), 1)) },
  ]);
}

/** En rund ventilasjonskanal i stropper under bjelkene (key duct:<lengde i m>), langs x, med skjøter og rister. */
export function duct(key) {
  const L = Math.max(2, +key.split(':')[1]), R = 0.27, y = 0.29;
  const tube = (r, l, x, seg) => new THREE.CylinderGeometry(r, r, l, 14, seg, false).rotateZ(Math.PI / 2).translate(x, y, 0);
  const rings = [], grilles = [], straps = [];
  for (let x = -L / 2 + 1; x < L / 2; x += 2) {
    rings.push(tube(R + 0.018, 0.05, x, 1));
    straps.push(rod(0.008, [x, y + R, 0], [x, 1, 0], 5));
  }
  for (let x = -L / 2 + 2; x < L / 2 - 1; x += 4) for (const s of [-1, 1]) grilles.push(box(0.7, 0.13, 0.03, x, y - 0.1, s * (R - 0.015)));
  return parts([
    { color: '#9ba3a6', finish: 'steel', geoms: [box(0.5, 0.02, 0.5, 0, y, 0)] },
    { color: '#a9b1b4', finish: 'steel', overhang: true, geoms: [tube(R, L, 0, Math.round(L))] },
    { color: '#8b9396', finish: 'steel', overhang: true, geoms: [...rings, ...straps] },
    { color: '#30363a', finish: 'steel', overhang: true, geoms: grilles },
  ]);
}
