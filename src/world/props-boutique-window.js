// Plakaten på veggen og sokkelen i vinduet i butikkene i kjøpesenteret, én utgave per butikktype (o.v = profilen i core/shopfronts.js):
// varehus, elektronikk, spillehall, kafé, parfymeri, leketøy, herreklær, godteri, platebutikk og klokke-/gullsmedbutikk.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { plane } from './props-seam-kit.js';
import { canvasTexture } from './props-story.js';
import { paintbox, sphere, cone, lollipop } from './props-boutique.js';
import { teddy } from './props-boutique-more.js';
import { vinylShowcase } from './props-boutique-records.js';
import { jewelShowcase } from './props-boutique-jewel.js';

// Bakgrunn, farge på motivet, skriftfarge, og de to linjene.
const POSTERS = [
  ['#e6dcc6', '#2f5f63', '#46384b', 'AUTUMN', 'the new season'],
  ['#1f3440', '#79c3c9', '#f4ece0', 'STEREO', 'hear the room'],
  ['#231a3c', '#e05fa8', '#ffd75e', 'HI-SCORE', 'one more game'],
  ['#efe3c8', '#7c424c', '#4a2d1a', 'COFFEE', 'always warm'],
  ['#f3c9d2', '#b8506c', '#6b2f42', 'Rosewater', 'you remember it'],
  ['#f0c654', '#d8483f', '#2f4f78', 'PLAY!', 'all day long'],
  ['#2c4a3b', '#c9a05a', '#f2ede2', 'Made to fit', 'since always'],
  ['#d8f0e6', '#d2505f', '#b8384a', 'Sweet', 'pick & mix'],
  ['#241b1a', '#e0a952', '#efe3cb', 'SIDE A', 'never stops spinning'],
  ['#1b2742', '#e4c26a', '#f3eee2', 'TIMELESS', 'gold, glass & quiet hours'],
];

/** Motivet på plakaten: noen få flate former om midten (cx, cy) med radius r. */
function motif(g, kind, cx, cy, r, color, paper) {
  const disc = (x, y, q, c = color) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, Math.PI * 2); g.fill(); };
  const rect = (x, y, w, h, c = color) => { g.fillStyle = c; g.fillRect(cx + x * r, cy + y * r, w * r, h * r); };
  const poly = (pts, c = color) => { g.fillStyle = c; g.beginPath(); for (const [x, y] of pts) g.lineTo(cx + x * r, cy + y * r); g.closePath(); g.fill(); };
  if (kind === 0) { poly([[-0.9, 0.9], [-0.65, -0.2], [0.65, -0.2], [0.9, 0.9]]); g.strokeStyle = color; g.lineWidth = r * 0.12; g.beginPath(); g.arc(cx, cy - r * 0.2, r * 0.42, Math.PI, 0); g.stroke(); disc(cx, cy + r * 0.12, r * 0.1, paper); }
  else if (kind === 1) for (let k = 5; k > 0; k--) disc(cx, cy, r * k * 0.19, k % 2 ? color : paper);
  else if (kind === 2) { poly([[-0.8, 0.8], [0, -0.9], [0.8, 0.8]]); disc(cx, cy + r * 0.25, r * 0.28, '#5fd0e0'); }
  else if (kind === 3) { rect(-0.65, -0.15, 1.1, 0.85); g.strokeStyle = color; g.lineWidth = r * 0.13; g.beginPath(); g.arc(cx + r * 0.5, cy + r * 0.2, r * 0.28, -1.5, 1.5); g.stroke(); rect(-0.85, 0.8, 1.6, 0.1); for (const x of [-0.4, -0.1, 0.2]) rect(x, -0.75, 0.07, 0.42); }
  else if (kind === 4) { rect(-0.5, -0.2, 1, 1); rect(-0.14, -0.5, 0.28, 0.3, '#c99f6c'); disc(cx, cy - r * 0.66, r * 0.2, '#c99f6c'); rect(-0.32, 0.05, 0.64, 0.5, paper); }
  else if (kind === 5) { disc(cx - r * 0.45, cy - r * 0.6, r * 0.24); disc(cx + r * 0.45, cy - r * 0.6, r * 0.24); disc(cx, cy, r * 0.75); disc(cx, cy + r * 0.25, r * 0.3, paper); disc(cx - r * 0.26, cy - r * 0.18, r * 0.08, '#1d1613'); disc(cx + r * 0.26, cy - r * 0.18, r * 0.08, '#1d1613'); disc(cx, cy + r * 0.16, r * 0.09, '#1d1613'); }
  else if (kind === 6) { poly([[-0.2, -0.9], [0.2, -0.9], [0.12, -0.55], [0.3, 0.6], [0, 0.95], [-0.3, 0.6], [-0.12, -0.55]]); }
  else if (kind === 7) { for (let k = 4; k > 0; k--) disc(cx, cy - r * 0.2, r * k * 0.18, k % 2 ? paper : color); rect(-0.05, 0.5, 0.1, 0.6, '#ffffff'); }
  else if (kind === 8) { disc(cx, cy, r * 0.88, '#171719'); g.strokeStyle = color; g.lineWidth = r * 0.05; for (const q of [0.72, 0.56]) { g.beginPath(); g.arc(cx, cy, r * q, 0, Math.PI * 2); g.stroke(); } disc(cx, cy, r * 0.32, '#c86d42'); disc(cx, cy, r * 0.06, paper); }
  else { poly([[0, -0.9], [0.78, -0.25], [0, 0.92], [-0.78, -0.25]]); poly([[-0.5, -0.25], [0.5, -0.25], [0, -0.82]], '#f3eee2'); g.strokeStyle = paper; g.lineWidth = r * 0.05; g.beginPath(); g.moveTo(cx - r * 0.78, cy - r * 0.25); g.lineTo(cx + r * 0.78, cy - r * 0.25); g.moveTo(cx, cy - r * 0.9); g.lineTo(cx, cy + r * 0.92); g.stroke(); }
}

