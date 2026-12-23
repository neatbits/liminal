// Butikkfronter og innredning til scenene i kjøpesenteret og på kontoret (Noclip 7, 8 og 19; core/object-catalog-places.js):
// rullegitteret foran en stengt butikk med skiltet over, prisskiltet på en stang i sengebutikken og serverskapet med lysdioder.
// Forsiden mot +z og bunnen i y = 0; veggting har baksiden mot veggen (z = 0).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';
import { canvasTexture } from './props-story.js';

const SHOPS = [
  ['MERIDIAN', '#c9a24a'], ['Lumen & Co.', '#8fb7c9'], ['ATLAS SHOES', '#d26a4a'], ['Paper Garden', '#7cae7a'],
  ['NORTHWIND', '#b4a6d8'], ['Hollis Optics', '#d9c26a'], ['CASCADE', '#5fa8b8'], ['Little Harbour', '#e08f9c'],
];

let metalTex = null;

/** Børstet, svakt patinert aluminium-/ståltekstur til lamellene i rullegitrene (bufres én gang). */
function shutterMetal() {
  if (metalTex) return metalTex;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  let s = 419;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#c4cacf';
  g.fillRect(0, 0, 512, 512);
  // Horisontal børstet aluminiumsstruktur langs lamellene.
  for (let y = 0; y < 512; y += 2) {
    const v = 186 + Math.floor((rand() - 0.5) * 28);
    g.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
    g.fillRect(0, y, 512, 2);
  }
  // Svake vertikale slitasjestriper fra rullene i kassen øverst.
  for (let i = 0; i < 36; i++) {
    const x = rand() * 512, w = 2 + rand() * 14;
    g.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.06)' : 'rgba(32,38,44,0.08)';
    g.fillRect(x, 0, w, 512);
  }
  // Fine horisontale riper og svake merker.
  for (let i = 0; i < 90; i++) {
    g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(28,32,36,0.12)';
    g.fillRect(rand() * 512, rand() * 512, 18 + rand() * 70, 1);
  }
  // Litt mørkere støv-/gulvskygge nederst.
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(20,24,28,0.14)');
  grad.addColorStop(0.12, 'rgba(0,0,0,0)');
  grad.addColorStop(0.84, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(20,22,24,0.28)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return (metalTex = t);
}

/** Én konveks metall-lamell langs x (bredde w, høyde h, bue-dybde d) med glatte normaler som fanger gjenskinn. */
function curvedSlat(w, h, d, y, z, v0, v1) {
  const r = h / 2;
  const g = new THREE.CylinderGeometry(r, r, w, 6, 1, true, -Math.PI / 2, Math.PI);
  g.rotateZ(Math.PI / 2); // akse langs X, høyde langs Y, bue ut mot +Z
  g.scale(1, 1, d / r);
  g.translate(0, y, z);
  // UV: u langs bredden (x), v langs høyden (y) over hele gitteret.
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const px = pos.getX(i), py = pos.getY(i);
    uv.setXY(i, (px + w / 2) / w, v0 + ((py - (y - r)) / h) * (v1 - v0));
  }
  return g;
}

/**
 * Rullegitteret foran en stengt butikk (key shutter:v:state), 3 m bredt: skiltkassen over med navnet og børstet,
 * buet metallgitter helt ned til gulvet (state 0 skiltet tent, 2 skiltet slukket). På veggen.
 */
