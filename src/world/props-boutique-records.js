// Butikkinnredningen for platebutikken i kjøpesenteret (core/object-catalog-shops.js): opplyst vinylvegg med LP-covere og
// blakasser nederst, frittstående platekasser på gulvet, retro lyttestasjon med to platespillere og hodetelefoner, og
// vindusutstillingen (plinth). Forsiden mot +z og bunnen i y = 0. Fargene uten tekstur slås sammen til én del per farge.
import * as THREE from 'three';
import { box, cylinder } from './props-geo.js';
import { paintbox, pickOf, cabinet, backlight, sphere } from './props-boutique.js';
import { seeded } from './props-seam-kit.js';

const SLEEVES = ['#d8643a', '#e6b14a', '#488891', '#c74452', '#efe1c4', '#6c5a94', '#5c8c62', '#df8c5e', '#2d3b4d', '#d97e96'];
const LABELS = ['#e0523c', '#f0c044', '#52a8b0', '#e88842', '#d85c7e'];
const WALNUT = '#5d3c28';
const CHARCOAL = '#241e1d';
const BRASS = '#d89b44';
const CREAM = '#efe3cb';

/** En 12" svart vinylplate stående vertikalt (normal mot +z) med farget senteretikett. */
function verticalVinyl(p, x, y, z, r, labelColor) {
  const disc = (rad, d, dz, c) => p.add(c, new THREE.CylinderGeometry(rad, rad, d, 22).rotateX(Math.PI / 2).translate(x, y, z + dz));
  disc(r, 0.006, 0, '#18181a');
  disc(r * 0.72, 0.007, 0, '#232327'); // svakt glansbånd i rillene
  disc(r * 0.64, 0.0075, 0, '#18181a');
  disc(r * 0.34, 0.0085, 0, labelColor);
  disc(r * 0.05, 0.01, 0, '#efe3cb');
}

/** Ett LP-cover vendt fremover (+z) med enkel grafisk 70-/80-talls platekunst og evt. halvt uttrukket vinylplate. */
function sleeveFront(p, rand, x, y, z, s = 0.31, peek = false) {
  const base = pickOf(rand, SLEEVES);
  const accent = pickOf(rand, SLEEVES.filter((c) => c !== base));
  const detail = pickOf(rand, [CREAM, CHARCOAL, BRASS]);
  const art = Math.floor(rand() * 4);
  p.add(base, box(s, s, 0.012, x, y + s / 2, z));
  if (art === 0) { // solskive / sirkel midt på
    p.add(accent, new THREE.CylinderGeometry(s * 0.3, s * 0.3, 0.004, 16).rotateX(Math.PI / 2).translate(x, y + s * 0.52, z + 0.007));
    p.add(detail, box(s * 0.72, s * 0.08, 0.004, x, y + s * 0.14, z + 0.007));
  } else if (art === 1) { // tre fargebånd på tvers
    p.add(accent, box(s * 0.96, s * 0.22, 0.004, x, y + s * 0.66, z + 0.007));
    p.add(detail, box(s * 0.96, s * 0.12, 0.004, x, y + s * 0.44, z + 0.007));
  } else if (art === 2) { // asymmetrisk blokk og tittelstripe
    p.add(accent, box(s * 0.48, s * 0.94, 0.004, x - s * 0.22, y + s * 0.5, z + 0.007));
    p.add(detail, box(s * 0.34, s * 0.34, 0.004, x + s * 0.22, y + s * 0.62, z + 0.007));
  } else { // ramme med midtfelt
    p.add(detail, box(s * 0.76, s * 0.76, 0.004, x, y + s * 0.5, z + 0.007));
    p.add(accent, box(s * 0.56, s * 0.38, 0.004, x, y + s * 0.56, z + 0.009));
  }
  if (peek) verticalVinyl(p, x + s * 0.34, y + s * 0.5, z - 0.004, s * 0.46, pickOf(rand, LABELS));
}

/** En blarad med tettpakkede LP-plater (ryggene synlige på skrå) + skillekort i krem. */
function browseStack(p, rand, x0, x1, y, z0, z1) {
  const w = x1 - x0;
  const count = 9;
  for (let k = 0; k < count; k++) {
    const t = (k + 0.5) / count;
    const pz = z0 + (z1 - z0) * t;
    const h = 0.27 + (k % 3) * 0.012;
    p.add(pickOf(rand, SLEEVES), box(w - 0.03, h, 0.014, (x0 + x1) / 2, y + h / 2, pz));
  }
  // Hevet sjanger-skillekort i krem med liten fane.
  p.add(CREAM, box(w - 0.02, 0.31, 0.008, (x0 + x1) / 2, y + 0.16, z0 + (z1 - z0) * 0.55));
  p.add(BRASS, box(0.08, 0.035, 0.01, x0 + 0.07, y + 0.325, z0 + (z1 - z0) * 0.55));
}

