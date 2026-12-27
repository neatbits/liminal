// Ting i arkadehallen (core/object-catalog-dress.js): neon på veggen og ringer i taket, airhockeybordet, kulebanen, vekslemaskinen og
// premieveggen. De lyser selv, og lyset deres bakes i rommet i neonets farge (glowColors). Forsiden mot +z.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { label, plane, rod, seeded } from './props-seam-kit.js';
import { sphere } from './props-boutique.js';
import { NEON } from '../core/object-catalog-dress.js';

const v = (key, n) => (+key.split(':')[1] || 0) % n;
const DARK = '#1c1a2a';

/** Et rør gjennom punktene (x, y). */
const line = (pts, r = 0.018) => pts.slice(1).map((p, i) => rod(r, [...pts[i], 0.03], [...p, 0.03], 7));
const circle = (cx, cy, r, n = 28) => Array.from({ length: n + 1 }, (_, k) => [cx + Math.cos((k / n) * Math.PI * 2) * r, cy + Math.sin((k / n) * Math.PI * 2) * r]);

/** Neonformen på veggen (o.v: fargen og formen): bølge, ringer, stjerne eller sikksakk. */
export function neonwave(key) {
  const n = v(key, NEON.length), other = NEON[(n + 1) % NEON.length];
  const wave = (y, a) => Array.from({ length: 33 }, (_, k) => [-1.2 + k * 0.075, y + Math.sin(k * 0.55) * a]);
  const zig = (y) => Array.from({ length: 9 }, (_, k) => [-1.2 + k * 0.3, y + (k % 2 ? 0.16 : -0.16)]);
  const star = Array.from({ length: 11 }, (_, k) => [Math.sin(k * Math.PI / 5) * (k % 2 ? 0.2 : 0.46), 0.5 + Math.cos(k * Math.PI / 5) * (k % 2 ? 0.2 : 0.46)]);
  const [a, b] = [
    [line(wave(0.62, 0.13)), line(wave(0.34, 0.13))],
    [[...line(circle(-0.62, 0.5, 0.38)), ...line(circle(0.62, 0.5, 0.38))], line(circle(0, 0.5, 0.38))],
    [line(star), [...line([[-1.2, 0.5], [-0.6, 0.5]]), ...line([[0.6, 0.5], [1.2, 0.5]])]],
    [line(zig(0.7)), line(zig(0.32))],
  ][n];
  return parts([
    { color: DARK, geoms: [box(0.1, 0.06, 0.03, -0.62, 0.5, -0.005), box(0.1, 0.06, 0.03, 0.62, 0.5, -0.005)] },
    { color: NEON[n], unlit: true, geoms: a },
    { color: other, unlit: true, geoms: b },
  ]);
}

/** Neonringen i taket: to ringer i hver sin farge i tynne vaiere. */
export function neonring(key) {
  const n = v(key, NEON.length), ring = (r, y) => new THREE.TorusGeometry(r, 0.028, 8, 48).rotateX(Math.PI / 2).translate(0, y, 0);
  return parts([
    { color: NEON[n], unlit: true, geoms: [ring(1.1, 0.06)] },
    { color: NEON[(n + 1) % NEON.length], unlit: true, geoms: [ring(0.72, 0.3)] },
    { color: '#4a4660', geoms: [0, 1, 2].flatMap((k) => { const [c, s] = [Math.cos(k * 2.094), Math.sin(k * 2.094)]; return [rod(0.004, [c * 1.1, 0.06, s * 1.1], [c * 0.2, 1.1, s * 0.2], 4), rod(0.004, [c * 0.72, 0.3, s * 0.72], [c * 0.2, 1.1, s * 0.2], 4)]; }) },
  ]);
}

