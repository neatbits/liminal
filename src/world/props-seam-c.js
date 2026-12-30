// Gjenstandene på scenen, ved rulleporten, i speilgangen og i trappene (core/object-catalog-seam.js, gen/seam-pieces.js). Forsiden
// mot +z, bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture } from './props-story.js';
import { plane, rod, label, seeded } from './props-seam-kit.js';

const GOLD = '#b8913a';
const VELVET = '#6a0f18';

/** Tauene bak scenen: rekkverket med naglene, tau fra taket og noen sandsekker som henger i dem. */
export function flyrail() {
  const ropes = [], pins = [], bags = [];
  const rand = seeded(7);
  for (let k = 0; k < 9; k++) {
    const x = -1.0 + k * 0.25;
    ropes.push(rod(0.012, [x, 1.1, 0.05], [x, 3.0, 0.05], 6));
    pins.push(rod(0.014, [x, 0.95, 0.12], [x, 1.25, 0.12], 6));
    if (rand() > 0.55) bags.push(box(0.14, 0.32, 0.14, x, 1.6 + rand() * 1.0, 0.05));
  }
  return parts([
    { color: '#5b5f62', geoms: [rod(0.03, [-1.1, 1.05, 0.12], [1.1, 1.05, 0.12]), box(0.06, 1.1, 0.25, -1.08, 0.55, 0), box(0.06, 1.1, 0.25, 1.08, 0.55, 0)] },
    { color: '#8a6a44', geoms: [box(2.2, 0.06, 0.08, 0, 1.15, 0.12), ...pins] },
    { color: '#cdbb94', geoms: ropes },
    { color: '#9c8a6a', geoms: bags },
  ]);
}

/** Spøkelseslyset: en naken pære i et trådbur på en stang med trefot – står på når teatret er tomt (lyser: glow i katalogen). */
export function ghostlight() {
  const legs = [0, 2.1, 4.2].map((a) => rod(0.012, [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], [0, 0.35, 0]));
  const cage = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    cage.push(rod(0.004, [0, 1.5, 0], [Math.cos(a) * 0.08, 1.62, Math.sin(a) * 0.08], 4), rod(0.004, [Math.cos(a) * 0.08, 1.62, Math.sin(a) * 0.08], [0, 1.74, 0], 4));
  }
  const bulb = new THREE.SphereGeometry(0.055, 14, 10);
  bulb.translate(0, 1.62, 0);
  return parts([
    { color: '#2a2b2d', geoms: [...legs, rod(0.014, [0, 0.35, 0], [0, 1.5, 0]), ...cage] },
    { color: '#ffe2a8', unlit: true, geoms: [bulb] },
  ]);
}

/** Folder i fløyel: lysere og mørkere striper. */
const folds = () => canvasTexture(1.6, 0.6, (g, W, H) => {
  for (let x = 0; x < W; x++) {
    const f = 0.5 + 0.5 * Math.sin((x / W) * Math.PI * 18 + Math.sin(x * 0.05));
    g.fillStyle = `rgb(${Math.round(70 + f * 60)},${Math.round(8 + f * 12)},${Math.round(16 + f * 16)})`;
    g.fillRect(x, 0, 1, H);
  }
});
let velvet = null;

/** Den ene halvdelen av sceneteppet: tung fløyel i folder med en gullkant nederst. Trekkes til siden (view3d/seam-pieces.js). */
export function stagecurtain() {
  velvet ??= folds();
  return parts([
    { color: '#ffffff', map: velvet, geoms: [box(1.6, 3.24, 0.12, 0, 1.68, 0)] },
    { color: GOLD, geoms: [box(1.6, 0.06, 0.16, 0, 0.03, 0)] },
  ]);
}

