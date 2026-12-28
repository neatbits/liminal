// Iconic 1985 shopping mall props: backlit "YOU ARE HERE" directory kiosk, curved acoustic-hood
// payphone station and 4-sided brass atrium pedestal clock. Facing +z.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { plane } from './props-seam-kit.js';
import { sphere } from './props-boutique.js';
import { makeCanvas } from '../textures/paint.js';

const texCache = new Map();
function cached(key, w, h, draw) {
  if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') return null;
  if (texCache.has(key)) return texCache.get(key);
  const { canvas, ctx } = makeCanvas(w);
  canvas.width = w;
  canvas.height = h;
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

function directoryTex() {
  return cached('malldirectory', 512, 640, (ctx, W, H) => {
    ctx.fillStyle = '#f8f0ea';
    ctx.fillRect(0, 0, W, H);
    // Header band
    ctx.fillStyle = '#265c62';
    ctx.fillRect(0, 0, W, 108);
    ctx.fillStyle = '#f28ec0';
    ctx.fillRect(0, 100, W, 8);
    ctx.fillStyle = '#68e2d8';
    ctx.fillRect(0, 108, W, 6);
    ctx.fillStyle = '#fff6ec';
    ctx.textAlign = 'center';
    ctx.font = '700 34px "Trebuchet MS", sans-serif';
    ctx.fillText('GALLERIA', W / 2, 50);
    ctx.fillStyle = '#a8eee8';
    ctx.font = '600 18px "Trebuchet MS", sans-serif';
    ctx.fillText('MALL DIRECTORY  ·  LEVELS 1 & 2', W / 2, 82);

    // Colorful 1985 floor-plan map
    ctx.fillStyle = '#ebe1da';
    ctx.fillRect(30, 134, W - 60, 224);
    ctx.strokeStyle = '#c8aa6c';
    ctx.lineWidth = 3;
    ctx.strokeRect(30, 134, W - 60, 224);
    // Shops along north and south edges
    const colors = ['#e59ab8', '#6fb6b6', '#9b8ec4', '#86c29e', '#e5b878', '#7baed4'];
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = colors[k];
      ctx.fillRect(46 + k * 70, 146, 62, 46);
      ctx.fillStyle = colors[(k + 3) % 6];
      ctx.fillRect(46 + k * 70, 300, 62, 46);
    }
    // Atrium plaza + fountains
    ctx.fillStyle = '#faf3ea';
    ctx.fillRect(72, 206, W - 144, 80);
    ctx.fillStyle = '#5bb8c8';
    ctx.fillRect(136, 228, 66, 36);
    ctx.fillRect(W - 202, 228, 66, 36);
    // "YOU ARE HERE" marker
    ctx.fillStyle = '#e62e6b';
    ctx.beginPath();
    ctx.arc(W / 2, 246, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px sans-serif';
    ctx.fillText('★', W / 2, 251);
    ctx.fillStyle = '#b81d52';
    ctx.font = '700 14px sans-serif';
    ctx.fillText('YOU ARE HERE', W / 2, 276);

    // Store index (2 columns)
    const stores = [
      '101  PALISADE DEPT.', '201  THE GALLERY',
      '102  VISION & SOUND', '202  HI-FI CENTRE',
      '103  ORBIT ARCADE', '203  STAR ZONE',
      '104  ROSE CAFÉ', '204  PALM COURT',
      '105  BELLE FLEUR', '205  SUGAR LANE',
      '106  WAX & GROOVE', '206  AURELIA CLOCKS',
    ];
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2d3b42';
    ctx.font = '600 16px "Trebuchet MS", sans-serif';
    stores.forEach((line, idx) => {
      const col = idx % 2, row = Math.floor(idx / 2);
      ctx.fillText(line, 38 + col * 226, 396 + row * 34);
    });
    ctx.fillStyle = '#7e6e78';
    ctx.textAlign = 'center';
    ctx.font = '600 14px sans-serif';
    ctx.fillText('RESTROOMS  ·  TELEPHONES  ·  ESCALATORS', W / 2, 616);
  });
}

function payphoneSignTex() {
  return cached('payphonesign', 256, 96, (ctx, W, H) => {
    ctx.fillStyle = '#245860';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f28ec0';
    ctx.fillRect(0, H - 10, W, 10);
    ctx.fillStyle = '#68e4dc';
    ctx.fillRect(0, 0, W, 8);
    ctx.fillStyle = '#fff8f0';
    ctx.textAlign = 'center';
    ctx.font = '700 28px "Trebuchet MS", sans-serif';
    ctx.fillText('TELEPHONES', W / 2, 58);
  });
}

function clockFaceTex() {
  return cached('mallclockface', 256, 256, (ctx, W, H) => {
    const cx = W / 2, cy = H / 2, r = W * 0.45;
    ctx.fillStyle = '#233036';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff6e4';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c8a662';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#4e9b96';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 - Math.PI / 2;
      const major = k % 3 === 0;
      const r0 = r * (major ? 0.66 : 0.74), r1 = r * 0.84;
      ctx.strokeStyle = major ? '#263a3e' : '#7a6f5e';
      ctx.lineWidth = major ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    // Frozen at iconic 03:14
    const hand = (ang, len, w, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      ctx.stroke();
    };
    hand(((3 + 14 / 60) / 12) * Math.PI * 2 - Math.PI / 2, r * 0.46, 7, '#243038');
    hand((14 / 60) * Math.PI * 2 - Math.PI / 2, r * 0.68, 4.5, '#243038');
    hand((42 / 60) * Math.PI * 2 - Math.PI / 2, r * 0.72, 2, '#d8548a');
    ctx.fillStyle = '#c8a662';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** 1985 backlit mall directory kiosk ("YOU ARE HERE") in brass & pastel mauve. */
export function malldirectory() {
  const map = directoryTex();
  return parts([
    { color: '#c8a866', finish: 'brass', geoms: [
      box(0.96, 0.08, 0.42, 0, 0.04, 0),
      cylinder(0.042, 2.08, -0.44, 1.08, 0, 14),
      cylinder(0.042, 2.08, 0.44, 1.08, 0, 14),
      box(0.98, 0.09, 0.34, 0, 2.12, 0),
      box(0.88, 0.04, 0.28, 0, 0.62, 0),
    ] },
    { color: '#7e5a6e', geoms: [box(0.86, 0.54, 0.34, 0, 0.35, 0), box(0.84, 1.42, 0.22, 0, 1.35, 0)] },
    { color: '#ff8ec8', unlit: true, geoms: [box(0.94, 0.025, 0.36, 0, 2.05, 0)] },
    { color: '#64e8dc', unlit: true, geoms: [box(0.94, 0.02, 0.36, 0, 2.17, 0)] },
    { color: '#fff8f2', map, unlit: true, geoms: [
      plane(0.78, 1.32, 0, 1.35, 0.114),
      plane(0.78, 1.32, 0, 1.35, -0.114, Math.PI),
    ] },
  ]);
}

/** 1985 curved acoustic-hood mall payphone station with chrome coin box & backlit sign. */
export function payphone() {
  const sign = payphoneSignTex();
  const keys = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    keys.push(box(0.022, 0.022, 0.012, -0.02 + c * 0.032, 1.32 - r * 0.032, -0.068));
  }
  return parts([
    { color: '#2b5960', geoms: [
      box(0.72, 0.96, 0.06, 0, 1.48, -0.22), // acoustic back shell
      box(0.05, 0.96, 0.48, -0.34, 1.48, 0.0), // left acoustic wing
      box(0.05, 0.96, 0.48, 0.34, 1.48, 0.0), // right acoustic wing
      box(0.72, 0.14, 0.50, 0, 2.01, 0.01), // top hood cap
    ] },
    { color: '#dfd6ce', geoms: [box(0.64, 0.86, 0.02, 0, 1.46, -0.18)] },
    { color: '#bcc4ca', finish: 'steel', geoms: [
      box(0.32, 0.04, 0.34, 0, 0.02, -0.1),
      cylinder(0.045, 1.0, 0, 0.52, -0.16, 12), // pedestal column
      box(0.66, 0.035, 0.28, 0, 0.98, -0.08), // writing shelf
      box(0.24, 0.46, 0.13, 0.02, 1.38, -0.12), // chrome coin box
      ...keys,
    ] },
    { color: '#1b1d22', geoms: [
      box(0.045, 0.22, 0.055, -0.12, 1.44, -0.08), // handset body
      box(0.065, 0.055, 0.065, -0.12, 1.54, -0.06), // earpiece
      box(0.065, 0.055, 0.065, -0.12, 1.34, -0.06), // mouthpiece
      box(0.08, 0.07, 0.015, -0.02, 1.18, -0.052), // coin return pocket
    ] },
    { color: '#c8a866', finish: 'brass', geoms: [box(0.74, 0.03, 0.52, 0, 1.94, 0.01)] },
    { color: '#ffffff', map: sign, unlit: true, geoms: [plane(0.62, 0.18, 0, 2.0, 0.265)] },
  ]);
}

/** 1985 tall 4-sided brass and seafoam-teal pedestal atrium clock (frozen at 03:14). */
export function mallclock() {
  const face = clockFaceTex();
  return parts([
    { color: '#d8cec4', geoms: [box(0.76, 0.18, 0.76, 0, 0.09, 0), box(0.60, 0.22, 0.60, 0, 0.29, 0)] },
    { color: '#396f70', geoms: [box(0.32, 1.98, 0.32, 0, 1.39, 0)] },
    { color: '#c8a866', finish: 'brass', geoms: [
      box(0.66, 0.05, 0.66, 0, 0.42, 0),
      box(0.40, 0.06, 0.40, 0, 0.62, 0),
      box(0.40, 0.05, 0.40, 0, 1.48, 0),
      box(0.44, 0.07, 0.44, 0, 2.38, 0),
      // 4-sided clock lantern housing + stepped finial crown
      box(0.56, 0.56, 0.56, 0, 2.72, 0),
      box(0.64, 0.06, 0.64, 0, 2.43, 0),
      box(0.64, 0.06, 0.64, 0, 3.02, 0),
      box(0.42, 0.10, 0.42, 0, 3.10, 0),
      sphere(0.08, 0, 3.22, 0, 1, 12),
    ] },
    { color: '#fff8ec', map: face, unlit: true, geoms: [
      plane(0.46, 0.46, 0, 2.72, 0.285),
      plane(0.46, 0.46, 0, 2.72, -0.285, Math.PI),
      plane(0.46, 0.46, 0.285, 2.72, 0, Math.PI / 2),
      plane(0.46, 0.46, -0.285, 2.72, 0, -Math.PI / 2),
    ] },
  ]);
}
