// Butikkinnredningen for parfymeriet og godteributikken i kjøpesenteret (core/object-catalog-shops.js): montre med lys bak varene.
// Leketøy, klær, vesker, kafé, plakater og vindusutstillinger: props-boutique-more.js. Forsiden mot +z og bunnen i y = 0. Fargene
// uten tekstur slås sammen til én del (world/object-parts.js), så mange farger koster ikke flere tegnekall.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { plane, seeded } from './props-seam-kit.js';

export const sphere = (r, x, y, z, sy = 1, seg = 10) => new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)).scale(1, sy, 1).translate(x, y, z);
export const cone = (r0, r1, h, x, y, z, seg = 12) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y, z);

/** Samler geometri per farge: add('#fff', geom, …), og parts() til slutt. */
export function paintbox() {
  const colors = new Map();
  return {
    add(color, ...geoms) {
      if (!colors.has(color)) colors.set(color, []);
      colors.get(color).push(...geoms);
    },
    parts: (...more) => parts([...[...colors].map(([color, geoms]) => ({ color, geoms })), ...more]),
  };
}

export const pickOf = (rand, list) => list[Math.floor(rand() * list.length)];

/**
 * En monter mot veggen: kropp, topplist og sokkel, lys bakvegg (lyser selv) og hyller.
 * @returns hyllenes overflate (y), nederst først
 */
export function cabinet(p, { W, H, D, body, trim, shelf, ys }) {
  const bz = -D / 2;
  p.add(body, box(W, H, 0.04, 0, H / 2, bz + 0.02), box(0.05, H, D, -W / 2 + 0.025, H / 2, 0), box(0.05, H, D, W / 2 - 0.025, H / 2, 0),
    box(W - 0.1, 0.32, D - 0.02, 0, 0.16, -0.01), box(W - 0.1, 0.2, D, 0, H - 0.1, 0));
  p.add(trim, box(W, 0.03, 0.012, 0, 0.335, D / 2 - 0.006), box(W, 0.03, 0.012, 0, H - 0.2, D / 2 - 0.006), box(W, 0.025, 0.012, 0, H - 0.013, D / 2 - 0.006));
  for (const y of ys) p.add(shelf, box(W - 0.1, 0.022, D - 0.08, 0, y - 0.011, -0.01));
  return ys;
}

/** Den lysende bakveggen i en monter. */
export const backlight = (W, H, D, color, y0 = 0.36, y1 = H - 0.2) => ({ color, unlit: true, geoms: [plane(W - 0.1, y1 - y0, 0, (y0 + y1) / 2, -D / 2 + 0.045)] });

const SCENTS = ['#f0b3c0', '#f6d8b0', '#d0b2d8', '#bcdcd9', '#f8e8cd', '#e59aa6', '#dde5bd'];

/** En parfymeflakong: firkantet, rund eller slank, med hals og kork. */
function flacon(p, rand, x, y, z, s = 1) {
  const color = pickOf(rand, SCENTS), cap = pickOf(rand, ['#c99f6c', '#f7efe6', '#2e2a2c']);
  const kind = Math.floor(rand() * 4), h = (0.09 + rand() * 0.06) * s;
  if (kind === 0) p.add(color, box(0.075 * s, h, 0.04 * s, x, y + h / 2, z));
  else if (kind === 1) p.add(color, sphere(0.045 * s, x, y + 0.045 * s, z, 1, 8));
  else if (kind === 2) p.add(color, cone(0.045 * s, 0.022 * s, h, x, y + h / 2, z, 8));
  else p.add(color, cylinder(0.024 * s, h * 1.25, x, y + h * 0.625, z, 8));
  const top = kind === 1 ? 0.088 * s : kind === 3 ? h * 1.25 : h;
  p.add(cap, cylinder(0.014 * s, 0.035 * s, x, y + top + 0.0175 * s, z, 8));
  return top + 0.035 * s;
}