/** Rammen rundt scenen sett fra salen: forgylte sider og en kappe i fløyel med gullfrynser. */
export function proscenium() {
  velvet ??= folds();
  const fringe = [];
  for (let x = -1.3; x <= 1.3; x += 0.06) fringe.push(box(0.02, 0.1, 0.02, x, 2.9, 0.06));
  return parts([
    { color: GOLD, geoms: [box(0.18, 3.35, 0.14, -1.41, 1.675, 0), box(0.18, 3.35, 0.14, 1.41, 1.675, 0), box(2.64, 0.05, 0.15, 0, 2.97, 0), ...fringe] },
    { color: '#ffffff', map: velvet, geoms: [box(2.64, 0.36, 0.12, 0, 3.17, 0)] },
  ]);
}

/** Scenegulvet: mørke, slitte plank med fargede tapekryss der noen skulle stå. */
export function stageboards() {
  const map = canvasTexture(3.45, 3, (g, W, H) => {
    const rand = seeded(23);
    const n = 20;
    for (let k = 0; k < n; k++) {
      const v = 34 + Math.floor(rand() * 14);
      g.fillStyle = `rgb(${v + 6},${v},${v - 4})`;
      g.fillRect(0, (k * H) / n, W, H / n - 1);
    }
    for (let k = 0; k < 400; k++) {
      g.fillStyle = `rgba(200,190,170,${rand() * 0.08})`;
      g.fillRect(rand() * W, rand() * H, 4 + rand() * 30, 1);
    }
    for (const [x, y, c] of [[0.35, 0.5, '#e6d34a'], [0.62, 0.3, '#5ac0e0'], [0.7, 0.72, '#e65a7a']]) {
      g.fillStyle = c;
      g.fillRect(W * x - 14, H * y - 2, 28, 4);
      g.fillRect(W * x - 2, H * y - 14, 4, 28);
    }
  });
  return parts([{ color: '#ffffff', map, geoms: [box(3.45, 0.012, 3.0, 0, 0.006, 0)] }]);
}

