// Ting i klasserommet (core/object-catalog-dress.js): elevpulten og -stolen, verdenskartet, plakatene, barnetegningene på snor og
// knaggrekka. Forsiden mot +z. Kartet og plakatene er egne tegninger; kartet viser en verden som nesten stemmer.
import { box, parts } from './props-geo.js';
import { canvasTexture } from './props-story.js';
import { plane, rod, seeded } from './props-seam-kit.js';

const v = (key) => +key.split(':')[1] || 0;
const maps = new Map();
const once = (key, make) => (maps.has(key) ? maps.get(key) : maps.set(key, make()).get(key));

/** Elevpulten: treplate med blyantrille, åpen hylle under og to stålbein med føtter. Eleven sitter på −z-siden. */
export function pupildesk() {
  const legs = [];
  for (const s of [-1, 1]) legs.push(rod(0.014, [s * 0.3, 0.02, -0.22], [s * 0.3, 0.02, 0.22]), rod(0.014, [s * 0.3, 0.02, 0.05], [s * 0.3, 0.7, 0.05]), rod(0.012, [s * 0.3, 0.68, -0.2], [s * 0.3, 0.68, 0.2]));
  legs.push(rod(0.012, [-0.3, 0.2, 0.05], [0.3, 0.2, 0.05]));
  return parts([
    { color: '#c99c62', finish: 'wood', geoms: [box(0.7, 0.026, 0.5, 0, 0.745, 0)] },
    { color: '#8f6a3e', finish: 'wood', geoms: [box(0.5, 0.004, 0.025, 0, 0.759, 0.2), box(0.7, 0.028, 0.008, 0, 0.745, -0.252)] },
    { color: '#5b7f86', finish: 'paint', geoms: [box(0.58, 0.014, 0.4, 0, 0.6, 0), box(0.58, 0.13, 0.014, 0, 0.665, 0.2), box(0.014, 0.13, 0.4, -0.285, 0.665, 0), box(0.014, 0.13, 0.4, 0.285, 0.665, 0)] },
    { color: '#8e979b', finish: 'steel', geoms: legs },
  ]);
}

/** Elevstolen: buet finér i sete og rygg på stålrør. Ryggen er bak (−z). */
export function pupilchair() {
  const steel = [];
  for (const s of [-1, 1]) steel.push(rod(0.011, [s * 0.17, 0, 0.18], [s * 0.15, 0.42, 0.13]), rod(0.011, [s * 0.17, 0, -0.2], [s * 0.15, 0.42, -0.14]), rod(0.011, [s * 0.15, 0.42, -0.14], [s * 0.15, 0.78, -0.2]), rod(0.011, [s * 0.15, 0.42, 0.13], [s * 0.15, 0.42, -0.14]));
  const back = [-1, 0, 1].map((k) => box(0.14, 0.18, 0.014, k * 0.125, 0.7, -0.195 + Math.abs(k) * 0.016, -k * 0.24));
  return parts([
    { color: '#c08d52', finish: 'wood', geoms: [box(0.38, 0.016, 0.3, 0, 0.435, 0.0), box(0.38, 0.014, 0.08, 0, 0.427, 0.17), ...back] },
    { color: '#8e979b', finish: 'steel', geoms: steel },
  ]);
}

