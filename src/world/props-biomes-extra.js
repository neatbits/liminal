// Ekstra signatur-props for supermarkedet og arkadehallen (core/object-catalog-biomes.js):
// hengende midtgangsskilt (aislesign), åpen kjøle-/frysedisk (freezer) og glødende vegg-neonskilt (neonsign).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture } from './props-story.js';

const AISLES = [
  ['1', 'DRY GOODS · CEREAL'],
  ['2', 'BEVERAGES · SNACKS'],
  ['3', 'HOUSEHOLD · PAPER'],
  ['4', 'CANNED · PASTA'],
  ['5', 'DAIRY · FROZEN'],
  ['→', 'CHECKOUT · EXIT'],
];

/** Hengende supermarked-midtgangsskilt fra taket (key aislesign:v). */
export function aislesign(key) {
  const [num, text] = AISLES[+key.split(':')[1] % AISLES.length] ?? AISLES[0];
  const map = canvasTexture(1.85, 0.44, (g, cw, ch) => {
    g.fillStyle = '#f4f7f5';
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#c8443d';
    g.fillRect(0, 0, ch * 0.95, ch);
    g.fillStyle = '#368882';
    g.fillRect(0, ch - 10, cw, 10);
    g.fillStyle = '#ffffff';
    g.font = `bold ${Math.round(ch * 0.55)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(num, ch * 0.47, ch * 0.48);
    g.fillStyle = '#222b2a';
    g.font = `bold ${Math.round(ch * 0.3)}px sans-serif`;
    g.textAlign = 'left';
    g.fillText(text, ch * 1.15, ch * 0.48, cw - ch * 1.3);
  });
  const front = new THREE.PlaneGeometry(1.85, 0.44).translate(0, 0.22, 0.055);
  const back = new THREE.PlaneGeometry(1.85, 0.44).rotateY(Math.PI).translate(0, 0.22, -0.055);
  return [
    ...parts([
      { color: '#aeb8b6', geoms: [box(1.9, 0.48, 0.1, 0, 0.22, 0), cylinder(0.016, 0.22, -0.72, 0.56, 0, 8), cylinder(0.016, 0.22, 0.72, 0.56, 0, 8)] },
    ]),
    ...parts([{ color: '#ffffff', map, unlit: true, geoms: [front, back] }]),
  ];
}

/** SKETCHFAB-PLACEHOLDER: Åpen supermarked-frysedisk (2,1 × 0,92 × 1,05 m) med kaldt indre lys og skillevegger. */
export function freezer() {
  const dividers = [-0.5, 0, 0.5].map((x) => box(0.03, 0.16, 0.86, x, 0.78, 0));
  return parts([
    { color: '#e4e9e8', geoms: [box(2.1, 0.72, 1.05, 0, 0.36, 0)] },
    { color: '#c8443d', geoms: [box(2.12, 0.08, 1.07, 0, 0.74, 0)] }, // rød støtfangerlist
    { color: '#9aa6a8', geoms: [box(2.06, 0.12, 0.04, 0, 0.84, 0.5), box(2.06, 0.12, 0.04, 0, 0.84, -0.5), ...dividers] },
    { color: '#d8f4ff', unlit: true, geoms: [box(1.96, 0.04, 0.88, 0, 0.74, 0)] }, // kaldt indre frysekar
  ]);
}

const NEONS = [
  ['ARCADE', '#ff3ea5'],
  ['TOKENS', '#38e8ff'],
  ['PRIZES', '#ffd23f'],
  ['HIGH SCORE', '#b86bff'],
];

/** Glødende vegg-neonskilt i arkadehallen (key neonsign:v). */
export function neonsign(key) {
  const [label, neon] = NEONS[+key.split(':')[1] % NEONS.length] ?? NEONS[0];
  const map = canvasTexture(1.56, 0.56, (g, cw, ch) => {
    g.fillStyle = '#100c1a';
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = neon;
    g.lineWidth = 8;
    g.strokeRect(12, 12, cw - 24, ch - 24);
    g.fillStyle = neon;
    g.font = `bold ${Math.round(ch * 0.46)}px monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, cw / 2, ch * 0.52, cw - 40);
  });
  const face = new THREE.PlaneGeometry(1.56, 0.56).translate(0, 0.31, 0.066);
  return [
    ...parts([{ color: '#161224', geoms: [box(1.6, 0.62, 0.06, 0, 0.31, 0.03)] }]),
    ...parts([{ color: '#ffffff', map, unlit: true, geoms: [face] }]),
  ];
}
