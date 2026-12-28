// 80-talls neon / glow-in-the-dark minigolf-gjenstander til nivå 94 (gen/scene-minigolf.js):
// med ekte prosedyrelle teksturer (ribbepanel, 80-talls terrazzo/laminat-benkeplate, vevd markisestoff og bladnerver)
// og tynne neonrør langs kantene i stedet for store, glatte ensfargede flater. Forsiden mot +z, bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { label, plane, rod } from './props-seam-kit.js';
import { canvasTexture } from './props-story.js';
import { sphere } from './props-boutique.js';

const CYAN = '#36f6ff';
const PINK = '#ff3eb5';
const GOLD = '#ffe14d';

const TEX = {};
function tex(key, w, h, draw) {
  if (!TEX[key]) {
    const t = canvasTexture(w, h, draw);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    TEX[key] = t;
  }
  return TEX[key];
}

/** Mørkt 80-talls ribbepanel med fin trefiber/korning og skyggefuger (erstatter glatt mørk plast). */
const panelMap = () => tex('mgPanel', 0.5, 0.5, (g, w, h) => {
  g.fillStyle = '#251d3d';
  g.fillRect(0, 0, w, h);
  const step = Math.max(8, Math.round(w / 10));
  for (let x = 0; x < w; x += step) {
    g.fillStyle = x % (step * 2) === 0 ? '#2b2247' : '#211936';
    g.fillRect(x, 0, step - 2, h);
    g.fillStyle = 'rgba(0,0,0,0.38)';
    g.fillRect(x + step - 2, 0, 2, h);
    g.fillStyle = 'rgba(180,165,230,0.08)';
    g.fillRect(x, 0, 1, h);
  }
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % w, y = (i * 137) % h;
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    g.fillRect(x, y, 2, 2);
  }
});

/** 80-talls Memphis/terrazzo-benkeplate i mørk petroleumsblå med fargespetter og finkornet laminat. */
const counterMap = () => tex('mgCounter', 0.5, 0.5, (g, w, h) => {
  g.fillStyle = '#193548';
  g.fillRect(0, 0, w, h);
  const flecks = ['#36f6ff', '#ff5cc2', '#ffe14d', '#d9eef7', '#0e1f2c'];
  for (let i = 0; i < 650; i++) {
    const x = (i * 97 + (i % 7) * 13) % w, y = (i * 53 + (i % 11) * 19) % h;
    g.fillStyle = flecks[i % flecks.length];
    g.globalAlpha = i % 5 === 4 ? 0.32 : 0.45;
    g.fillRect(x, y, 2 + (i % 3), 2 + ((i >> 1) % 3));
  }
  g.globalAlpha = 1;
});

/** Vevd 80-talls stripete markisestoff med sømmer og stoffstruktur. */
const awningMap = () => tex('mgAwning', 0.5, 0.5, (g, w, h) => {
  const sw = Math.max(12, Math.round(w / 6));
  for (let x = 0; x < w; x += sw) {
    g.fillStyle = ((x / sw) | 0) % 2 === 0 ? '#a82974' : '#1b5f73';
    g.fillRect(x, 0, sw, h);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(x + sw - 2, 0, 2, h);
  }
  for (let y = 0; y < h; y += 3) {
    g.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    g.fillRect(0, y, w, 1);
  }
});

/** Palmeblad med tydelig midtnerve, sidenerver og grønnfarge-gradient. */
const leafMap = () => tex('mgLeaf', 0.25, 0.5, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#1e6e48');
  grad.addColorStop(1, '#44b86a');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(210,255,200,0.35)';
  g.fillRect(w / 2 - 1, 0, 2, h);
  g.strokeStyle = 'rgba(10,45,28,0.35)';
  g.lineWidth = 1;
  for (let y = 6; y < h; y += 8) {
    g.beginPath(); g.moveTo(w / 2, y); g.lineTo(0, y + 6); g.moveTo(w / 2, y); g.lineTo(w, y + 6); g.stroke();
  }
});

