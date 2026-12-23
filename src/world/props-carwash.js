// Bilvasken og parkeringshuset på Noclip 4 (gen/scene-carwash.js, core/object-catalog-places.js): de stående børstevalsene, portalen
// med spyledyser og takbørste som henger fra taket, malte piler i gulvet, lysskiltet over innkjøringen og bommen ved utkjøringen.
// Forsiden mot +z og bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';
import { canvasTexture, decal } from './props-story.js';

const STEEL = '#9aa3a8';
const DARK = '#2b3034';
const BRUSHES = [['#2f6fd0', '#e8edf2'], ['#d23a3a', '#f2d64a'], ['#2f6fd0', '#7fd0e8']];

/** Børsten: n tynne strimler rundt en aksel, i to farger annenhver bunt (som skumstrimlene på en vaskebørste). */
function bristles(r, h, y, n, [a, b]) {
  const [one, two] = [[], []];
  let seed = 4099;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2 + rand() * 0.08;
    const len = h * (0.86 + rand() * 0.14);
    const reach = r * (0.7 + rand() * 0.3);
    const g = new THREE.BoxGeometry(0.01, len, reach);
    g.translate(0, -len / 2, reach / 2 + 0.05);
    g.rotateX(-0.01 - rand() * 0.02); // strimlene henger nesten rett ned, tunge av vann
    g.rotateY(t);
    g.translate(0, y + h / 2, 0);
    (Math.floor(k / 4) % 2 ? two : one).push(g);
  }
  return [{ color: a, geoms: one }, { color: b, geoms: two }];
}

/** En stående børstevals (key washbrush:v): børstet stål-motorhus øverst, stålaksel og våte skumstrimler som henger stille. */
export function washbrush(key) {
  const tex = propTextures();
  const colors = BRUSHES[+key.split(':')[1] % BRUSHES.length] ?? BRUSHES[0];
  return parts([
    { color: '#b4bcc2', map: tex.brushedSteel, finish: 'steel', geoms: [cylinder(0.042, 2.6, 0, 1.3, 0, 10), box(0.56, 0.34, 0.56, 0, 2.45, 0), cylinder(0.11, 0.08, 0, 0.04, 0, 12)] },
    { color: DARK, finish: 'steel', geoms: [box(0.62, 0.06, 0.62, 0, 2.26, 0), box(0.6, 0.04, 0.6, 0, 2.62, 0), cylinder(0.08, 0.14, 0, 0.11, 0, 10)] },
    ...bristles(0.46, 2.0, 1.2, 96, colors).map((g) => ({ ...g, finish: 'paint' })),
  ]);
}

/**
 * Portalen tvers over vaskehallen (key washarch:span:drop): henger fra taket (mount ceiling), med stolpene ned til gulvet langs
 * veggene (drop: m fra bunnen av portalen ned til gulvet), en spylebøyle med dyser og den liggende takbørsten. Alt er overhang.
 */