/** Plateveggen: valnøttmonter med opplyst øvre LP-utstilling (10 covere + stikkende vinyl) og blakasser nederst. */
export function recordwall(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(83 + v), p = paintbox();
  const [W, H, D] = [1.84, 2.25, 0.44];
  const ys = cabinet(p, { W, H, D, body: WALNUT, trim: BRASS, shelf: '#4b2f1f', ys: [0.76, 1.18, 1.62] });
  // Skrå front på blakassene nederst (y = 0,34..0,96) med 4 rom fulle av LP-rygger.
  p.add(WALNUT, box(W - 0.08, 0.24, 0.03, 0, 0.88, D / 2 - 0.015));
  p.add(BRASS, box(W - 0.06, 0.022, 0.034, 0, 1.005, D / 2 - 0.015));
  for (let b = 0; b < 4; b++) {
    const bx0 = -0.84 + b * 0.425, bx1 = bx0 + 0.4;
    if (b > 0) p.add('#4b2f1f', box(0.022, 0.34, D - 0.08, bx0 - 0.012, 0.92, 0));
    browseStack(p, rand, bx0, bx1, 0.77, -D / 2 + 0.08, D / 2 - 0.06);
  }
  // To rader med utstilte LP-covere foran den opplyste bakveggen (5 i hver rad).
  for (const rowY of [ys[1], ys[2]]) {
    for (let k = 0; k < 5; k++) {
      const cx = -0.7 + k * 0.35;
      const peek = (k + (rowY > 1.4 ? 2 : 0) + v) % 4 === 1;
      sleeveFront(p, rand, cx, rowY + 0.01, -0.02, 0.28, peek);
    }
  }
  return p.parts(backlight(W, H, D, '#d89b44', 1.16, H - 0.2));
}

/** Frittstående vinylkasse midt på gulvet: valnøttkasse på slanke metallbein med to rader LP-blakasser. */
export function recordbin(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(97 + v), p = paintbox();
  const [W, D] = [1.34, 0.84];
  // Slanke mørke metallbein med tverrstag.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add(CHARCOAL, cylinder(0.022, 0.62, sx * (W / 2 - 0.08), 0.31, sz * (D / 2 - 0.08), 10));
  p.add(CHARCOAL, box(W - 0.16, 0.025, 0.025, 0, 0.22, -D / 2 + 0.08), box(W - 0.16, 0.025, 0.025, 0, 0.22, D / 2 - 0.08));
  // Valnøttkasse med messingkant og skillevegger i 3 × 2 rom.
  p.add(WALNUT, box(W, 0.04, D, 0, 0.62, 0),
    box(W, 0.26, 0.035, 0, 0.75, D / 2 - 0.018), box(W, 0.26, 0.035, 0, 0.75, -D / 2 + 0.018),
    box(0.035, 0.26, D, -W / 2 + 0.018, 0.75, 0), box(0.035, 0.26, D, W / 2 - 0.018, 0.75, 0),
    box(W - 0.06, 0.24, 0.025, 0, 0.74, 0),
    box(0.025, 0.24, D - 0.06, -W / 6, 0.74, 0), box(0.025, 0.24, D - 0.06, W / 6, 0.74, 0));
  p.add(BRASS, box(W + 0.01, 0.022, 0.04, 0, 0.89, D / 2 - 0.018), box(W + 0.01, 0.022, 0.04, 0, 0.89, -D / 2 + 0.018));
  for (let col = 0; col < 3; col++) {
    const bx0 = -W / 2 + 0.04 + col * (W - 0.08) / 3, bx1 = bx0 + (W - 0.08) / 3 - 0.02;
    browseStack(p, rand, bx0, bx1, 0.64, -D / 2 + 0.06, -0.04);
    browseStack(p, rand, bx0, bx1, 0.64, 0.04, D / 2 - 0.06);
    sleeveFront(p, rand, (bx0 + bx1) / 2, 0.65, D / 2 - 0.05, 0.29, col === 1);
  }
  return p.parts();
}

