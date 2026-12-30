// 3D-modeller for kinosalen (core/object-catalog-biomes.js): røde fløyels-kinostoler i 3-seters rad, gigantisk glødende
// kinolerret med myke fløyels-scenetepper og messinglist, maskinrom-vindu med projektorlinse og opplyste filmplakater.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';
import { canvasTexture } from './props-story.js';

const VELVET = '#821a27';
const VELVET_DARK = '#5b101b';
const DARK = '#1c181a';
const BRASS = '#c9a252';
let velvetTex = null;

/** Myk burgunder fløyelstekstur med vertikal foldeskygge og fin luv (bufres én gang). */
function velvetFabric() {
  if (velvetTex) return velvetTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c8c0c2';
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2) {
    const wave = Math.sin((x / 256) * Math.PI * 8) * 26;
    const v = Math.round(188 + wave);
    g.fillStyle = `rgb(${v},${Math.round(v * 0.94)},${Math.round(v * 0.95)})`;
    g.fillRect(x, 0, 2, 256);
  }
  let s = 881;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 650; i++) {
    g.fillStyle = rand() > 0.5 ? 'rgba(255,230,235,0.08)' : 'rgba(20,5,10,0.1)';
    g.fillRect(rand() * 256, rand() * 256, 2, 6);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return (velvetTex = t);
}

/** 3-seters rød fløyels-kinostolrad (1,8 × 0,98 × 0,76 m, forsiden mot +z) med messingplaketter og stålramme. */
export function cinemaseat() {
  const tex = propTextures();
  const cushions = [], backs = [], frames = [], plates = [];
  for (const sx of [-0.58, 0, 0.58]) {
    cushions.push(box(0.49, 0.12, 0.48, sx, 0.42, 0.06));
    const back = box(0.5, 0.62, 0.12, 0, 0, 0);
    back.rotateX(-0.14);
    back.translate(sx, 0.66, -0.2);
    backs.push(back);
    frames.push(box(0.46, 0.05, 0.42, sx, 0.34, 0.04));
    plates.push(box(0.08, 0.04, 0.008, sx, 0.88, -0.17));
  }
  for (const ax of [-0.88, -0.29, 0.29, 0.88]) {
    frames.push(
      box(0.08, 0.58, 0.56, ax, 0.31, -0.02),
      box(0.09, 0.06, 0.54, ax, 0.61, 0.01),
      cylinder(0.036, 0.05, ax, 0.61, 0.22, 10),
    );
  }
  return parts([
    { color: VELVET, map: velvetFabric(), geoms: [...cushions, ...backs] },
    { color: DARK, map: tex.brushedSteel, finish: 'steel', geoms: frames },
    { color: BRASS, finish: 'brass', geoms: plates },
  ]);
}

/** Gigantisk kinolerret (12 × 4,4 m) med svart maskeringsramme og tunge fløyelstepper. key `cinemascreen:off` = avslått, mørkt lerret. */
export function cinemascreen(key = 'cinemascreen') {
  const off = key.endsWith(':off');
  const [W, H] = [12.0, 4.4];
  const screenW = 9.4, screenH = 4.0;
  const map = canvasTexture(4.7, 2.0, (g, cw, ch) => {
    const grd = g.createRadialGradient(cw / 2, ch / 2, ch * 0.1, cw / 2, ch / 2, cw * 0.62);
    if (off) {
      grd.addColorStop(0, '#2a2826');
      grd.addColorStop(0.75, '#1f1d1b');
      grd.addColorStop(1, '#141210');
    } else {
      grd.addColorStop(0, '#fffcf2');
      grd.addColorStop(0.75, '#e8e4da');
      grd.addColorStop(1, '#b8b2a8');
    }
    g.fillStyle = grd;
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = off ? 'rgba(0,0,0,0.35)' : 'rgba(30,24,24,0.16)';
    g.lineWidth = 4;
    g.strokeRect(18, 18, cw - 36, ch - 36);
  });
  const screenPlane = new THREE.PlaneGeometry(screenW, screenH).translate(0, H / 2, 0.15);
  const folds = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const x = side * (screenW / 2 + 0.18 + k * 0.25);
      folds.push(cylinder(0.16, H, x, H / 2, 0.16 + (k % 2) * 0.04, 12));
    }
  }
  const valance = box(W, 0.36, 0.34, 0, H - 0.14, 0.16);
  const frame = [
    box(screenW + 0.36, 0.18, 0.16, 0, H - 0.09, 0.08),
    box(screenW + 0.36, 0.18, 0.16, 0, 0.09, 0.08),
    box(0.18, H, 0.16, -screenW / 2 - 0.09, H / 2, 0.08),
    box(0.18, H, 0.16, screenW / 2 + 0.09, H / 2, 0.08),
  ];
  return [
    ...parts([
      { color: DARK, geoms: frame },
      { color: VELVET_DARK, map: velvetFabric(), geoms: [...folds, valance] },
      { color: BRASS, finish: 'brass', geoms: [box(W, 0.055, 0.36, 0, H - 0.33, 0.17), box(W, 0.03, 0.36, 0, H - 0.015, 0.17)] },
    ]),
    ...parts([{ color: '#ffffff', map, unlit: !off, geoms: [screenPlane] }]),
  ];
}