/** Spotlyset: en svak, varm kjegle fra taket og en lys sirkel på gulvet (gjennomsiktig, lagt til). */
export function spotbeam() {
  const fade = canvasTexture(0.5, 1, (g, W, H) => {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(255,236,200,0.9)');
    grad.addColorStop(1, 'rgba(255,236,200,0.25)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  });
  const pool = canvasTexture(1, 1, (g, W, H) => {
    const grad = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    grad.addColorStop(0, 'rgba(255,240,210,1)');
    grad.addColorStop(0.7, 'rgba(255,240,210,0.7)');
    grad.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  });
  const cone = new THREE.CylinderGeometry(0.1, 0.7, 3.28, 32, 1, true);
  cone.translate(0, 1.66, 0);
  const disc = new THREE.CircleGeometry(0.74, 32);
  disc.rotateX(-Math.PI / 2);
  disc.translate(0, 0.016, 0);
  return parts([
    { color: '#ffe9c4', map: fade, unlit: true, glass: 0.1, geoms: [cone] },
    { color: '#ffe9c4', map: pool, unlit: true, glass: 0.32, geoms: [disc] },
  ]);
}

/** Mikrofonstativet: rund fot, stang og mikrofonen i klypen. */
export function micstand() {
  const head = new THREE.SphereGeometry(0.03, 10, 8);
  head.translate(0, 1.5, 0.05);
  return parts([{ color: '#1b1c1e', geoms: [cylinder(0.14, 0.02, 0, 0.01, 0, 20), rod(0.01, [0, 0, 0], [0, 1.45, 0]), rod(0.012, [0, 1.45, 0], [0, 1.5, 0.05]), head] }]);
}

/** Rampelyset langs kanten av scenen: en svart renne med varme pærer. */
export function footlights() {
  const bulbs = [];
  for (let x = -1.35; x <= 1.36; x += 0.3) bulbs.push(box(0.07, 0.03, 0.05, x, 0.085, 0.03));
  return parts([
    { color: '#151515', geoms: [box(3.0, 0.07, 0.18, 0, 0.035, 0), box(3.0, 0.03, 0.02, 0, 0.085, -0.08)] },
    { color: '#ffd48a', unlit: true, geoms: bulbs },
  ]);
}

/** Lamellene i en rulleport, galvanisert grå med riller. */
const slats = () => canvasTexture(1, 1, (g, W, H) => {
  for (let y = 0; y < H; y++) {
    const f = (y % 26) / 26;
    const v = f < 0.12 ? 92 : f < 0.2 ? 168 : 138 - Math.round(f * 20);
    g.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
    g.fillRect(0, y, W, 1);
  }
});
const hazard = () => canvasTexture(1, 0.08, (g, W, H) => {
  g.fillStyle = '#f0c21e';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#151515';
  for (let x = -H; x < W; x += H * 2) {
    g.beginPath();
    g.moveTo(x, H);
    g.lineTo(x + H, 0);
    g.lineTo(x + H * 2, 0);
    g.lineTo(x + H, H);
    g.fill();
  }
});

/** Rulleporten halvt oppe (key rollshutter:0 forsiden med fareriper og håndtak, 1 baksiden): lamellene, bunnlisten og skinnene. */
export function rollshutter(key) {
  const front = key.split(':')[1] !== '1';
  return parts([
    { color: '#ffffff', map: slats(), geoms: [box(2.9, 1.7, 0.04, 0, 1.75, 0)] },
    front ? { color: '#ffffff', map: hazard(), geoms: [box(2.92, 0.08, 0.06, 0, 0.9, 0)] } : { color: '#6f7377', geoms: [box(2.92, 0.08, 0.06, 0, 0.9, 0)] },
    { color: '#3b3f43', geoms: [box(0.06, 2.6, 0.08, -1.47, 1.3, 0), box(0.06, 2.6, 0.08, 1.47, 1.3, 0), ...(front ? [rod(0.012, [-0.1, 0.86, 0.05], [0.1, 0.86, 0.05])] : [])] },
  ]);
}

/** Påkjøringsvernet på hjørnet: gult og svart på skrå. */
export function wallguard() {
  const map = canvasTexture(0.25, 1.1, (g, W, H) => {
    g.fillStyle = '#f0c21e';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#151515';
    for (let y = -W; y < H; y += W * 0.9) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y + W * 0.5);
      g.lineTo(W, y + W * 0.95);
      g.lineTo(0, y + W * 0.45);
      g.fill();
    }
  });
  return parts([{ color: '#ffffff', map, geoms: [box(0.25, 1.1, 0.14, 0, 0.55, 0)] }]);
}

/** En oljeflekk på betongen (gjennomsiktig i kanten). */
export function oilstain() {
  const map = canvasTexture(1.2, 0.9, (g, W, H) => {
    const rand = seeded(31);
    for (let k = 0; k < 7; k++) {
      const [x, y, r] = [W * (0.3 + rand() * 0.4), H * (0.3 + rand() * 0.4), W * (0.12 + rand() * 0.16)];
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(14,12,10,0.7)');
      grad.addColorStop(1, 'rgba(14,12,10,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
    }
  });
  const g = plane(1.2, 0.9, 0, 0, 0);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.004, 0);
  return parts([{ color: '#ffffff', map, glass: 0.9, geoms: [g] }]);
}

export function nopark() {
  const map = label('nopark', 0.9, 0.4, '#f3f1ea', [
    { text: 'NO PARKING', size: 0.36, y: 0.4, color: '#b8231e' },
    { text: 'KEEP CLEAR AT ALL TIMES', size: 0.13, y: 0.78, color: '#262626', weight: '' },
  ]);
  return parts([{ color: '#ffffff', map, geoms: [box(0.9, 0.4, 0.02, 0, 0.2, 0)] }]);
}

/** En trafikkjegle: oransje, med to hvite refleksbånd og en mørk fot. */
export function trafficcone() {
  const cone = new THREE.CylinderGeometry(0.025, 0.15, 0.66, 18);
  cone.translate(0, 0.36, 0);
  const band = (y, r) => cylinder(r, 0.06, 0, y, 0, 18);
  return parts([
    { color: '#e8611f', geoms: [cone] },
    { color: '#f2f2ee', geoms: [band(0.5, 0.075), band(0.33, 0.1)] },
    { color: '#2a2a2a', geoms: [box(0.36, 0.03, 0.36, 0, 0.015, 0)] },
  ]);
}

/** Et høyt speil i tynn svart ramme; glasset speiler når man står foran (world/mirrors.js, mirror i katalogen). */
export function tallmirror() {
  // Glasset der speilingen ikke er (bare det nærmeste speilet speiler, world/mirrors.js): mørkt sølv med skrå gjenskinn,
  // så det ser ut som et speil som viser en gang det er for mørkt til å se, ikke en blå dør.
  const map = canvasTexture(0.78, 1.95, (g, W, H) => {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#c7d0d4');
    grad.addColorStop(0.45, '#8e9a9f');
    grad.addColorStop(1, '#5d676c');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.16;
    g.fillStyle = '#ffffff';
    for (const [x, w] of [[0.1, 0.18], [0.42, 0.05], [0.62, 0.1]]) {
      g.beginPath();
      g.moveTo(W * x, 0);
      g.lineTo(W * (x + w), 0);
      g.lineTo(W * (x + w - 0.5), H);
      g.lineTo(W * (x - 0.5), H);
      g.fill();
    }
  });
  return parts([
    { color: '#16171a', geoms: [box(0.86, 0.04, 0.05, 0, 0.02, 0), box(0.86, 0.04, 0.05, 0, 2.08, 0), box(0.04, 2.1, 0.05, -0.41, 1.05, 0), box(0.04, 2.1, 0.05, 0.41, 1.05, 0)] },
    { color: '#ffffff', map, geoms: [plane(0.78, 1.95, 0, 1.06, 0.023)] },
  ]);
}

const AD = [['#d9e7f0', '#9cc0d8'], ['#f3e1c8', '#e2a86b'], ['#e2efe0', '#9cc79a'], ['#efe0ec', '#c59ac0'], ['#f5f1df', '#d6c470'], ['#dde3f3', '#8f9fd6']];

/** En plakatramme langs rulletrappen (key adframe:v): lyser innenfra, men plakaten er tom – en himmel, en horisont, ingenting. */
export function adframe(key) {
  const [a, b] = AD[(+key.split(':')[1] || 0) % AD.length];
  const map = canvasTexture(0.65, 0.95, (g, W, H) => {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, a);
    grad.addColorStop(1, b);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(0, H * 0.62, W, 2);
  });
  return parts([
    { color: '#b9bdc0', geoms: [box(0.75, 1.05, 0.04, 0, 0.525, 0)] },
    { color: '#ffffff', map, unlit: true, geoms: [plane(0.65, 0.95, 0, 0.525, 0.024)] }, // 4 mm foran rammen (1 mm flimret)
  ]);
}

