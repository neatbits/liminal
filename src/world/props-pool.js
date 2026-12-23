// Bassengene (gen/pool-halls.js): banetau og startpaller i konkurransehallen, dusjer i badehuset. Forsiden mot +z, bunnen i y = 0 (props-geo.js).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';

const FLOAT = 0.25; // lengden på hver flottør
const RED = '#c8403a';
const WHITE = '#eef0ee';
const BLUE = '#2f6fb6';

/**
 * Banetau langs x: `len` meter med flottører, røde de siste fem meterne i hver ende (som i ekte bassenger), ellers hvite og blå
 * om hverandre. Tauet står i vannet med en tynn ankerline ned til bunnen i hver ende, så bunnen av gjenstanden er bassengbunnen
 * og flottørene ligger i vannflaten: `rise` cm over bunnen. Nøkkel: lanerope:<len>:<rise>.
 */
export function lanerope(key) {
  const [, len = 25, rise = 200] = key.split(':').map(Number);
  const y = rise / 100;
  const n = Math.max(1, Math.round(len / FLOAT));
  const groups = { [RED]: [], [WHITE]: [], [BLUE]: [] };
  for (let k = 0; k < n; k++) {
    const x = -len / 2 + (k + 0.5) * FLOAT;
    const end = Math.min(x + len / 2, len / 2 - x) < Math.min(5, len / 4);
    const g = new THREE.CylinderGeometry(0.055, 0.055, FLOAT * 0.92, 10).rotateZ(Math.PI / 2).translate(x, y, 0);
    groups[end ? RED : k % 2 ? WHITE : BLUE].push(g);
  }
  return parts([
    ...Object.entries(groups).filter(([, geoms]) => geoms.length).map(([color, geoms]) => ({ color, geoms })),
    { color: '#3a3f44', geoms: [box(len, 0.012, 0.012, 0, y, 0), ...[-1, 1].map((s) => box(0.015, y, 0.015, (s * len) / 2, y / 2, 0))] },
  ]);
}

/** Startpall: en sokkel, en skrå toppflate med nummerplate og et håndtak foran (forsiden mot vannet, +z). */
export function startblock() {
  const tex = propTextures();
  const top = box(0.5, 0.06, 0.5, 0, 0.72, 0.02);
  top.rotateX(-0.12);
  return parts([
    { color: WHITE, map: tex.gripTop, geoms: [top] },
    { color: '#c9ccd0', map: tex.brushedSteel, geoms: [box(0.38, 0.68, 0.38, 0, 0.34, -0.02)] },
    { color: BLUE, geoms: [box(0.3, 0.16, 0.01, 0, 0.5, 0.175)] },
    { color: '#9aa0a6', map: tex.brushedSteel, arm: tex.steelArm, geoms: [cylinder(0.014, 0.24, -0.16, 0.6, 0.27, 8), cylinder(0.014, 0.24, 0.16, 0.6, 0.27, 8), box(0.34, 0.028, 0.028, 0, 0.72, 0.27)] },
  ]);
}

/** Dusj på veggen (badehuset, gen/furnish-baths.js): et rør opp langs veggen, et blandebatteri og en dusjhode som bøyer ut. */
export function shower() {
  const chrome = '#b9bec4';
  const head = cylinder(0.09, 0.03, 0, 2.02, 0.2, 16);
  return parts([
    { color: chrome, geoms: [cylinder(0.016, 2.0, 0, 1.0, 0, 8), box(0.03, 0.03, 0.22, 0, 2.02, 0.1), box(0.16, 0.08, 0.06, 0, 1.1, 0.04), cylinder(0.025, 0.05, 0, 1.1, 0.09, 10), head] },
    { color: '#6d7378', geoms: [cylinder(0.075, 0.032, 0, 2.0, 0.2, 16), cylinder(0.05, 0.01, 0, 0.005, 0.05, 12)] }, // dysene og sluket
  ]);
}