/** Innrammet reklameplakat (key shopposter:v). */
export function shopposter(key) {
  const v = (+key.split(':')[1] || 0) % POSTERS.length;
  const [paper, color, ink, title, line] = POSTERS[v];
  const map = canvasTexture(0.72, 1.02, (g, W, H) => {
    g.fillStyle = paper;
    g.fillRect(0, 0, W, H);
    motif(g, v, W / 2, H * 0.4, W * 0.32, color, paper);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = `${title === title.toUpperCase() ? 'bold' : 'italic'} ${Math.round(H * 0.095)}px ${title === title.toUpperCase() ? 'Arial, sans-serif' : 'Georgia, serif'}`;
    g.fillText(title, W / 2, H * 0.83, W * 0.86);
    g.font = `${Math.round(H * 0.04)}px Georgia, serif`;
    g.fillText(line, W / 2, H * 0.905, W * 0.86);
  });
  return parts([
    { color: v === 1 || v === 2 ? '#2b2d31' : '#b08d4e', geoms: [box(0.8, 1.1, 0.03, 0, 0.55, 0)] },
    { color: '#ffffff', map, geoms: [plane(0.72, 1.02, 0, 0.55, 0.017)] },
  ]);
}

// Sokkelen og kanten på den, per butikktype.
const PLINTHS = [['#e6dcc6', '#b08d4e'], ['#7c8d99', '#9fd6da'], ['#24252c', '#e05fa8'], ['#a5707a', '#f3e8d2'], ['#f6e8e3', '#c99f6c'], ['#8db5da', '#f3cb70'], ['#7a5437', '#c9a05a'], ['#bfe5d8', '#fdfaf4'], ['#4c3328', '#d89b44'], ['#1f2d4d', '#d8b45c']];

