// Gjenstandene ved kassa, i sikkerhetskontrollen og i fotoautomaten (core/object-catalog-seam.js, gen/seam-pieces.js). Forsiden mot
// +z, bunnen i y = 0. Ingen varemerker: skiltene og klistremerkene er egne.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture } from './props-story.js';
import { plane, rod, label, seeded } from './props-seam-kit.js';

const STEEL = '#a8adb0';
const DARK = '#232528';

/** Kassa (key checkout:n): disken, rullebåndet med skillepinnen, skanneren som lyser rødt, posebordet, terminalen og kasselyset med nummeret. */
export function checkout(key) {
  const n = +key.split(':')[1] || 3;
  const lamp = label(`lane:${n}`, 0.22, 0.22, '#f4f1ea', [{ text: String(n), size: 0.78, y: 0.55, color: '#c3202a' }]);
  return parts([
    { color: '#d9d5cc', geoms: [box(3.6, 0.74, 0.86, 0, 0.47, 0)] },
    { color: '#3a3a3a', geoms: [box(3.56, 0.1, 0.8, 0, 0.05, 0.02)] },
    { color: '#b3ada2', geoms: [box(3.6, 0.04, 0.9, 0, 0.86, 0)] },
    { color: '#18191a', geoms: [box(1.45, 0.02, 0.5, -1.05, 0.89, 0.08), cylinder(0.03, 0.5, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(-0.33, 0.885, 0.08)] },
    { color: STEEL, geoms: [box(1.5, 0.04, 0.03, -1.05, 0.9, 0.35), box(1.5, 0.04, 0.03, -1.05, 0.9, -0.19), box(1.2, 0.02, 0.62, 1.1, 0.89, 0.06), box(1.2, 0.06, 0.02, 1.1, 0.92, 0.38)] },
    { color: '#c3202a', unlit: true, geoms: [box(0.3, 0.004, 0.26, 0.05, 0.882, 0.1)] },
    { color: '#2d3034', geoms: [box(0.35, 0.22, 0.08, 0.05, 0.99, -0.14), box(0.04, 0.04, 0.4, -1.4, 0.92, 0.08), rod(0.012, [0.62, 0.88, 0.38], [0.62, 1.06, 0.38]), box(0.09, 0.16, 0.05, 0.62, 1.13, 0.38)] },
    { color: '#7fd1a4', unlit: true, geoms: [box(0.06, 0.05, 0.005, 0.62, 1.17, 0.406)] },
    { color: '#5d6266', geoms: [rod(0.025, [-1.7, 0.88, -0.33], [-1.7, 2.0, -0.33])] },
    { color: '#ffffff', map: lamp, unlit: true, geoms: [box(0.22, 0.22, 0.22, -1.7, 2.11, -0.33)] },
  ]);
}

/** Godterihylla ved kassa: fire skrå hyller med små, fargerike esker. */
export function candyrack() {
  const rand = seeded(11);
  const boxes = [[], [], [], []];
  for (let s = 0; s < 4; s++) {
    for (let x = -0.82; x < 0.8; x += 0.11) {
      const h = 0.12 + rand() * 0.08;
      boxes[Math.floor(rand() * 4)].push(box(0.09, h, 0.06, x + 0.05, 0.12 + s * 0.3 + h / 2, 0.06 + rand() * 0.04));
    }
  }
  const shelves = [];
  for (let s = 0; s < 4; s++) shelves.push(box(1.76, 0.02, 0.36, 0, 0.11 + s * 0.3, 0.04));
  return parts([
    { color: '#3b3e41', geoms: [...shelves, box(1.8, 1.3, 0.04, 0, 0.65, -0.2), box(0.03, 1.3, 0.42, -0.885, 0.65, 0), box(0.03, 1.3, 0.42, 0.885, 0.65, 0)] },
    ...['#d8342c', '#f2c230', '#2f7fc0', '#e7e1d2'].map((color, k) => ({ color, geoms: boxes[k] })),
  ]);
}

/** Handlekurvene i en stabel ved inngangen til kassa: røde, med hull i siden og håndtak. */
export function basketstack() {
  const map = canvasTexture(0.5, 0.6, (g, W, H) => {
    g.fillStyle = '#c42a22';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#7a1612';
    for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) g.fillRect((x + 0.25) * (W / 5), (y + 0.3) * (H / 6), W / 10, H / 18);
  });
  return parts([
    { color: '#ffffff', map, geoms: [box(0.48, 0.58, 0.36, 0, 0.29, 0)] },
    { color: '#2b2b2b', geoms: [rod(0.01, [-0.2, 0.58, 0], [-0.1, 0.62, 0]), rod(0.01, [0.1, 0.62, 0], [0.2, 0.58, 0]), rod(0.01, [-0.1, 0.62, 0], [0.1, 0.62, 0])] },
  ]);
}