/** Maskinrom-vindu høyt på bakveggen i kinosalen, med polerte messinglister, mørkt glass og krom-projektorlinse (`:off` = mørk linse). */
export function projectorbooth(key = 'projectorbooth') {
  const off = key.endsWith(':off');
  const tex = propTextures();
  return parts([
    { color: DARK, map: tex.brushedSteel, finish: 'steel', geoms: [box(2.2, 0.9, 0.12, 0, 0.45, 0.06)] },
    { color: BRASS, finish: 'brass', geoms: [box(2.26, 0.06, 0.14, 0, 0.9, 0.07), box(2.26, 0.063, 0.14, 0, 0.0285, 0.07)] },
    { color: '#10141c', finish: 'chrome', geoms: [box(0.75, 0.65, 0.04, -0.58, 0.45, 0.12), box(0.75, 0.65, 0.04, 0.58, 0.45, 0.12)] },
    { color: '#cfd6dc', finish: 'chrome', geoms: [cylinder(0.165, 0.05, 0, 0, 0, 18).rotateX(Math.PI / 2).translate(0, 0.45, 0.13)] },
    { color: off ? '#1b2028' : '#fff8e2', unlit: !off, geoms: [cylinder(0.13, 0.06, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(0, 0.45, 0.145)] },
  ]);
}

const POSTERS = [
  ['THE CORRIDOR', 'COMING SOON', '#162030', '#dfb04a'],
  ['FLOOR ZERO', 'NOW SHOWING', '#2b141d', '#e46a54'],
  ['LATE SHOW', 'SCREEN 1 · 23:55', '#132824', '#66c9aa'],
  ['NO EXIT', 'PLEASE REMAIN SEATED', '#20162c', '#c892e6'],
];

/** Opplyst filmplakat i børstet messing- og mørk ramme på foajéveggen (key movieposter:v). */
export function movieposter(key) {
  const v = +key.split(':')[1] || 0;
  const [title, sub, bg, accent] = POSTERS[v % POSTERS.length] ?? POSTERS[0];
  const map = canvasTexture(0.72, 1.12, (g, cw, ch) => {
    const grd = g.createLinearGradient(0, 0, 0, ch);
    grd.addColorStop(0, bg);
    grd.addColorStop(1, '#09090d');
    g.fillStyle = grd;
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = accent; g.lineWidth = 4; g.strokeRect(14, 14, cw - 28, ch - 28);
    // Perspektiv-korridor / opplyst døråpning i art deco-stil.
    g.strokeStyle = 'rgba(255,244,218,0.22)'; g.lineWidth = 2;
    for (const [x0, y0, x1, y1] of [[14, ch * 0.2, cw * 0.34, ch * 0.3], [cw - 14, ch * 0.2, cw * 0.66, ch * 0.3], [14, ch * 0.78, cw * 0.34, ch * 0.68], [cw - 14, ch * 0.78, cw * 0.66, ch * 0.68]]) {
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    g.fillStyle = accent;
    g.fillRect(cw * 0.34, ch * 0.3, cw * 0.32, ch * 0.38);
    g.fillStyle = '#0e0c10';
    g.fillRect(cw * 0.39, ch * 0.34, cw * 0.22, ch * 0.34);
    // Liten silhuett / lysstråle på gulvet foran døren.
    g.fillStyle = accent; g.globalAlpha = 0.25;
    g.beginPath(); g.moveTo(cw * 0.39, ch * 0.68); g.lineTo(cw * 0.61, ch * 0.68); g.lineTo(cw * 0.76, ch * 0.78); g.lineTo(cw * 0.24, ch * 0.78); g.closePath(); g.fill();
    g.globalAlpha = 1;
    g.fillStyle = '#f5eedc';
    g.font = `bold ${Math.round(ch * 0.082)}px Georgia, serif`;
    g.textAlign = 'center';
    g.fillText(title, cw / 2, ch * 0.145, cw * 0.84);
    g.fillStyle = accent;
    g.font = `bold ${Math.round(ch * 0.044)}px monospace`;
    g.fillText(sub, cw / 2, ch * 0.87, cw * 0.84);
  });
  const face = new THREE.PlaneGeometry(0.72, 1.12).translate(0, 0.625, 0.068);
  return [
    ...parts([
      { color: DARK, finish: 'steel', geoms: [box(0.82, 1.25, 0.06, 0, 0.625, 0.03)] },
      { color: BRASS, finish: 'brass', geoms: [box(0.85, 0.045, 0.075, 0, 1.23, 0.035), box(0.85, 0.045, 0.075, 0, 0.02, 0.035), box(0.035, 1.22, 0.072, -0.405, 0.625, 0.035), box(0.035, 1.22, 0.072, 0.405, 0.625, 0.035)] },
    ]),
    ...parts([{ color: '#ffffff', map, unlit: true, geoms: [face] }]),
  ];
}