/** Det som står på sokkelen, fra y = 0,8 og høyst 0,55 m høyt. */
const SHOW = [
  (p, y) => { // hatteske med hatt oppå
    p.add('#2f5f63', cylinder(0.19, 0.2, 0, y + 0.1, 0, 28));
    p.add('#b08d4e', cylinder(0.197, 0.04, 0, y + 0.19, 0, 28));
    p.add('#8f2f3a', cylinder(0.2, 0.014, 0, y + 0.218, 0, 28), cone(0.115, 0.095, 0.13, 0, y + 0.29, 0, 24));
    p.add('#f7f0de', cylinder(0.117, 0.03, 0, y + 0.24, 0, 24));
  },
  (p, y) => { // høyttaler
    p.add('#5a3a24', box(0.3, 0.5, 0.26, 0, y + 0.25, 0));
    p.add('#1c1d1f', box(0.27, 0.47, 0.01, 0, y + 0.25, 0.133));
    const ring = (r, cy, z, c) => p.add(c, new THREE.CylinderGeometry(r, r, 0.012, 26).rotateX(Math.PI / 2).translate(0, y + cy, z));
    ring(0.105, 0.16, 0.142, '#8b9196'); ring(0.09, 0.16, 0.146, '#2c2e31'); ring(0.035, 0.16, 0.151, '#8b9196'); ring(0.05, 0.37, 0.142, '#8b9196'); ring(0.04, 0.37, 0.146, '#2c2e31');
  },
  (p, y) => { // styrespak
    p.add('#3a3352', box(0.38, 0.14, 0.34, 0, y + 0.07, 0));
    p.add('#c6cbcf', cylinder(0.014, 0.24, -0.06, y + 0.25, 0, 10));
    p.add('#e2475a', sphere(0.065, -0.06, y + 0.4, 0, 1, 16));
    p.add('#f0b93a', cylinder(0.035, 0.03, 0.1, y + 0.152, 0.05, 16));
    p.add('#5fd0e0', cylinder(0.035, 0.03, 0.12, y + 0.152, -0.06, 16));
  },
  (p, y) => { // høyt kakefat med en stor kake
    p.add('#fdfaf4', cylinder(0.08, 0.02, 0, y + 0.01, 0, 20), cylinder(0.018, 0.12, 0, y + 0.07, 0, 10), cylinder(0.23, 0.016, 0, y + 0.135, 0, 30));
    p.add('#5b3423', cylinder(0.18, 0.13, 0, y + 0.208, 0, 28));
    p.add('#f7e7d3', cylinder(0.184, 0.03, 0, y + 0.285, 0, 28), cylinder(0.183, 0.02, 0, y + 0.2, 0, 28));
    for (let k = 0; k < 9; k++) p.add('#c23a48', sphere(0.024, Math.cos(k * 0.698) * 0.14, y + 0.315, Math.sin(k * 0.698) * 0.14, 1, 9));
  },
  (p, y) => { // kjempeflakong
    p.add('#f0b3c0', box(0.3, 0.34, 0.13, 0, y + 0.17, 0));
    p.add('#f7dbe0', box(0.17, 0.13, 0.004, 0, y + 0.16, 0.067));
    p.add('#c99f6c', box(0.306, 0.02, 0.136, 0, y + 0.335, 0), cylinder(0.05, 0.05, 0, y + 0.365, 0, 18), sphere(0.075, 0, y + 0.455, 0, 1, 18));
  },
  (p, y) => { teddy(p, 0, y, 0, 0.52); p.add('#d8483f', box(0.11, 0.05, 0.03, 0, y + 0.28, 0.17)); }, // bamsen med sløyfe
  (p, y) => { // sko på eske, og en flosshatt
    p.add('#c9a05a', box(0.36, 0.11, 0.26, 0, y + 0.055, 0));
    p.add('#17181a', cylinder(0.17, 0.014, 0, y + 0.118, 0, 28), cone(0.1, 0.112, 0.2, 0, y + 0.225, 0, 26));
    p.add('#8f2f3a', cylinder(0.105, 0.035, 0, y + 0.145, 0, 26));
  },
  (p, y) => { for (const [x, r, h, c] of [[-0.12, 0.13, 0.32, '#e2475a'], [0.13, 0.11, 0.22, '#69b8e0'], [0.02, 0.1, 0.42, '#f6b73c']]) lollipop(p, x, y + h, x * 0.3, r, c, h - r + 0.01); },
  (p, y) => vinylShowcase(p, y),
  (p, y) => jewelShowcase(p, y),
];

/** Sokkelen innenfor butikkvinduet (key plinth:v) med en ting fra butikken på. */
export function plinth(key) {
  const v = (+key.split(':')[1] || 0) % PLINTHS.length, p = paintbox();
  const [body, trim] = PLINTHS[v];
  p.add(body, box(0.5, 0.74, 0.5, 0, 0.41, 0));
  p.add(trim, box(0.56, 0.04, 0.56, 0, 0.02, 0), box(0.56, 0.03, 0.56, 0, 0.785, 0));
  SHOW[v](p, 0.8);
  return p.parts();
}
