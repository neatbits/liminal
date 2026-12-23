// Selskapsrommene i lekelandet på Noclip 5 (gen/scene-party.js, core/object-catalog-places.js): ballonger som har steget opp mot
// taket, en vimpelrekke på veggen, papptallerkener, kopper og hatter dekket på bordet, kakeesken og skiltet på døren.
// Forsiden mot +z og bunnen i y = 0; veggting har baksiden mot veggen (z = 0).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture } from './props-story.js';

export const PARTY_COLORS = [
  ['#e8464f', '#f4c542', '#46a6e8'],
  ['#f28ab2', '#ffffff', '#9b7be0'],
  ['#4cc38a', '#f4c542', '#f2884a'],
  ['#46a6e8', '#e8464f', '#ffffff'],
  ['#9b7be0', '#4cc38a', '#f28ab2'],
  ['#f2884a', '#46a6e8', '#f4c542'],
];
const pal = (key) => PARTY_COLORS[+key.split(':')[1] % PARTY_COLORS.length] ?? PARTY_COLORS[0];

/** Ballonger (key balloons:v): et lodd på gulvet og tre–fire ballonger som har steget nesten helt opp, med snorene ned til loddet. */
export function balloons(key) {
  const colors = pal(key);
  const v = +key.split(':')[1] || 0;
  const tops = [[-0.18, 2.35, 0.05], [0.16, 2.5, -0.08], [0.02, 2.2, 0.2], [0.24, 2.28, 0.16]].slice(0, 3 + (v % 2));
  const byColor = colors.map(() => []);
  const strings = [];
  tops.forEach(([x, y, z], k) => {
    const b = new THREE.SphereGeometry(0.175, 18, 12).scale(1, 1.18, 1).translate(x, y, z);
    byColor[k % colors.length].push(b, new THREE.ConeGeometry(0.03, 0.05, 8).rotateX(Math.PI).translate(x, y - 0.215, z));
    const len = Math.hypot(x, y - 0.24, z);
    const s = new THREE.CylinderGeometry(0.003, 0.003, len, 4);
    s.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y - 0.24, z).normalize()));
    s.translate(x / 2, (y + 0.24) / 2, z / 2);
    strings.push(s);
  });
  return parts([
    ...colors.map((color, k) => ({ color, finish: 'paint', geoms: byColor[k] })).filter((g) => g.geoms.length),
    { color: '#f6f2ea', geoms: strings },
    { color: colors[0], finish: 'paint', geoms: [box(0.1, 0.14, 0.1, 0, 0.07, 0)] }, // folie-loddet
    { color: '#e6c86e', finish: 'brass', geoms: [box(0.11, 0.022, 0.11, 0, 0.15, 0), box(0.105, 0.142, 0.022, 0, 0.07, 0), box(0.022, 0.142, 0.105, 0, 0.07, 0)] },
  ]);
}

/** Vimpelrekke på veggen (key bunting:v): trekanter langs en snor som henger litt ned mellom to festepunkt. */
export function bunting(key) {
  const colors = pal(key);
  const byColor = colors.map(() => []);
  const cord = [];
  const n = 11;
  const W = 3;
  const sag = (t) => 0.42 - 0.22 * Math.sin(t * Math.PI);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const x = (t - 0.5) * W;
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.11, 0, 0, 0.11, 0, 0, 0, -0.24, 0, 0.11, 0, 0, -0.11, 0, 0, 0, -0.24, 0], 3));
    tri.computeVertexNormals();
    tri.translate(x, sag(t), 0.03 + (k % 2) * 0.004);
    byColor[k % colors.length].push(tri);
  }
  for (let k = 0; k < 16; k++) {
    const [t0, t1] = [k / 16, (k + 1) / 16];
    const [x0, x1] = [(t0 - 0.5) * W, (t1 - 0.5) * W];
    const [y0, y1] = [sag(t0), sag(t1)];
    const g = new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), 0.01, 0.01).rotateZ(Math.atan2(y1 - y0, x1 - x0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0.03);
    cord.push(g);
  }
  return parts([
    ...colors.map((color, k) => ({ color, overhang: true, geoms: byColor[k] })),
    { color: '#efe8da', overhang: true, geoms: cord },
  ]);
}

/** En papphatt: kjegle med dusk på toppen og liten kant nederst. */
function hatParts(out, poms, x, z, tilt = 0) {
  const g = new THREE.ConeGeometry(0.065, 0.17, 14).translate(0, 0.085, 0);
  const pom = new THREE.SphereGeometry(0.018, 8, 6).translate(0, 0.178, 0);
  if (tilt) { g.rotateZ(tilt); pom.rotateZ(tilt); }
  out.push(g.translate(x, 0, z));
  poms.push(pom.translate(x, 0, z));
}

