// Butikkfronter og innredning til scenene i kjøpesenteret og på kontoret (Noclip 7, 8 og 19; core/object-catalog-places.js):
// rullegitteret foran en stengt butikk med skiltet over, prisskiltet på en stang i sengebutikken og serverskapet med lysdioder.
// Forsiden mot +z og bunnen i y = 0; veggting har baksiden mot veggen (z = 0).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture } from './props-story.js';

const SHOPS = [
  ['MERIDIAN', '#c9a24a'], ['Lumen & Co.', '#8fb7c9'], ['ATLAS SHOES', '#d26a4a'], ['Paper Garden', '#7cae7a'],
  ['NORTHWIND', '#b4a6d8'], ['Hollis Optics', '#d9c26a'], ['CASCADE', '#5fa8b8'], ['Little Harbour', '#e08f9c'],
];

/**
 * Rullegitteret foran en stengt butikk (key shutter:v:state), 3 m bredt: skiltkassen over med navnet, gitteret med lameller
 * (state 0 helt nede, 1 halvveis oppe med det mørke lokalet og et svakt lys innenfor, 2 nede og skiltet slukket). På veggen.
 */
export function shutter(key) {
  const [, v, s] = key.split(':').map(Number);
  const [name, color] = SHOPS[(v || 0) % SHOPS.length];
  const state = (s || 0) % 3;
  const lit = state !== 2;
  const sign = canvasTexture(2.8, 0.5, (g, W, H) => {
    g.fillStyle = lit ? '#1c1a18' : '#262422';
    g.fillRect(0, 0, W, H);
    g.fillStyle = lit ? color : '#4a4640';
    g.font = `${name === name.toUpperCase() ? 'bold ' : 'italic '}${Math.round(H * 0.5)}px ${name === name.toUpperCase() ? 'sans-serif' : 'serif'}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, W / 2, H * 0.54, W * 0.86);
  });
  const down = state === 1 ? 1.25 : 2.6; // hvor langt gitteret er rullet ned fra kassen
  const slats = [];
  for (let y = 2.62 - 0.08; y > 2.62 - down; y -= 0.1) slats.push(box(2.9, 0.075, 0.03, 0, y, 0.12));
  // Tett, mørk bakplate bak hele gitteråpningen så man aldri ser gjennom spaltene inn på korridorveggen eller skilt.
  const backing = box(2.94, 2.62, 0.04, 0, 1.31, 0.06);
  const front = new THREE.PlaneGeometry(2.8, 0.5).translate(0, 2.92, 0.185);
  return [
    ...parts([
      { color: '#3a3936', geoms: [box(3.0, 0.62, 0.36, 0, 2.93, 0.0), box(0.08, 2.62, 0.2, -1.5, 1.31, 0.1), box(0.08, 2.62, 0.2, 1.5, 1.31, 0.1)] },
      { color: '#a9adaf', geoms: [...slats, box(2.92, 0.06, 0.05, 0, 2.62 - down, 0.12)] },
      { color: '#141517', geoms: [backing] },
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

/** Serverskapet (key serverrack:v): et svart skap med perforert dør, enheter bak og små lysdioder som lyser selv. */
export function serverrack(key) {
  const v = +key.split(':')[1] || 0;
  let seed = 31 + v * 977;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const units = [];
  const leds = [[], [], []];
  for (let y = 0.2; y < 1.85; y += 0.09) {
    if (rand() < 0.18) continue;
    units.push(box(0.5, 0.075, 0.02, 0, y, 0.43));
    const n = 1 + Math.floor(rand() * 4);
    for (let k = 0; k < n; k++) leds[Math.floor(rand() * 3)].push(box(0.012, 0.012, 0.01, -0.2 + k * 0.03 + rand() * 0.2, y, 0.445));
  }
  return parts([
    { color: '#16181b', geoms: [box(0.6, 2.0, 0.9, 0, 1.0, -0.03), box(0.6, 0.04, 0.96, 0, 2.0, 0)] },
    { color: '#2a2e33', geoms: units },
    { color: '#7c8288', geoms: [box(0.02, 0.4, 0.03, 0.26, 1.1, 0.45)] }, // håndtaket
    { color: '#3cff7a', unlit: true, geoms: leds[0] },
    { color: '#ffb12a', unlit: true, geoms: leds[1] },
    { color: '#5ab0ff', unlit: true, geoms: leds[2] },
  ].filter((g) => g.geoms.length));
}