/** Bordet med de grå plastkassene i en stabel. */
export function traytable() {
  const trays = [];
  for (let k = 0; k < 7; k++) trays.push(box(0.56, 0.05, 0.4, 0, 0.78 + k * 0.045, 0));
  return parts([
    { color: STEEL, geoms: [box(0.6, 0.03, 0.45, 0, 0.75, 0), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => rod(0.015, [sx * 0.27, 0, sz * 0.19], [sx * 0.27, 0.74, sz * 0.19])))] },
    { color: '#868b91', geoms: trays },
  ]);
}

/** Lampen på toppen av portalen (key detlamp:1 grønn): view3d/seam-pieces.js viser den et øyeblikk når man går gjennom. */
export function detlamp(key) {
  const green = key.split(':')[1] === '1';
  return parts([{ color: green ? '#4dff7a' : '#ff3b30', unlit: true, geoms: [box(0.24, 0.06, 0.085, 0, 0.03, 0)] }]);
}

/** En glassvegg på føtter, med stålstolper i endene. */
export function secscreen() {
  return parts([
    { color: '#d6e6ea', glass: 0.24, geoms: [box(0.86, 1.2, 0.012, 0, 0.7, 0)] },
    { color: STEEL, geoms: [box(0.04, 1.3, 0.04, -0.43, 0.65, 0), box(0.04, 1.3, 0.04, 0.43, 0.65, 0), box(0.06, 0.02, 0.3, -0.43, 0.01, 0), box(0.06, 0.02, 0.3, 0.43, 0.01, 0)] },
  ]);
}

const RED = '#b8312f';
const CREAM = '#efe6d2';

/** Fotostripen: fire grå ruter på hvitt papir, uskarpe skygger (ingen ansikter). */
const strip = () => canvasTexture(0.12, 0.42, (g, W, H) => {
  g.fillStyle = '#f6f3ec';
  g.fillRect(0, 0, W, H);
  for (let k = 0; k < 4; k++) {
    const y = H * (0.03 + k * 0.24);
    const grad = g.createRadialGradient(W / 2, y + H * 0.12, 2, W / 2, y + H * 0.12, W * 0.45);
    grad.addColorStop(0, '#8d8f93');
    grad.addColorStop(1, '#3e4044');
    g.fillStyle = grad;
    g.fillRect(W * 0.1, y, W * 0.8, H * 0.21);
  }
});

/** Fronten på fotoautomaten (rundt døråpningen): rød og kremhvit, lysskiltet, fotostripen som viser hva man får, og myntinnkastet. */
export function boothfront() {
  const sign = label('photo', 1.5, 0.3, '#b8312f', [{ text: 'PHOTO', size: 0.7, y: 0.56, color: '#fff7e6' }]);
  const poses = label('poses', 0.3, 0.12, CREAM, [{ text: '4 POSES', size: 0.55, y: 0.55, color: '#7a1d1b' }]);
  return parts([
    { color: RED, geoms: [box(0.3, 2.5, 0.06, -0.65, 1.25, 0), box(0.3, 2.5, 0.06, 0.65, 1.25, 0), box(1.0, 0.4, 0.06, 0, 2.3, 0)] },
    { color: CREAM, geoms: [box(0.3, 0.9, 0.065, -0.65, 0.45, 0), box(0.3, 0.9, 0.065, 0.65, 0.45, 0)] },
    { color: '#ffffff', map: sign, unlit: true, geoms: [plane(1.5, 0.3, 0, 2.32, 0.036)] },
    { color: '#ffffff', map: poses, geoms: [plane(0.24, 0.1, 0.65, 1.86, 0.036)] },
    { color: '#ffffff', map: strip(), geoms: [plane(0.12, 0.42, 0.65, 1.5, 0.036)] },
    { color: '#9aa0a4', geoms: [box(0.12, 0.18, 0.04, -0.65, 1.15, 0.04), box(1.0, 0.03, 0.03, 0, 2.08, 0)] },
    { color: DARK, geoms: [box(0.02, 0.06, 0.045, -0.65, 1.18, 0.045)] },
  ]);
}