/** Etasjeskiltet i trapperommet (key floorsign:n): et stort tall på emaljert metall. */
export function floorsign(key) {
  const n = +key.split(':')[1] || 0, two = n >= 10;
  const map = label(`floor:${n}`, 0.5, 0.34, '#e8e6df', [
    { text: String(n), size: two ? 0.54 : 0.7, y: 0.5, color: '#1e2a24', x: two ? 0.3 : 0.33 },
    { text: 'FLOOR', size: 0.17, y: 0.52, color: '#1e2a24', x: two ? 0.75 : 0.72 },
  ]);
  return parts([{ color: '#ffffff', map, geoms: [box(0.5, 0.34, 0.03, 0, 0.17, 0)] }]);
}

/** Håndlisten langs trappen (key stairrail:0 stiger mot +x, 1 synker), med braketter inn til veggen bak. */
export function stairrail(key) {
  const down = key.split(':')[1] === '1';
  const y = (x) => 0.025 + ((down ? 1.5 - x : x + 1.5) / 3) * 1.8;
  const brackets = [-1, 0, 1].map((x) => rod(0.01, [x, y(x), 0.0], [x, y(x) - 0.04, -0.04], 6));
  return parts([
    { color: '#2f5d47', finish: 'paint', geoms: [rod(0.025, [-1.5, y(-1.5), 0], [1.5, y(1.5), 0], 14)] },
    { color: '#8d9296', finish: 'steel', geoms: brackets },
  ]);
}
