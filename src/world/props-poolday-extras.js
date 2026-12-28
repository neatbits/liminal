// Ekstra gjenstander i Pool Day (gen/pool-sauna.js): badstuovn med varme steiner, bøtte og øse,
// og to-etasjers trebenk i nordisk sedertre. Forsiden mot +z, bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';

/**
 * Badstuovn (saunastove): mørk stålkasse med luftspalter, sikkerhetsrekkverk i sedertre rundt,
 * haug av mørke vulkansteiner med svak varm glød i bunnen, samt tre-bøtte og messingøse ved siden av.
 */
export function saunastove() {
  const rocks = [];
  const embers = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.35;
    const r = (i % 3) * 0.075;
    const g = new THREE.DodecahedronGeometry(0.055 + (i % 4) * 0.011, 0);
    g.scale(1.15, 0.72, 0.95);
    g.rotateY(a);
    g.translate(Math.cos(a) * r, 0.80 + (2 - (i % 3)) * 0.032, Math.sin(a) * r);
    rocks.push(g);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = 0.06 + (i % 2) * 0.06;
    embers.push(box(0.08, 0.03, 0.08, Math.cos(a) * r, 0.77, Math.sin(a) * r));
  }
  // Sikkerhetsrekkverk i sedertre rundt ovnen.
  const rail = [
    box(0.68, 0.04, 0.04, 0, 0.84, 0.34),
    box(0.68, 0.04, 0.04, 0, 0.84, -0.34),
    box(0.04, 0.04, 0.68, -0.34, 0.84, 0),
    box(0.04, 0.04, 0.68, 0.34, 0.84, 0),
    box(0.035, 0.84, 0.035, -0.34, 0.42, 0.34),
    box(0.035, 0.84, 0.035, 0.34, 0.42, 0.34),
    box(0.035, 0.84, 0.035, -0.34, 0.42, -0.34),
    box(0.035, 0.84, 0.035, 0.34, 0.42, -0.34),
  ];
  // Trebøtte (kiulu) + øse på siden (+x).
  const bucketWood = [
    cylinder(0.14, 0.24, 0.52, 0.12, 0.14, 12),
    box(0.025, 0.44, 0.025, 0.56, 0.38, 0.12).rotateZ(-0.28),
  ];
  const brass = [
    cylinder(0.145, 0.018, 0.52, 0.07, 0.14, 12),
    cylinder(0.145, 0.018, 0.52, 0.19, 0.14, 12),
    cylinder(0.045, 0.035, 0.49, 0.24, 0.13, 10),
  ];
  return parts([
    { color: '#2b2e33', finish: 'steel', geoms: [
      box(0.48, 0.74, 0.48, 0, 0.40, 0),
      box(0.52, 0.05, 0.52, 0, 0.03, 0),
      box(0.50, 0.04, 0.50, 0, 0.76, 0),
    ] },
    { color: '#45484e', finish: 'matte', geoms: rocks },
    { color: '#ff5c22', unlit: true, geoms: embers },
    { color: '#b47842', finish: 'wood', geoms: [...rail, ...bucketWood] },
    { color: '#c8a156', finish: 'brass', geoms: brass },
  ]);
}

/**
 * To-etasjers badstubenk i varmt ribbet sedertre (1,8 m bred, 0,95 m dyp, forsiden mot +z).
 * Øverste benk i 0,88 m høyde, nederste trinn/benk i 0,46 m høyde, pluss ryggstøtte.
 */
export function saunabench() {
  const w = 1.8;
  const slats = [];
  // Øvre benk (bak, z = -0.22)
  for (let k = 0; k < 5; k++) slats.push(box(w, 0.035, 0.085, 0, 0.88, -0.42 + k * 0.105));
  // Nedre benk / fottrinn (foran, z = +0.26)
  for (let k = 0; k < 4; k++) slats.push(box(w, 0.035, 0.085, 0, 0.46, 0.12 + k * 0.105));
  // Ryggstøtte langs bakveggen
  slats.push(box(w, 0.11, 0.03, 0, 1.24, -0.45), box(w, 0.11, 0.03, 0, 1.40, -0.45));
  // Frontskjørt (ribber mellom øvre og nedre benk)
  slats.push(box(w, 0.08, 0.025, 0, 0.72, 0.04), box(w, 0.08, 0.025, 0, 0.60, 0.04));
  // Bærende stolper
  const frame = [];
  for (const x of [-0.78, 0, 0.78]) {
    frame.push(
      box(0.06, 0.86, 0.06, x, 0.43, -0.42),
      box(0.06, 0.86, 0.06, x, 0.43, 0.02),
      box(0.06, 0.44, 0.06, x, 0.22, 0.43),
      box(0.05, 0.06, 0.50, x, 0.84, -0.20),
      box(0.05, 0.06, 0.44, x, 0.42, 0.23),
    );
  }
  return parts([
    { color: '#c4864b', finish: 'wood', geoms: slats },
    { color: '#9a6232', finish: 'wood', geoms: frame },
  ]);
}
