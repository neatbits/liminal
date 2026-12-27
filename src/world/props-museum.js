// Museet i Noclip 83 (core/object-catalog-museum.js): sokler der tingene er borte, veggene med bleke merker etter bildene,
// hvalskjelettet i taket og den siste, opplyste monteren med et brev i. Forsiden mot +z, bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { label, plane, rod, seeded } from './props-seam-kit.js';
import { canvasTexture } from './props-story.js';

const variant = (key) => +key.split(':')[1] || 0;
const STONE = '#c9c6bd', SHADE = '#a3a098', BONE = '#d2c7ab', DARK = '#2a2b2e';

const base = (h) => [
  { color: SHADE, geoms: [box(0.9, 0.1, 0.9, 0, 0.05, 0)] },
  { color: STONE, geoms: [box(0.78, h - 0.16, 0.78, 0, 0.1 + (h - 0.16) / 2, 0), box(0.86, 0.06, 0.86, 0, h - 0.03, 0)] },
];
const plate = (id, text) => ({ color: '#ffffff', map: label(`museum:${id}`, 0.3, 0.12, '#b79a5b', [{ text, size: 0.27, y: 0.52, color: '#2b2214' }]), geoms: [plane(0.3, 0.12, 0, 0.78, 0.394)] });
const glassBox = (y, h) => ({ color: '#dfeef0', glass: 0.16, geoms: [box(0.72, h, 0.72, 0, y + h / 2, 0)] });
const edges = (y, h) => ({ color: DARK, finish: 'steel', geoms: [-0.36, 0.36].flatMap((x) => [-0.36, 0.36].map((z) => box(0.016, h, 0.016, x, y + h / 2, z))) });

const PLATES = ['ON LOAN', 'REMOVED', 'UNKNOWN', 'RETURNED'];

/** Sokkelen (key museumplinth:v): en ring i støvet, et tomt glass, eller bronseføttene til noe som ble tatt. */
export function museumplinth(key) {
  const v = variant(key), kind = v % 3, H = 1;
  const out = [...base(H), plate(PLATES[v % PLATES.length], PLATES[v % PLATES.length])];
  if (kind === 0) out.push({ color: '#e6e3da', geoms: [new THREE.CylinderGeometry(0.21, 0.21, 0.004, 28).translate(0.03, H + 0.002, -0.02)] });
  if (kind === 1) out.push(glassBox(H, 0.52), edges(H, 0.52));
  if (kind === 2) {
    const feet = [];
    for (const [x, z, h] of [[-0.1, 0.05, 0.3], [0.1, -0.04, 0.22]]) feet.push(box(0.1, 0.07, 0.26, x, H + 0.035, z + 0.05), cylinder(0.045, h, x, H + h / 2, z - 0.03, 10));
    out.push({ color: '#6b5a3a', finish: 'brass', geoms: feet });
  }
  return parts(out);
}

/** Den siste monteren: lyset på, og et brettet brev på en skrå plate. */
export function lettercase() {
  const H = 1, slope = new THREE.PlaneGeometry(0.3, 0.22).rotateX(-1.15).translate(0, H + 0.13, 0.01);
  const paper = canvasTexture(0.3, 0.22, (g, w, h) => {
    g.fillStyle = '#f4ecd8';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60, 52, 70, 0.75)';
    g.lineWidth = Math.max(1, h * 0.012);
    const rand = seeded(83);
    for (let y = h * 0.16; y < h * 0.86; y += h * 0.1) {
      g.beginPath();
      g.moveTo(w * 0.1, y);
      for (let x = w * 0.1; x < w * (0.72 + rand() * 0.18); x += w * 0.03) g.lineTo(x, y + (rand() - 0.5) * h * 0.035);
      g.stroke();
    }
    g.fillStyle = 'rgba(0, 0, 0, 0.09)';
    g.fillRect(w * 0.5, 0, w * 0.006, h);
  });
  return parts([
    ...base(H),
    plate('letter', 'LETTER, FOUND'),
    { color: '#3a2430', geoms: [box(0.5, 0.02, 0.5, 0, H + 0.01, 0), box(0.34, 0.16, 0.06, 0, H + 0.07, -0.07)] },
    { color: '#ffffff', map: paper, geoms: [slope] },
    glassBox(H, 0.66),
    edges(H, 0.66),
    { color: DARK, finish: 'steel', geoms: [box(0.76, 0.05, 0.76, 0, H + 0.685, 0)] },
    { color: '#ffe9c4', unlit: true, geoms: [box(0.5, 0.012, 0.06, 0, H + 0.652, 0.24)] },
  ]);
}

// Merkene etter bildene: [x, y (midten), bredde, høyde] på en flate på 3,4 × 2,6 m.
const HANGS = [
  [[-0.95, 1.6, 1.1, 1.4], [0.75, 1.62, 1.3, 0.9]],
  [[0, 1.6, 2.5, 1.5]],
  [[-1.15, 1.65, 0.6, 0.8], [-0.35, 1.65, 0.6, 0.8], [0.45, 1.65, 0.6, 0.8], [1.2, 1.65, 0.5, 0.8]],
  [[-0.8, 1.55, 0.9, 1.5], [0.7, 1.85, 0.7, 0.6], [0.7, 1.05, 0.7, 0.6]],
];