export function washarch(key) {
  const [, s, d] = key.split(':').map(Number);
  const span = Math.max(3, s || 6);
  const drop = Math.max(0.5, d || 2.4);
  const half = span / 2 - 0.12;
  const nozzles = [];
  for (let x = -half + 0.3; x <= half - 0.3; x += 0.45) nozzles.push(box(0.05, 0.08, 0.05, x, 0.3, 0.18));
  for (const sx of [-half + 0.14, half - 0.14]) for (let y = -drop + 0.4; y < 0.2; y += 0.4) nozzles.push(box(0.08, 0.05, 0.05, sx, y, 0.18));
  const roll = new THREE.CylinderGeometry(0.06, 0.06, span - 1.2, 8).rotateZ(Math.PI / 2);
  roll.translate(0, 0.02, -0.12);
  const top = [];
  for (let k = 0; k < 28; k++) {
    const g = new THREE.BoxGeometry(span - 1.3, 0.018, 0.3);
    g.translate(0, 0, 0.15);
    g.rotateX((k / 28) * Math.PI * 2);
    g.translate(0, 0.02, -0.12);
    top.push(g);
  }
  const pipe = new THREE.CylinderGeometry(0.035, 0.035, span - 0.3, 8).rotateZ(Math.PI / 2);
  pipe.translate(0, 0.36, 0.18);
  const tex = propTextures();
  return parts([
    { color: '#b4bcc2', map: tex.brushedSteel, finish: 'steel', overhang: true, geoms: [box(span, 0.22, 0.32, 0, 0.5, 0), box(0.2, drop + 0.6, 0.3, -half, (0.6 - drop) / 2, 0), box(0.2, drop + 0.6, 0.3, half, (0.6 - drop) / 2, 0), pipe] },
    { color: '#1d569c', finish: 'paint', overhang: true, geoms: [box(span + 0.04, 0.08, 0.34, 0, 0.62, 0), box(0.24, 0.5, 0.34, -half, -drop + 0.25, 0), box(0.24, 0.5, 0.34, half, -drop + 0.25, 0), roll] },
    { color: '#cfa954', finish: 'brass', overhang: true, geoms: nozzles },
    { color: '#3f86e0', finish: 'paint', overhang: true, geoms: top },
  ]);
}

/** Malt pil i gulvet (key floorarrow:v, 0 hvit, 1 gul), mot +z: litt slitt der hjulene går. */
export function floorarrow(key) {
  const yellow = +key.split(':')[1] % 2 === 1;
  const map = canvasTexture(0.8, 1.6, (g, W, H) => {
    g.fillStyle = yellow ? 'rgba(232,196,58,0.92)' : 'rgba(236,236,230,0.9)';
    g.beginPath();
    g.moveTo(W * 0.5, H * 0.02);
    g.lineTo(W * 0.96, H * 0.42);
    g.lineTo(W * 0.66, H * 0.42);
    g.lineTo(W * 0.66, H * 0.98);
    g.lineTo(W * 0.34, H * 0.98);
    g.lineTo(W * 0.34, H * 0.42);
    g.lineTo(W * 0.04, H * 0.42);
    g.closePath();
    g.fill();
    g.globalCompositeOperation = 'destination-out'; // slitasjen: dekkspor og flekker
    let seed = yellow ? 71 : 37;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 140; k++) {
      g.fillStyle = `rgba(0,0,0,${0.15 + rand() * 0.5})`;
      g.fillRect(rand() * W, rand() * H, 2 + rand() * 10, 2 + rand() * 18);
    }
  });
  // Flaten ligger flatt (normal opp), spissen mot +z (lerretets topp).
  const plane = new THREE.PlaneGeometry(0.8, 1.6).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.004, 0);
  return [decal(plane, map, 0.08)];
}

const SIGNS = [
  { text: 'DRIVE IN', sub: 'PROGRAM 1 – 4', color: '#3ad06a', arrow: true },
  { text: 'STOP', sub: 'ENGINE OFF · IN NEUTRAL', color: '#ff4a3a' },
  { text: 'WASH & WAX', sub: 'OPEN 24 H', color: '#55c8ff' },
];