/** Køllestativ i teksturert ribbepanel med tynn cyan neonlist, seks puttere og neonskilt. */
export function golfrack() {
  const frame = [
    box(1.16, 0.08, 0.46, 0, 0.04, 0),
    box(0.08, 1.12, 0.36, -0.52, 0.6, 0),
    box(0.08, 1.12, 0.36, 0.52, 0.6, 0),
    box(1.12, 0.07, 0.24, 0, 0.78, -0.02),
    box(1.18, 0.34, 0.08, 0, 1.32, -0.1),
  ];
  const shafts = [], grips = [], heads = [];
  for (let k = 0; k < 6; k++) {
    const x = -0.38 + k * 0.152;
    shafts.push(rod(0.011, [x, 0.12, 0.02], [x, 0.98, -0.02], 8));
    grips.push(cylinder(0.016, 0.22, x, 0.96, -0.02, 8));
    heads.push(box(0.11, 0.032, 0.036, x + 0.03, 0.1, 0.03));
  }
  const sign = label('golfrack', 1.08, 0.28, '#100a22', [
    { text: 'NEON MINI GOLF PUTTERS', size: 0.32, y: 0.38, color: CYAN },
    { text: 'PRESS E TO PLAY', size: 0.24, y: 0.74, color: PINK },
  ]);
  return parts([
    { color: '#ffffff', map: panelMap(), geoms: frame },
    { color: '#d8dee4', finish: 'steel', geoms: shafts },
    { color: '#110d1b', geoms: grips },
    { color: CYAN, unlit: true, geoms: [...heads, box(1.16, 0.025, 0.025, 0, 1.14, -0.06)] },
    { color: '#ffffff', map: sign, unlit: true, geoms: [plane(1.08, 0.28, 0, 1.32, -0.056), plane(1.08, 0.28, 0, 1.32, -0.144, Math.PI)] },
  ]);
}

/** 80-talls neon-velkomstbue med ribbepanel-stolper, tynne neonrør og «COSMIC GREENS · 9 HOLES». */
export function golfarch() {
  const posts = [-1.75, 1.75].flatMap((x) => [
    box(0.22, 2.95, 0.22, x, 1.475, 0),
    box(0.32, 0.26, 0.32, x, 0.13, 0),
    box(0.3, 0.12, 0.3, x, 2.95, 0),
  ]);
  const beam = [box(3.9, 0.18, 0.3, 0, 3.06, 0), box(3.6, 0.68, 0.14, 0, 3.48, 0)];
  const cyanTubes = [...[-1.63, 1.63].map((x) => box(0.03, 2.8, 0.03, x, 1.5, 0.11)), box(3.8, 0.035, 0.035, 0, 2.96, 0.15)];
  const pinkTubes = [box(3.72, 0.04, 0.18, 0, 3.84, 0), box(3.72, 0.035, 0.035, 0, 3.13, 0.15)];
  const sign = label('cosmicgreens', 3.4, 0.58, '#100a22', [
    { text: 'COSMIC GREENS', size: 0.44, y: 0.42, color: PINK },
    { text: '80s NEON MINI GOLF · 9 HOLES', size: 0.2, y: 0.78, color: CYAN },
  ]);
  return parts([
    { color: '#ffffff', map: panelMap(), geoms: [...posts, ...beam] },
    { color: CYAN, unlit: true, geoms: cyanTubes },
    { color: PINK, unlit: true, geoms: pinkTubes },
    { color: '#ffffff', map: sign, unlit: true, geoms: [plane(3.4, 0.58, 0, 3.48, 0.075), plane(3.4, 0.58, 0, 3.48, -0.075, Math.PI)] },
  ]);
}

/** Kosmisk neon-parklykt med stål-stolpe, frostet cyan glasskuppel og tynn magenta ring. */
export function golflantern() {
  const pole = [cylinder(0.11, 0.16, 0, 0.08, 0, 12), cylinder(0.045, 1.95, 0, 1.05, 0, 12), cylinder(0.09, 0.06, 0, 2.02, 0, 12)];
  return parts([
    { color: '#2b2442', finish: 'steel', geoms: [...pole, cylinder(0.12, 0.04, 0, 2.4, 0, 12)] },
    { color: '#9cf7ff', unlit: true, geoms: [sphere(0.18, 0, 2.22, 0, 1, 14)] },
    { color: PINK, unlit: true, geoms: [new THREE.TorusGeometry(0.22, 0.016, 6, 20).rotateX(Math.PI / 2).translate(0, 2.22, 0)] },
  ]);
}

export function golfbridge() {
  return parts([
    { color: '#ffffff', map: panelMap(), geoms: [box(1.9, 0.1, 2.8, 0, 0.08, 0)] },
    { color: CYAN, unlit: true, geoms: [-0.9, 0.9].map((s) => rod(0.03, [s, 0.82, -1.3], [s, 0.82, 1.3], 8)) },
  ]);
}