/** Dekket bord (key partyset:v): blanke papptallerkener, kopper med sugerør, servietter, hatter med dusk og bordkort «RESERVED». */
export function partyset(key) {
  const colors = pal(key);
  const seats = [[-0.62, -0.26], [0, -0.26], [0.62, -0.26], [-0.62, 0.26], [0, 0.26], [0.62, 0.26]];
  const plates = [], cups = [[], []], hats = [[], []], napkins = [], poms = [], straws = [];
  seats.forEach(([x, z], k) => {
    const side = Math.sign(z);
    plates.push(cylinder(0.11, 0.012, x, 0.006, z, 20));
    cups[k % 2].push(new THREE.CylinderGeometry(0.035, 0.027, 0.09, 12).translate(x + 0.16, 0.045, z - side * 0.06));
    straws.push(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6).rotateZ(0.22 * (k % 2 ? 1 : -1)).translate(x + 0.17, 0.085, z - side * 0.06));
    napkins.push(box(0.1, 0.006, 0.1, x - 0.16, 0.004, z, 0.3));
    if (k !== 4) hatParts(hats[k % 2], poms, x + (k % 3) * 0.02 - 0.02, z + side * 0.02, k === 1 ? 1.4 : 0);
  });
  const card = canvasTexture(0.16, 0.08, (g, W, H) => {
    g.fillStyle = '#fbf8f0';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#5a4a3a';
    g.font = `bold ${Math.round(H * 0.34)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('RESERVED', W / 2, H * 0.4, W * 0.9);
    g.font = `${Math.round(H * 0.2)}px sans-serif`;
    g.fillText('tomorrow', W / 2, H * 0.76, W * 0.9);
  });
  const face = (s) => new THREE.PlaneGeometry(0.16, 0.08).rotateX(-0.45 * s).rotateY(s < 0 ? Math.PI : 0).translate(0, 0.04, 0.02 * s);
  return [
    ...parts([
      { color: '#fbfbf6', finish: 'paint', geoms: [...plates, ...poms] },
      { color: colors[0], finish: 'paint', geoms: cups[0] },
      { color: colors[1], geoms: [...cups[1], ...napkins, ...straws] },
      { color: colors[2], finish: 'paint', geoms: hats[0] },
      { color: colors[0], finish: 'paint', geoms: hats[1] },
    ]),
    ...parts([{ color: '#ffffff', map: card, geoms: [face(1), face(-1)] }]),
  ];
}

/** Kakeesken: hvit papp med gjennomsiktig cellofanvindu i lokket som viser en urørt bursdagskake med lys inni. */
export function cakebox() {
  const candles = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    candles.push(cylinder(0.005, 0.036, Math.cos(a) * 0.055, 0.106, Math.sin(a) * 0.055, 6));
  }
  return parts([
    // Eskesider og lokk-ramme rundt vindusåpningen (0,2 × 0,2 m).
    { color: '#f7f4ee', geoms: [
      box(0.34, 0.02, 0.34, 0, 0.01, 0),
      box(0.34, 0.13, 0.02, 0, 0.065, -0.16), box(0.34, 0.13, 0.02, 0, 0.065, 0.16),
      box(0.02, 0.13, 0.3, -0.16, 0.065, 0), box(0.02, 0.13, 0.3, 0.16, 0.065, 0),
      box(0.34, 0.012, 0.07, 0, 0.128, -0.135), box(0.34, 0.012, 0.07, 0, 0.128, 0.135),
      box(0.07, 0.012, 0.2, -0.135, 0.128, 0), box(0.07, 0.012, 0.2, 0.135, 0.128, 0),
    ] },
    // Urørt bursdagskake med rosa glasur, kremkant og små lys inni esken.
    { color: '#f4c2cc', finish: 'paint', geoms: [cylinder(0.105, 0.07, 0, 0.055, 0, 20)] },
    { color: '#fff6e8', geoms: [cylinder(0.11, 0.012, 0, 0.09, 0, 20)] },
    { color: '#46a6e8', geoms: candles },
    { color: '#e8464f', finish: 'paint', geoms: [box(0.35, 0.135, 0.03, 0, 0.066, 0), box(0.03, 0.135, 0.35, 0, 0.066, 0), box(0.1, 0.04, 0.05, -0.04, 0.15, 0, 0.6), box(0.1, 0.04, 0.05, 0.04, 0.15, 0, -0.6)] },
    { color: '#e4f2f8', glass: 0.28, geoms: [box(0.2, 0.004, 0.2, 0, 0.13, 0)] },
  ]);
}

const ROOMS = ['BALLOON ROOM', 'JUNGLE ROOM', 'OCEAN ROOM', 'SPACE ROOM', 'CASTLE ROOM', 'RAINBOW ROOM'];

/** Skiltet ved døren til et selskapsrom (key partysign:v): romnavnet og en lapp under: reservert i morgen. */
export function partysign(key) {
  const v = +key.split(':')[1] || 0;
  const colors = PARTY_COLORS[v % PARTY_COLORS.length];
  const map = canvasTexture(0.7, 0.42, (g, W, H) => {
    g.fillStyle = colors[0];
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff';
    g.fillRect(W * 0.04, H * 0.06, W * 0.92, H * 0.56);
    g.fillStyle = '#333038';
    g.font = `bold ${Math.round(H * 0.2)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(ROOMS[v % ROOMS.length], W / 2, H * 0.34, W * 0.86);
    g.fillStyle = '#fbf6d8';
    g.fillRect(W * 0.18, H * 0.68, W * 0.64, H * 0.26);
    g.fillStyle = '#4a4030';
    g.font = `${Math.round(H * 0.12)}px sans-serif`;
    g.fillText('Reserved · tomorrow', W / 2, H * 0.81, W * 0.6);
  });
  const face = new THREE.PlaneGeometry(0.7, 0.42).translate(0, 0.21, 0.019); // 4 mm foran skiltet: 1 mm flimret på avstand
  return [
    ...parts([{ color: '#ffffff', geoms: [box(0.72, 0.44, 0.03, 0, 0.21, 0)] }]),
    ...parts([{ color: '#ffffff', map, geoms: [face] }]),
  ];
}