/** Lysskiltet over innkjøringen (key washsign:v): mørk kasse, tekst og pil som lyser selv. På veggen. */
export function washsign(key) {
  const s = SIGNS[+key.split(':')[1] % SIGNS.length] ?? SIGNS[0];
  const map = canvasTexture(1.6, 0.6, (g, W, H) => {
    g.fillStyle = '#0d1114';
    g.fillRect(0, 0, W, H);
    g.fillStyle = s.color;
    g.font = `bold ${Math.round(H * 0.42)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const tx = s.arrow ? W * 0.58 : W * 0.5;
    g.fillText(s.text, tx, H * 0.38, W * 0.7);
    g.font = `${Math.round(H * 0.15)}px sans-serif`;
    g.globalAlpha = 0.8;
    g.fillText(s.sub, tx, H * 0.8, W * 0.75);
    g.globalAlpha = 1;
    if (!s.arrow) return;
    g.beginPath();
    g.moveTo(W * 0.06, H * 0.3); g.lineTo(W * 0.14, H * 0.3); g.lineTo(W * 0.14, H * 0.15); g.lineTo(W * 0.24, H * 0.5);
    g.lineTo(W * 0.14, H * 0.85); g.lineTo(W * 0.14, H * 0.7); g.lineTo(W * 0.06, H * 0.7);
    g.closePath();
    g.fill();
  });
  const face = new THREE.PlaneGeometry(1.6, 0.6).translate(0, 0.32, 0.084); // 4 mm foran kassen: 1 mm flimret på avstand
  return [
    ...parts([{ color: '#1b1f22', geoms: [box(1.7, 0.7, 0.16, 0, 0.32, 0.0)] }]),
    ...parts([{ color: '#ffffff', map, unlit: true, geoms: [face] }]),
  ];
}

/** Bommen ved utkjøringen: lakkert motorhus med varselspanel, krom-ledd og blank rød/hvit bomarm. Armen er overhang. */
export function boomgate() {
  const tex = propTextures();
  const arm = [];
  const stripes = [];
  const a = THREE.MathUtils.degToRad(78);
  for (let k = 0; k < 8; k++) {
    const g = new THREE.BoxGeometry(0.42, 0.09, 0.06);
    g.translate(0.21 + k * 0.42, 0, 0);
    g.rotateZ(a);
    g.translate(0.12, 1.02, 0);
    (k % 2 ? stripes : arm).push(g);
  }
  const panel = canvasTexture(0.28, 0.42, (g, W, H) => {
    g.fillStyle = '#e8b630';
    g.fillRect(0, 0, W, H);
    // Gul/svart varselsstripe nederst.
    g.fillStyle = '#1c1e20';
    for (let x = -H; x < W + H; x += 28) {
      g.beginPath(); g.moveTo(x, H * 0.72); g.lineTo(x + 14, H * 0.72); g.lineTo(x - 10, H); g.lineTo(x - 24, H); g.closePath(); g.fill();
    }
    g.fillStyle = '#181c20';
    g.fillRect(W * 0.08, H * 0.08, W * 0.84, H * 0.54);
    g.fillStyle = '#f2f0ea';
    g.font = `bold ${Math.round(H * 0.14)}px sans-serif`;
    g.textAlign = 'center';
    g.fillText('EXIT', W / 2, H * 0.26);
    g.fillStyle = '#e8b630';
    g.font = `bold ${Math.round(H * 0.08)}px sans-serif`;
    g.fillText('PROCEED SLOWLY', W / 2, H * 0.48, W * 0.76);
  });
  return [
    ...parts([
      { color: '#d8d4c8', map: tex.brushedSteel, finish: 'paint', geoms: [box(0.34, 1.0, 0.34, 0, 0.5, 0)] },
      { color: DARK, map: tex.brushedSteel, finish: 'steel', geoms: [box(0.4, 0.06, 0.4, 0, 0.03, 0), box(0.36, 0.12, 0.36, 0, 1.04, 0)] },
      { color: '#cfd6dc', finish: 'chrome', geoms: [cylinder(0.065, 0.08, 0, 0, 0, 14).rotateX(Math.PI / 2).translate(0.14, 1.0, 0.17)] },
      { color: '#f2f0ea', finish: 'paint', overhang: true, geoms: arm },
      { color: '#d63a2e', finish: 'paint', overhang: true, geoms: stripes },
      { color: '#ffb02a', unlit: true, geoms: [cylinder(0.05, 0.06, 0, 1.13, 0, 12)] },
    ]),
    ...parts([{ color: '#ffffff', map: panel, geoms: [new THREE.PlaneGeometry(0.28, 0.42).translate(0, 0.58, 0.173)] }]),
  ];
}