/** 80-talls neon-klubbhus med ribbepanel, terrazzo-benkeplate, vevd markise og tynne neonrør langs kantene. */
export function golfclubhouse() {
  const body = [box(3.4, 1.05, 1.35, 0, 0.525, 0), box(3.7, 0.16, 1.75, 0, 2.98, 0), box(3.0, 0.56, 0.1, 0, 3.34, 0.65)];
  const posts = [-1.55, 1.55].flatMap((x) => [-0.55, 0.55].map((z) => cylinder(0.08, 1.9, x, 2.0, z, 12)));
  const top = [box(3.56, 0.09, 1.52, 0, 1.09, 0)];
  const awning = [box(3.62, 0.07, 0.76, 0, 0, 0).rotateX(0.32).translate(0, 2.86, 0.92)];
  // Tynne neonrør langs sokkel og benkekant – ikke en hel selvlysende plate!
  const pinkTrim = [
    box(3.44, 0.032, 0.032, 0, 0.08, 0.68), box(3.44, 0.032, 0.032, 0, 0.08, -0.68),
    box(0.032, 0.032, 1.38, -1.71, 0.08, 0), box(0.032, 0.032, 1.38, 1.71, 0.08, 0),
  ];
  const cyanTrim = [
    box(3.58, 0.028, 0.028, 0, 1.09, 0.76), box(3.58, 0.028, 0.028, 0, 1.09, -0.76),
    box(0.028, 0.028, 1.54, -1.78, 1.09, 0), box(0.028, 0.028, 1.54, 1.78, 1.09, 0),
  ];
  const sign = label('clubhouse', 2.8, 0.48, '#100a22', [
    { text: 'COSMIC CLUBHOUSE', size: 0.36, y: 0.42, color: GOLD },
    { text: 'NEON MINI GOLF · EST. 1986', size: 0.2, y: 0.78, color: CYAN },
  ]);
  return parts([
    { color: '#ffffff', map: panelMap(), geoms: [...body, ...posts] },
    { color: '#ffffff', map: counterMap(), geoms: top },
    { color: '#ffffff', map: awningMap(), geoms: awning },
    { color: PINK, unlit: true, geoms: pinkTrim },
    { color: CYAN, unlit: true, geoms: cyanTrim },
    { color: '#ffffff', map: sign, unlit: true, geoms: [plane(2.8, 0.48, 0, 3.34, 0.705), plane(2.8, 0.48, 0, 3.34, 0.595, Math.PI)] },
  ]);
}

/** Postmodernistisk 80-talls neon-buepergola med ribbepanel-søyler, tynn magenta neonbue og cyan topplist. */
export function golfpergola() {
  const body = [
    ...[-1.85, 1.85].flatMap((x) => [cylinder(0.11, 3.1, x, 1.55, 0, 14), box(0.34, 0.24, 0.34, x, 0.12, 0), box(0.3, 0.14, 0.3, x, 3.12, 0)]),
    box(4.1, 0.16, 0.26, 0, 3.24, 0),
  ];
  return parts([
    { color: '#ffffff', map: panelMap(), geoms: body },
    { color: PINK, unlit: true, geoms: [new THREE.TorusGeometry(1.75, 0.04, 8, 28, Math.PI).translate(0, 1.5, 0)] },
    { color: CYAN, unlit: true, geoms: [box(4.14, 0.035, 0.035, 0, 3.33, 0.13), box(4.14, 0.035, 0.035, 0, 3.33, -0.13)] },
  ]);
}

/** Plantekasse i teksturert ribbepanel med tynn neonkant og palmeblader med bladnerver. */
export function golfplanter() {
  const base = [box(1.5, 0.56, 1.5, 0, 0.28, 0), box(1.62, 0.08, 1.62, 0, 0.58, 0)];
  const trim = [
    box(1.64, 0.028, 0.028, 0, 0.62, 0.81), box(1.64, 0.028, 0.028, 0, 0.62, -0.81),
    box(0.028, 0.028, 1.64, -0.81, 0.62, 0), box(0.028, 0.028, 1.64, 0.81, 0.62, 0),
  ];
  const leaves = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    leaves.push(box(0.2, 0.03, 0.95, 0, 0, 0.42).rotateX(-0.48 - (k % 2) * 0.2).rotateY(a).translate(0, 0.85, 0));
  }
  return parts([
    { color: '#ffffff', map: panelMap(), geoms: base },
    { color: '#2b201c', geoms: [box(1.36, 0.06, 1.36, 0, 0.57, 0)] },
    { color: PINK, unlit: true, geoms: trim },
    { color: '#ffffff', map: leafMap(), geoms: leaves },
  ]);
}

export const MINIGOLF_BUILDERS = { golfrack, golfarch, golflantern, golfbridge, golfclubhouse, golfpergola, golfplanter };