export function shutter(key) {
  const [, v, s] = key.split(':').map(Number);
  const [name, color] = SHOPS[(v || 0) % SHOPS.length];
  const lit = (s || 0) % 3 !== 2;
  const tex = propTextures();
  const sign = canvasTexture(2.8, 0.5, (g, W, H) => {
    g.fillStyle = lit ? '#1c1a18' : '#262422';
    g.fillRect(0, 0, W, H);
    g.fillStyle = lit ? color : '#4a4640';
    g.font = `${name === name.toUpperCase() ? 'bold ' : 'italic '}${Math.round(H * 0.5)}px ${name === name.toUpperCase() ? 'sans-serif' : 'serif'}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, W / 2, H * 0.54, W * 0.86);
  });
  const slats = [];
  const step = 0.092, topY = 2.61, botY = 0.09;
  for (let y = topY - step / 2; y >= botY; y -= step) {
    const v0 = Math.max(0, (y - step / 2) / topY), v1 = Math.min(1, (y + step / 2) / topY);
    slats.push(curvedSlat(2.86, 0.084, 0.022, y, -0.065, v0, v1));
  }
  // Tett, mørk bakplate og sidekarm helt inntil veggen (z = -0,18, i flukt med bakkant av skiltkassen) så det ikke blir glippe bak gitteret.
  const backing = box(2.92, 2.62, 0.04, 0, 1.31, -0.16);
  const front = new THREE.PlaneGeometry(2.8, 0.5).translate(0, 2.92, 0.182);
  return [
    ...parts([
      { color: '#464a4f', map: tex.brushedSteel, finish: 'steel', geoms: [box(3.0, 0.62, 0.36, 0, 2.93, 0.0), box(0.08, 2.62, 0.22, -1.46, 1.31, -0.07), box(0.08, 2.62, 0.22, 1.46, 1.31, -0.07)] },
      { color: '#cfd5da', map: shutterMetal(), finish: 'steel', geoms: [...slats, box(2.88, 0.085, 0.044, 0, 0.055, -0.052)] },
      { color: '#e2e6ea', finish: 'chrome', geoms: [box(0.14, 0.022, 0.024, -0.72, 0.15, -0.028), box(0.14, 0.022, 0.024, 0.72, 0.15, -0.028), box(0.08, 0.045, 0.018, 0, 0.15, -0.03)] },
      { color: '#141517', geoms: [backing, box(2.88, 0.016, 0.048, 0, 0.008, -0.052)] },
    ]),
    ...parts([{ color: '#ffffff', map: sign, unlit: lit, geoms: [front] }]),
  ];
}

/** Prisskiltet i sengebutikken (key bedsign:v): et kort i en holder på en tynn stang, med navnet på madrassen og prisen. */
export function bedsign(key) {
  const v = +key.split(':')[1] || 0;
  const names = ['DRIFT', 'HUSH', 'STILLWATER', 'LONG NIGHT', 'SLOW MORNING', 'NEST'];
  const map = canvasTexture(0.3, 0.22, (g, W, H) => {
    g.fillStyle = '#f7f5ef';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#2f3a4a';
    g.fillRect(0, 0, W, H * 0.24);
    g.fillStyle = '#ffffff';
    g.font = `bold ${Math.round(H * 0.15)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(names[v % names.length], W / 2, H * 0.13, W * 0.9);
    g.fillStyle = '#2f3a4a';
    g.font = `bold ${Math.round(H * 0.3)}px sans-serif`;
    g.fillText(`${499 + (v % 5) * 100}`, W / 2, H * 0.55);
    g.font = `${Math.round(H * 0.1)}px sans-serif`;
    g.fillText('try me · 30 nights', W / 2, H * 0.84, W * 0.9);
  });
  const face = new THREE.PlaneGeometry(0.3, 0.22).rotateX(-0.25).translate(0, 1.0, 0.02);
  return [
    ...parts([{ color: '#b8bcbf', geoms: [cylinder(0.012, 0.9, 0, 0.45, 0, 8), cylinder(0.11, 0.02, 0, 0.01, 0, 18), box(0.32, 0.24, 0.02, 0, 1.0, 0.0)] }]),
    ...parts([{ color: '#ffffff', map, geoms: [face] }]),
  ];
}

let rackTex = null;

/** Perforert metalldør og skinner til serverskapet (bufres én gang). */
function rackMesh() {
  if (rackTex) return rackTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#202428';
  g.fillRect(0, 0, 256, 512);
  // Perforert luftegitter i midtfeltet.
  g.fillStyle = '#0d0f12';
  for (let y = 16; y < 496; y += 8) {
    for (let x = 22; x < 234; x += 8) g.fillRect(x + ((y / 8) % 2) * 3, y, 4, 4);
  }
  // Vertikale rack-skinner med monteringshull langs sidene.
  g.fillStyle = '#383e44';
  g.fillRect(6, 0, 12, 512); g.fillRect(238, 0, 12, 512);
  g.fillStyle = '#14171a';
  for (let y = 10; y < 504; y += 16) { g.fillRect(10, y, 4, 6); g.fillRect(242, y, 4, 6); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (rackTex = t);
}

/** Serverskapet (key serverrack:v): børstet stålskap med perforert front, 1U-blader i børstet metall, kromhåndtak og lysdioder. */
export function serverrack(key) {
  const v = +key.split(':')[1] || 0;
  const tex = propTextures();
  let seed = 31 + v * 977;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const units = [], bezels = [];
  const leds = [[], [], []];
  for (let y = 0.2; y < 1.88; y += 0.085) {
    if (rand() < 0.16) continue;
    units.push(box(0.49, 0.07, 0.02, 0, y, 0.435));
    if (rand() < 0.45) bezels.push(box(0.32, 0.036, 0.008, -0.05, y, 0.448));
    const n = 1 + Math.floor(rand() * 4);
    for (let k = 0; k < n; k++) leds[Math.floor(rand() * 3)].push(box(0.012, 0.01, 0.01, -0.2 + k * 0.028 + rand() * 0.22, y, 0.454));
  }
  return parts([
    { color: '#24282e', map: tex.brushedSteel, finish: 'steel', geoms: [box(0.6, 2.0, 0.9, 0, 1.0, -0.03), box(0.62, 0.045, 0.96, 0, 2.01, 0), box(0.62, 0.06, 0.94, 0, 0.03, 0)] },
    { color: '#ffffff', map: rackMesh(), finish: 'steel', geoms: [box(0.54, 1.9, 0.012, 0, 1.02, 0.425)] },
    { color: '#3b4148', map: tex.brushedSteel, finish: 'steel', geoms: units },
    { color: '#8d969e', map: tex.brushedSteel, finish: 'steel', geoms: bezels },
    { color: '#cfd6dc', finish: 'chrome', geoms: [box(0.022, 0.36, 0.032, 0.265, 1.08, 0.455)] }, // kromhåndtak
    { color: '#3cff7a', unlit: true, geoms: leds[0] },
    { color: '#ffb12a', unlit: true, geoms: leds[1] },
    { color: '#5ab0ff', unlit: true, geoms: leds[2] },
  ].filter((g) => g.geoms.length));
}