/** Airhockeybordet (langs x): lysende flate med streker, mål, to køller og pucken, og en tavle over midten. */
export function airhockey() {
  const score = label('hockeyscore', 0.6, 0.2, '#120d18', [{ text: '0 : 0', size: 0.8, y: 0.54, color: '#ff5a4a', font: '"Courier New", monospace' }]);
  const flat = (w, d, x, z) => box(w, 0.003, d, x, 0.803, z);
  return parts([
    { color: '#2a2150', geoms: [box(2.1, 0.5, 1.1, 0, 0.52, 0), box(0.5, 0.28, 0.8, -0.6, 0.14, 0), box(0.5, 0.28, 0.8, 0.6, 0.14, 0)] },
    { color: '#9fc4d6', unlit: true, geoms: [box(2.02, 0.02, 1.02, 0, 0.79, 0)] },
    { color: '#ff4d9e', geoms: [box(2.2, 0.1, 0.07, 0, 0.82, 0.56), box(2.2, 0.1, 0.07, 0, 0.82, -0.56), ...[-1, 1].flatMap((s) => [box(0.07, 0.1, 0.36, s * 1.07, 0.82, 0.36), box(0.07, 0.1, 0.36, s * 1.07, 0.82, -0.36)])] },
    { color: '#d2384c', geoms: [flat(0.02, 1.0, 0, 0), flat(0.012, 1.0, -0.5, 0), flat(0.012, 1.0, 0.5, 0), cylinder(0.05, 0.03, -0.66, 0.815, 0.12, 16), cylinder(0.02, 0.06, -0.66, 0.85, 0.12, 10), cylinder(0.05, 0.03, 0.7, 0.815, -0.2, 16), cylinder(0.02, 0.06, 0.7, 0.85, -0.2, 10)] },
    { color: '#20242a', geoms: [cylinder(0.032, 0.012, 0.18, 0.808, 0.22, 14), rod(0.02, [0, 0.8, -0.58], [0, 1.55, -0.58]), box(0.66, 0.26, 0.08, 0, 1.6, -0.58)] },
    { color: '#ffffff', map: score, unlit: true, geoms: [plane(0.6, 0.2, 0, 1.6, -0.538), plane(0.6, 0.2, 0, 1.6, -0.622, Math.PI)] },
  ]);
}

/** Kulebanen: en lang, svak bakke opp mot fem ringer, med lysende poeng og kuler i renna. */
export function skeeball(key) {
  const color = NEON[v(key, NEON.length)];
  const map = label('skee', 0.7, 0.36, '#191428', [{ text: 'ROLL', size: 0.42, y: 0.34, color: '#ffd23f' }, { text: '000', size: 0.4, y: 0.74, color: '#ff5a4a', font: '"Courier New", monospace' }]);
  const lane = box(0.6, 0.05, 1.7, 0, 0, 0).rotateX(0.08).translate(0, 0.6, 0.35);
  const board = box(0.72, 0.05, 0.8, 0, 0, 0).rotateX(0.75).translate(0, 0.98, -0.82);
  const ring = (r, t) => new THREE.TorusGeometry(r, 0.014, 6, 22).rotateX(-Math.PI / 2 + 0.75).translate(0, 1.0 + t * Math.sin(0.75) + 0.02, -0.82 - t * Math.cos(0.75) + 0.02);
  return parts([
    { color: '#2b2545', geoms: [box(0.05, 0.85, 2.4, -0.37, 0.425, 0), box(0.05, 0.85, 2.4, 0.37, 0.425, 0), box(0.78, 1.95, 0.08, 0, 0.975, -1.2), box(0.05, 1.0, 0.8, -0.37, 1.3, -0.82), box(0.05, 1.0, 0.8, 0.37, 1.3, -0.82), box(0.72, 0.5, 0.05, 0, 0.27, 1.18)] },
    { color: '#c08a4e', geoms: [lane] },
    { color: '#3a3358', geoms: [board] },
    { color: '#f4f0e2', geoms: [ring(0.27, 0), ring(0.18, 0.05), ring(0.1, 0.1), ring(0.07, 0.3)] },
    { color, unlit: true, geoms: [box(0.012, 0.02, 2.4, -0.37, 0.86, 0), box(0.012, 0.02, 2.4, 0.37, 0.86, 0), box(0.78, 0.03, 0.03, 0, 1.96, -1.15)] },
    { color: '#ffffff', map, unlit: true, geoms: [plane(0.7, 0.36, 0, 1.72, -1.155)] },
    { color: '#a3372e', geoms: [-0.2, -0.06, 0.09].map((x) => sphere(0.045, x, 0.6, 1.1, 1, 10)) },
  ]);
}