/** En retro platespiller i børstet aluminium med svart vinylplate, tonearm og liten grønn lysdiode. */
function turntable(p, x, y, z, labelColor) {
  p.add('#c7c8c4', box(0.42, 0.055, 0.34, x, y + 0.028, z));
  p.add(CHARCOAL, box(0.44, 0.018, 0.36, x, y + 0.009, z));
  // Tallerken + svart 12" vinyl + farget etikett.
  p.add('#aeb1ad', cylinder(0.145, 0.014, x - 0.04, y + 0.062, z, 24));
  p.add('#171719', cylinder(0.138, 0.006, x - 0.04, y + 0.071, z, 24));
  p.add(labelColor, cylinder(0.046, 0.008, x - 0.04, y + 0.072, z, 16));
  p.add('#e2e2de', cylinder(0.006, 0.016, x - 0.04, y + 0.076, z, 8));
  // Tonearm og kontroller på høyre side.
  p.add('#d4d6d2', cylinder(0.024, 0.026, x + 0.145, y + 0.068, z - 0.1, 12),
    box(0.01, 0.01, 0.21, x + 0.125, y + 0.08, z + 0.0, 0.22));
  p.add('#2c2e30', box(0.022, 0.014, 0.036, x + 0.095, y + 0.078, z + 0.095, 0.22),
    box(0.02, 0.012, 0.08, x + 0.165, y + 0.06, z + 0.06));
  p.add('#64d87a', box(0.016, 0.008, 0.016, x - 0.17, y + 0.058, z + 0.13));
}

/** Et par retro studio-hodetelefoner stående på krok/stativ. */
function headphones(p, x, y, z) {
  p.add(CHARCOAL, cylinder(0.009, 0.22, x, y + 0.11, z, 8), cylinder(0.05, 0.012, x, y + 0.006, z, 14));
  p.add('#33302e', new THREE.TorusGeometry(0.075, 0.012, 8, 18, Math.PI).translate(x, y + 0.16, z));
  for (const s of [-1, 1]) {
    p.add(BRASS, new THREE.CylinderGeometry(0.036, 0.036, 0.022, 16).rotateZ(Math.PI / 2).translate(x + s * 0.072, y + 0.145, z));
    p.add('#1a1817', new THREE.CylinderGeometry(0.038, 0.038, 0.018, 16).rotateZ(Math.PI / 2).translate(x + s * 0.056, y + 0.145, z));
  }
}

/** Lyttestasjonen: valnøttbenk med to platespillere, to par hodetelefoner og opplyst «Staff picks»-hylle bak. */
export function listeningbar(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(113 + v), p = paintbox();
  const [W, D] = [1.44, 0.62];
  // Kropp med spilefront og benkeplate.
  p.add(CHARCOAL, box(W, 0.86, D - 0.04, 0, 0.43, 0));
  for (let k = 0; k < 12; k++) p.add(WALNUT, box(0.075, 0.68, 0.02, -W / 2 + 0.08 + k * 0.116, 0.46, D / 2 - 0.015));
  p.add(BRASS, box(W + 0.01, 0.025, D, 0, 0.86, 0));
  p.add(CREAM, box(W + 0.04, 0.04, D + 0.04, 0, 0.89, 0));
  // Bakvegg med opplyst bånd og 4 utvalgte LP-covere.
  p.add(WALNUT, box(W, 0.48, 0.05, 0, 1.14, -D / 2 + 0.025));
  p.add(BRASS, box(W, 0.025, 0.056, 0, 1.38, -D / 2 + 0.025));
  for (let k = 0; k < 4; k++) sleeveFront(p, rand, -0.5 + k * 0.335, 0.96, -D / 2 + 0.06, 0.28, k === 1);
  // To platespillere og to hodetelefoner på disken.
  turntable(p, -0.34, 0.91, 0.06, LABELS[v % LABELS.length]);
  turntable(p, 0.34, 0.91, 0.06, LABELS[(v + 2) % LABELS.length]);
  headphones(p, -0.64, 0.91, 0.08);
  headphones(p, 0.64, 0.91, 0.08);
  return p.parts({ color: '#e8b664', unlit: true, geoms: [box(W - 0.08, 0.035, 0.01, 0, 1.33, -D / 2 + 0.055)] });
}

/** Vindusutstilling på sokkel (props-boutique-window.js SHOW[8]): platespiller + skråstilt 12" vinyl foran retro LP-cover. */
export function vinylShowcase(p, y) {
  p.add('#d8643a', box(0.32, 0.32, 0.016, -0.05, y + 0.26, -0.09, 0.12));
  p.add('#efe1c4', box(0.24, 0.1, 0.02, -0.05, y + 0.32, -0.086, 0.12));
  p.add('#e6b14a', sphere(0.055, -0.05, y + 0.21, -0.08, 1, 10));
  verticalVinyl(p, 0.1, y + 0.27, -0.05, 0.155, '#e0523c');
  turntable(p, 0, y, 0.07, '#f0c044');
}