/** Den frittstående bildeveggen (key museumpanel:v): lyse felt der bildene hang, med krok, skygge i kanten og en liten lapp. */
export function museumpanel(key) {
  const hang = HANGS[variant(key) % HANGS.length], W = 3.4, H = 2.6;
  const map = canvasTexture(W, H, (g, w, h) => {
    const k = w / W;
    g.fillStyle = '#b3ada0';
    g.fillRect(0, 0, w, h);
    const rand = seeded(variant(key) + 5);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(70, 62, 50, ${0.02 + rand() * 0.03})`;
      g.fillRect(rand() * w, rand() * h, (0.02 + rand() * 0.1) * w, h * (0.1 + rand() * 0.5));
    }
    for (const [x, y, bw, bh] of hang) {
      const [px, py] = [(x + W / 2 - bw / 2) * k, (H - y - bh / 2 + 0.15) * k];
      g.fillStyle = 'rgba(52, 44, 34, 0.42)';
      g.fillRect(px - 0.03 * k, py - 0.03 * k, (bw + 0.06) * k, (bh + 0.06) * k);
      g.fillStyle = '#e2dccd';
      g.fillRect(px, py, bw * k, bh * k);
      g.fillStyle = '#f1efe8';
      g.fillRect(px + bw * k + 0.07 * k, py + bh * k - 0.12 * k, 0.12 * k, 0.08 * k);
    }
  });
  const hooks = hang.map(([x, y, , bh]) => [x, y + bh / 2 - 0.05]);
  return parts([
    { color: '#ffffff', map, geoms: [plane(W, H, 0, H / 2 + 0.15, 0.111), plane(W, H, 0, H / 2 + 0.15, -0.111, Math.PI)] },
    { color: '#8f897d', geoms: [box(W + 0.2, 0.15, 0.5, 0, 0.075, 0), box(W, 0.1, 0.22, 0, H + 0.2, 0), ...[-1, 1].map((s) => box(0.1, H + 0.1, 0.22, s * (W / 2 + 0.05), H / 2 + 0.2, 0))] },
    { color: DARK, finish: 'steel', geoms: hooks.flatMap(([x, y]) => [box(0.03, 0.06, 0.03, x, y, 0.125), box(0.03, 0.06, 0.03, -x, y, -0.125)]) },
  ]);
}

/** Et bein langs en bue gjennom punktene. */
const bone = (points, r, seg = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, 6);

/** Hvalskjelettet, elleve meter langs x med hodet mot −x, i vaiere fra taket (øverst i y = 3,6). */
export function whalebones() {
  const spineY = (x) => 1.95 + 0.012 * (x + 1) ** 2;
  const bones = [], wires = [];
  for (let k = 0; k < 40; k++) { // ryggvirvlene, mindre mot halen
    const x = -2.7 + k * 0.205, s = 1 - (k / 40) ** 2 * 0.72;
    bones.push(box(0.15, 0.2 * s, 0.24 * s, x, spineY(x), 0), box(0.06, 0.3 * s, 0.03, x + 0.04, spineY(x) + 0.2 * s, 0), box(0.07, 0.035, 0.62 * s, x, spineY(x), 0));
  }
  for (let k = 0; k < 13; k++) { // ribbeina
    const x = -2.5 + k * 0.3, y = spineY(x), s = Math.sin(((k + 2) / 16) * Math.PI), d = 0.55 + 0.95 * s;
    for (const side of [-1, 1]) bones.push(bone([[x, y, side * 0.1], [x + 0.08, y - 0.12 * d, side * 0.75 * s], [x + 0.22, y - 0.62 * d, side * 1.08 * s], [x + 0.42, y - 1.05 * d, side * 0.62 * s]], 0.036));
  }
  // Skallen: hjernekassen, den lange, buede overkjeven og de to bena i underkjeven.
  bones.push(new THREE.SphereGeometry(0.5, 14, 10).scale(1.05, 0.72, 1.15).translate(-3.05, 1.98, 0));
  for (const side of [-1, 1]) {
    bones.push(bone([[-3.2, 2.08, side * 0.42], [-4.2, 2.2, side * 0.36], [-5.1, 1.95, side * 0.2], [-5.62, 1.6, side * 0.04]], 0.085, 16));
    bones.push(bone([[-3.0, 1.62, side * 0.6], [-3.9, 1.22, side * 0.86], [-4.9, 1.16, side * 0.6], [-5.6, 1.36, side * 0.06]], 0.075, 16));
    // Luffene: skulderblad, arm og fire fingre.
    bones.push(bone([[-2.35, 1.5, side * 0.85], [-2.1, 1.05, side * 1.1]], 0.07, 4));
    for (let f = 0; f < 4; f++) bones.push(bone([[-2.1, 1.05, side * 1.1], [-1.8 + f * 0.13, 0.72 - f * 0.02, side * 1.18], [-1.45 + f * 0.2, 0.42 + f * 0.09, side * 1.22]], 0.026, 6));
  }
  for (const x of [-4.4, -2.4, 0.4, 3.2]) for (const z of [-0.28, 0.28]) wires.push(rod(0.007, [x, (x < -3 ? 2.2 : spineY(x)) + 0.05, z * 0.6], [x, 3.6, z], 5));
  return parts([{ color: BONE, geoms: bones }, { color: '#5b5f63', finish: 'steel', geoms: wires }]);
}