/** Verdenskartet på rull: land som nesten er de man kjenner, med gradnett og treliste oppe og nede. */
export function worldmap() {
  const map = once('world', () => canvasTexture(1.7, 1.02, (g, W, H) => {
    g.fillStyle = '#a9cfd6';
    g.fillRect(0, 0, W, H);
    const rand = seeded(23);
    const lands = [['#d9c27a', 0.2, 0.32, 0.12, 0.15], ['#c88f6a', 0.27, 0.68, 0.07, 0.18], ['#9fb870', 0.5, 0.28, 0.08, 0.1], ['#d8a86a', 0.53, 0.58, 0.09, 0.18], ['#c9b1cf', 0.7, 0.3, 0.17, 0.15], ['#b9c97f', 0.83, 0.72, 0.08, 0.07], ['#e4dcc6', 0.41, 0.13, 0.05, 0.05], ['#d9988a', 0.93, 0.5, 0.03, 0.1]];
    for (const [color, x, y, rx, ry] of lands) {
      g.fillStyle = color;
      g.strokeStyle = 'rgba(70,60,50,0.55)';
      g.lineWidth = 2;
      g.beginPath();
      for (let a = 0; a < 26; a++) {
        const r = 0.68 + rand() * 0.42, t = (a / 26) * Math.PI * 2;
        g[a ? 'lineTo' : 'moveTo']((x + Math.cos(t) * rx * r) * W, (y + Math.sin(t) * ry * r) * H);
      }
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.strokeStyle = 'rgba(40,80,95,0.28)';
    g.lineWidth = 1;
    for (let k = 1; k < 12; k++) { g.beginPath(); g.moveTo((k / 12) * W, 0); g.lineTo((k / 12) * W, H); g.moveTo(0, (k / 12) * H); g.lineTo(W, (k / 12) * H); g.stroke(); }
    g.fillStyle = '#f4ecd6';
    g.fillRect(W * 0.03, H * 0.8, W * 0.26, H * 0.14);
    g.fillStyle = '#3a3a34';
    g.font = `bold ${Math.round(H * 0.07)}px Georgia, serif`;
    g.fillText('THE WORLD', W * 0.045, H * 0.89);
  }));
  return parts([{ color: '#ffffff', map, geoms: [plane(1.7, 1.02, 0, 0.56, 0.012)] }, { color: '#7a5533', geoms: [rod(0.018, [-0.9, 1.08, 0], [0.9, 1.08, 0]), rod(0.018, [-0.9, 0.04, 0], [0.9, 0.04, 0])] }]);
}

const POSTERS = [['ABC', 'DEF', '#e9c84f', '#7a3524'], ['1 2 3', '4 5 6', '#7fb6a6', '#1f3d3a'], ['LISTEN', 'WAIT', '#e58f6b', '#40231b'], ['QUIET', 'PLEASE', '#8fa9cf', '#1d2c46']];

/** En falmet plakat på veggen (o.v: teksten). */
export function classposter(key) {
  const n = v(key) % POSTERS.length, [a, b, bg, ink] = POSTERS[n];
  const map = once(`poster:${n}`, () => canvasTexture(0.6, 0.84, (g, W, H) => {
    g.fillStyle = '#f3ecd9';
    g.fillRect(0, 0, W, H);
    g.fillStyle = bg;
    g.fillRect(W * 0.06, H * 0.05, W * 0.88, H * 0.9);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath();
    g.arc(W / 2, H * 0.5, W * 0.33, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = `900 ${Math.round(W * 0.19)}px Arial, Helvetica, sans-serif`;
    g.fillText(a, W / 2, H * 0.47);
    g.fillText(b, W / 2, H * 0.62);
  }));
  return parts([{ color: '#ffffff', map, geoms: [plane(0.6, 0.84, 0, 0.42, 0.004)] }, { color: '#d9d2bd', geoms: [box(0.6, 0.84, 0.004, 0, 0.42, 0)] }]);
}

/** Barnetegninger på en snor: seks ark med hus, soler og folk – og ett helt likt på alle rekkene, med en gul firkant. */
export function paperrow(key) {
  const n = v(key) % 3;
  const map = once(`papers:${n}`, () => canvasTexture(1.8, 0.3, (g, W, H) => {
    const rand = seeded(7 + n), w = W / 6;
    for (let k = 0; k < 6; k++) {
      const x = k * w;
      g.fillStyle = ['#f3dc8c', '#f4efe0', '#a9d3dc', '#f4efe0', '#efb7a0', '#c5dca0'][(k + (k === 3 ? 0 : n)) % 6];
      g.fillRect(x, 0, w, H);
      const line = (color, draw) => { g.strokeStyle = color; g.lineWidth = 4; g.beginPath(); draw(); g.stroke(); };
      if (k === 3) { line('#d9b32a', () => g.rect(x + w * 0.3, H * 0.25, w * 0.4, H * 0.5)); continue; }
      const c = ['#c8443d', '#3b6fb0', '#3f8f4e', '#7a4f9a'][Math.floor(rand() * 4)];
      line('#5a9e4a', () => { g.moveTo(x + 8, H * 0.82); g.lineTo(x + w - 8, H * 0.8); });
      if (rand() < 0.5) line(c, () => { g.rect(x + w * 0.25, H * 0.45, w * 0.35, H * 0.35); g.moveTo(x + w * 0.2, H * 0.46); g.lineTo(x + w * 0.42, H * 0.24); g.lineTo(x + w * 0.65, H * 0.46); });
      else line(c, () => { g.arc(x + w * 0.45, H * 0.36, H * 0.09, 0, 7); g.moveTo(x + w * 0.45, H * 0.45); g.lineTo(x + w * 0.45, H * 0.66); g.lineTo(x + w * 0.35, H * 0.8); g.moveTo(x + w * 0.45, H * 0.66); g.lineTo(x + w * 0.55, H * 0.8); g.moveTo(x + w * 0.3, H * 0.54); g.lineTo(x + w * 0.6, H * 0.54); });
      line('#eab72f', () => g.arc(x + w * 0.82, H * 0.17, H * 0.07, 0, 7));
    }
  }));
  // Hvert ark for seg, litt fra hverandre på snoren.
  const sheets = Array.from({ length: 6 }, (_, k) => {
    const g = plane(0.26, 0.3, -0.8 + k * 0.32, 0.15, 0.008);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (k + uv.getX(i)) / 6);
    return g;
  });
  return parts([{ color: '#ffffff', map, geoms: sheets }, { color: '#6e5a40', geoms: [rod(0.004, [-0.98, 0.3, 0.004], [0.98, 0.3, 0.004], 4)] }]);
}

/** Knaggrekka: et bord med knagger, og jakker noen har glemt (o.v: hvor mange). */
export function coatpegs(key) {
  const n = v(key) % 3, pegs = [], coats = [[], [], []];
  for (let k = 0; k < 8; k++) {
    const x = -0.84 + k * 0.24;
    pegs.push(rod(0.008, [x, 0.92, 0], [x, 0.95, 0.09], 6));
    if ([1, 4, 6][n] === k || (n === 1 && k === 2)) coats[(k + n) % 3].push(box(0.3, 0.16, 0.12, x, 0.84, 0.06), box(0.24, 0.6, 0.13, x, 0.5, 0.06), box(0.07, 0.5, 0.09, x - 0.16, 0.56, 0.06), box(0.07, 0.5, 0.09, x + 0.16, 0.56, 0.06));
  }
  return parts([
    { color: '#a97c4a', geoms: [box(1.94, 0.12, 0.024, 0, 0.93, -0.02)] },
    { color: '#c9a04e', finish: 'brass', geoms: pegs },
    ...coats.map((geoms, k) => ({ color: ['#a83a34', '#37598a', '#c79a35'][k], geoms })).filter((c) => c.geoms.length),
  ]);
}