/** Parfymemonteren: hvit med gull, fem hyller med flakonger i rader og gaveesker nederst. */
export function perfumewall(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(11 + v), p = paintbox();
  const [W, H, D] = [1.84, 2.25, 0.4];
  const ys = cabinet(p, { W, H, D, body: '#f6e8e3', trim: '#c99f6c', shelf: '#fff7f2', ys: [0.42, 0.78, 1.1, 1.42, 1.74] });
  ys.forEach((y, k) => {
    if (k === 0) { // gaveesker med sløyfe
      for (let x = -0.74; x < 0.8; x += 0.21) {
        const w = 0.13 + rand() * 0.05, h = 0.09 + rand() * 0.12;
        p.add(pickOf(rand, ['#f0c3cd', '#f8ece6', '#b0687c']), box(w, h, 0.16, x, y + h / 2, 0.02));
        p.add('#c99f6c', box(0.018, h + 0.003, 0.164, x, y + h / 2, 0.02));
      }
      return;
    }
    // Rader med tre like tette grupper, og et tomrom her og der.
    for (let x = -0.8; x < 0.83; x += 0.1) if (rand() > 0.14) flacon(p, rand, x, y, 0.06 + rand() * 0.05), rand() > 0.5 && flacon(p, rand, x + 0.03, y, -0.07);
  });
  return p.parts(backlight(W, H, D, '#c9a5a6'));
}

/** Prøvebordet i parfymeriet: avrundet disk i rosa med gullbånd, speil på fot, brett med flakonger og en stor utstillingsflakong. */
export function perfumebar(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(31 + v), p = paintbox();
  p.add('#f2cdd5', box(0.9, 0.86, 0.62, 0, 0.45, 0), cylinder(0.31, 0.86, -0.42, 0.45, 0, 24), cylinder(0.31, 0.86, 0.42, 0.45, 0, 24));
  p.add('#c99f6c', box(0.9, 0.03, 0.64, 0, 0.1, 0), cylinder(0.32, 0.03, -0.42, 0.1, 0, 24), cylinder(0.32, 0.03, 0.42, 0.1, 0, 24));
  p.add('#fdf6f1', box(0.84, 0.04, 0.68, 0, 0.9, 0), cylinder(0.34, 0.04, -0.41, 0.9, 0, 24), cylinder(0.34, 0.04, 0.41, 0.9, 0, 24));
  // Speilet: gullramme og lys flate, litt på skrå.
  const disc = (r, h, z) => new THREE.CylinderGeometry(r, r, h, 28).rotateX(Math.PI / 2 - 0.12).translate(-0.44, 1.24, z);
  p.add('#c99f6c', disc(0.17, 0.02, -0.02), cylinder(0.012, 0.16, -0.44, 1.0, -0.02, 8), cylinder(0.08, 0.015, -0.44, 0.928, -0.02, 20));
  p.add('#dfe7ea', disc(0.15, 0.024, -0.018));
  // Den store flakongen midt på.
  p.add('#f0b3c0', box(0.2, 0.24, 0.09, 0.02, 1.04, -0.06));
  p.add('#c99f6c', cylinder(0.035, 0.05, 0.02, 1.185, -0.06, 14), sphere(0.05, 0.02, 1.25, -0.06, 1, 12));
  p.add('#c99f6c', box(0.4, 0.012, 0.22, 0.42, 0.926, 0.05));
  for (let k = 0; k < 8; k++) flacon(p, rand, 0.27 + (k % 4) * 0.1, 0.932, k < 4 ? 0 : 0.1);
  for (let k = 0; k < 5; k++) p.add('#fffaf2', box(0.018, 0.002, 0.13, -0.2 + k * 0.03, 0.922 + k * 0.001, 0.18, k * 0.25)); // duftstrimler
  return p.parts();
}

const CANDY = ['#e8717e', '#f8cd76', '#94cbe8', '#9fd391', '#f5b3ca', '#b796d2', '#fff3e0', '#f4a271', '#7d5440'];