/** Vekslemaskinen: kiosk i stål med stor, lysende TOKENS, seddelspor og skål. */
export function tokenmachine() {
  const map = label('tokens', 0.66, 0.5, '#ffcf3a', [{ text: 'TOKENS', size: 0.3, y: 0.36, color: '#7a1f3d' }, { text: '4 FOR 1', size: 0.2, y: 0.72, color: '#2a2150' }]);
  return parts([
    { color: '#6a4aa0', geoms: [box(0.76, 1.8, 0.55, 0, 0.9, 0)] },
    { color: '#b9bfc6', finish: 'steel', geoms: [box(0.62, 0.7, 0.012, 0, 0.88, 0.28), box(0.36, 0.05, 0.12, 0, 0.42, 0.31)] },
    { color: '#16181b', geoms: [box(0.2, 0.02, 0.016, -0.12, 1.05, 0.286), box(0.05, 0.1, 0.016, 0.18, 1.02, 0.286), box(0.3, 0.12, 0.01, 0, 0.5, 0.287)] },
    { color: '#4fe09a', unlit: true, geoms: [box(0.05, 0.02, 0.01, -0.12, 1.1, 0.29)] },
    { color: '#ffffff', map, unlit: true, geoms: [plane(0.66, 0.5, 0, 1.5, 0.281)] },
  ]);
}

const PLUSH = ['#f2a0bd', '#8fc7e8', '#f3cf4b', '#a58bd0', '#8fce8a', '#f08a5a'];

/** Premieveggen: hyller med kosedyr, baller og esker under et lysende PRIZES-skilt. */
export function prizewall(key) {
  const rand = seeded(29 + v(key, 2)), by = new Map(), shelves = [];
  const add = (c, ...g) => by.set(c, [...(by.get(c) ?? []), ...g]);
  [0.5, 0.95, 1.4, 1.82].forEach((y, row) => {
    shelves.push(box(1.88, 0.025, 0.4, 0, y - 0.012, 0.02));
    for (let x = -0.78; x < 0.85; x += row === 0 ? 0.39 : 0.26) {
      const c = PLUSH[Math.floor(rand() * PLUSH.length)], s = row === 0 ? 1.45 : 1, kind = rand();
      if (kind < 0.62) { // kosedyr: kropp, hode, ører og øyne
        add(c, sphere(0.085 * s, x, y + 0.08 * s, 0.05, 1, 9), sphere(0.066 * s, x, y + 0.205 * s, 0.06, 1, 9), sphere(0.024 * s, x - 0.045 * s, y + 0.265 * s, 0.05, 1, 6), sphere(0.024 * s, x + 0.045 * s, y + 0.265 * s, 0.05, 1, 6));
        add('#17151f', sphere(0.009 * s, x - 0.024 * s, y + 0.215 * s, 0.06 + 0.062 * s, 1, 5), sphere(0.009 * s, x + 0.024 * s, y + 0.215 * s, 0.06 + 0.062 * s, 1, 5));
      } else if (kind < 0.8) add(c, sphere(0.1 * s, x, y + 0.1 * s, 0.04, 1, 12));
      else add(c, box(0.18 * s, 0.22 * s, 0.14, x, y + 0.11 * s, 0.04));
    }
  });
  const map = label('prizes', 1.8, 0.3, '#2a1140', [{ text: 'PRIZES', size: 0.8, y: 0.55, color: '#ff7ac0' }]);
  return parts([
    { color: '#2b2545', geoms: [box(1.96, 2.5, 0.04, 0, 1.25, -0.2), box(0.05, 2.5, 0.44, -0.96, 1.25, 0), box(0.05, 2.5, 0.44, 0.96, 1.25, 0), box(1.9, 0.44, 0.42, 0, 0.22, 0), ...shelves, box(1.96, 0.36, 0.44, 0, 2.34, 0)] },
    { color: '#6b4f8c', unlit: true, geoms: [plane(1.88, 1.7, 0, 1.3, -0.175)] },
    { color: '#ffffff', map, unlit: true, geoms: [plane(1.8, 0.3, 0, 2.34, 0.223)] },
    ...[...by].map(([color, geoms]) => ({ color, geoms })),
  ]);
}