/** Forhenget: tykt stoff i folder (en tekstur med skygger), skjøvet til siden av view3d/seam-pieces.js. */
export function boothcurtain() {
  const map = canvasTexture(0.98, 0.5, (g, W, H) => {
    for (let x = 0; x < W; x++) {
      const f = 0.55 + 0.45 * Math.sin((x / W) * Math.PI * 14);
      g.fillStyle = `rgb(${Math.round(40 + f * 30)},${Math.round(46 + f * 30)},${Math.round(70 + f * 38)})`;
      g.fillRect(x, 0, 1, H);
    }
  });
  return parts([{ color: '#ffffff', map, geoms: [box(0.98, 1.98, 0.03, 0, 0.99, 0)] }]);
}

/** Inne i automaten (bredden langs x, gjennomgangen langs z): mørke vegger, taket med lyset, kameraet med blitsen og et klappsete. */
export function boothinside() {
  const look = label('look', 0.3, 0.06, '#1d1f24', [{ text: 'LOOK HERE', size: 0.7, y: 0.55, color: '#ffb347' }]);
  const lens = new THREE.CylinderGeometry(0.05, 0.05, 0.02, 20);
  lens.rotateZ(Math.PI / 2);
  lens.translate(-0.355, 1.4, -0.35);
  return parts([
    { color: '#3a3f4a', geoms: [box(0.02, 2.05, 2.0, -0.485, 1.025, 0), box(0.02, 2.05, 2.0, 0.485, 1.025, 0), box(1.0, 0.04, 2.0, 0, 2.08, 0)] },
    { color: '#fff8ee', unlit: true, geoms: [box(0.6, 0.01, 0.4, 0, 2.055, -0.4), box(0.005, 0.12, 0.3, -0.358, 1.68, -0.35)] },
    { color: '#1d1f24', geoms: [box(0.12, 0.5, 0.5, -0.42, 1.35, -0.35), box(0.18, 0.04, 0.35, 0.39, 0.5, -0.35), box(0.04, 0.3, 0.04, 0.46, 0.36, -0.35)] },
    { color: '#08090a', geoms: [lens] },
    { color: '#ffffff', map: look, unlit: true, geoms: [plane(0.3, 0.06, 0, 0, 0, Math.PI / 2).translate(-0.359, 1.08, -0.35)] },
    { color: '#26282c', geoms: [box(0.96, 0.01, 1.96, 0, 0.005, 0)] },
  ]);
}

/** Baksiden av automaten: samme kasse, og en fotostripe som stikker ut av luka. */
export function boothback() {
  return parts([
    { color: RED, geoms: [box(0.3, 2.5, 0.06, -0.65, 1.25, 0), box(0.3, 2.5, 0.06, 0.65, 1.25, 0), box(1.0, 0.4, 0.06, 0, 2.3, 0)] },
    { color: CREAM, geoms: [box(0.3, 0.9, 0.065, -0.65, 0.45, 0), box(0.3, 0.9, 0.065, 0.65, 0.45, 0)] },
    { color: DARK, geoms: [box(0.18, 0.05, 0.04, 0.65, 1.1, 0.04)] },
    { color: '#ffffff', map: strip(), geoms: [plane(0.05, 0.17, 0.65, 1.02, 0.062)] },
  ]);
}