/** Smågodtveggen: to rader rør fulle av godteri med tappekran, og skuffer med lokk under, på hvit monter. */
export function sweetwall(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(53 + v), p = paintbox();
  const [W, H, D] = [1.84, 2.15, 0.45];
  cabinet(p, { W, H, D, body: '#fbf7ef', trim: '#d2505f', shelf: '#fffdf8', ys: [0.42, 1.02, 1.52] });
  let last = -1;
  const next = () => { let k; do k = Math.floor(rand() * CANDY.length); while (k === last); return CANDY[(last = k)]; };
  for (const y0 of [1.03, 1.53]) for (let k = 0; k < 9; k++) {
    const x = -0.76 + k * 0.19, fill = 0.14 + rand() * 0.2, color = next();
    p.add(color, cylinder(0.07, fill, x, y0 + 0.05 + fill / 2, 0, 12));
    // Kuler øverst i røret, så det ser ut som godteri og ikke maling.
    for (let b = 0; b < 5; b++) p.add(color, sphere(0.026, x + Math.cos(b * 1.257) * 0.042, y0 + 0.052 + fill, Math.sin(b * 1.257) * 0.042, 1, 6));
    p.add('#d2505f', cylinder(0.076, 0.03, x, y0 + 0.4, 0, 12));
    p.add('#c9ced0', cylinder(0.076, 0.045, x, y0 + 0.025, 0, 12), box(0.035, 0.03, 0.09, x, y0 + 0.03, 0.1));
  }
  for (let row = 0; row < 2; row++) for (let k = 0; k < 7; k++) {
    const x = -0.735 + k * 0.245, y = 0.43 + row * 0.27, z = row ? -0.03 : 0.04;
    p.add('#e9e4da', box(0.23, 0.13, 0.26, x, y + 0.065, z));
    const color = next();
    for (let b = 0; b < 12; b++) p.add(color, sphere(0.03, x - 0.08 + (b % 4) * 0.053, y + 0.135 + rand() * 0.02, z - 0.07 + Math.floor(b / 4) * 0.07, 1, 6));
  }
  return p.parts(backlight(W, H, D, '#bdb3a8'));
}

/** En stor, flat slikkepinne med spiral (to farger i ringer). */
export function lollipop(p, x, y, z, r, color, stick = 0.4) {
  const ring = (rad, d, c) => p.add(c, new THREE.CylinderGeometry(rad, rad, d, 22).rotateX(Math.PI / 2).translate(x, y, z));
  ring(r, 0.03, color);
  ring(r * 0.78, 0.036, '#fff8ee');
  ring(r * 0.55, 0.042, color);
  ring(r * 0.3, 0.048, '#fff8ee');
  p.add('#fdfaf2', cylinder(0.009, stick, x, y - r - stick / 2 + 0.01, z, 6));
}

/** Det runde bordet i godteributikken: tre etasjer med krukker, og store slikkepinner i midten. */
export function sweetbar(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(71 + v), p = paintbox();
  p.add('#bfe5d8', cylinder(0.5, 0.62, 0, 0.31, 0, 28), cylinder(0.33, 0.2, 0, 0.76, 0, 24), cylinder(0.12, 0.2, 0, 0.98, 0, 18));
  p.add('#fdfaf4', cylinder(0.55, 0.04, 0, 0.64, 0, 32), cylinder(0.37, 0.03, 0, 0.875, 0, 28), cylinder(0.55, 0.05, 0, 0.025, 0, 32));
  const jar = (x, y, z) => {
    const color = pickOf(rand, CANDY);
    p.add(color, cylinder(0.055, 0.12, x, y + 0.065, z, 12), sphere(0.052, x, y + 0.125, z, 0.6, 10));
    p.add('#d5dcdc', cylinder(0.058, 0.012, x, y + 0.006, z, 12));
    p.add('#d2505f', cylinder(0.045, 0.03, x, y + 0.17, z, 12), sphere(0.014, x, y + 0.195, z, 1, 6));
  };
  for (let k = 0; k < 11; k++) jar(Math.cos((k * Math.PI * 2) / 11) * 0.45, 0.66, Math.sin((k * Math.PI * 2) / 11) * 0.45);
  for (let k = 0; k < 7; k++) jar(Math.cos((k * Math.PI * 2) / 7) * 0.27, 0.89, Math.sin((k * Math.PI * 2) / 7) * 0.27);
  for (let k = 0; k < 5; k++) {
    const a = (k * Math.PI * 2) / 5;
    lollipop(p, Math.cos(a) * 0.09, 1.38 + (k % 2) * 0.12, Math.sin(a) * 0.09, 0.105, CANDY[(k * 2 + v) % 6], 0.3);
  }
  return p.parts();
}
