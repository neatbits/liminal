// 3D-modeller / placeholders for kinosalen (core/object-catalog-biomes.js): røde fløyels-kinostoler i 3-seters rad,
// gigantisk glødende kinolerret med foldede scenetepper, maskinrom-vindu med projektorlinse og opplyste filmplakater.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture } from './props-story.js';

const VELVET = '#7b1824';
const VELVET_DARK = '#540f18';
const DARK = '#1c181a';
const BRASS = '#a88446';

/** SKETCHFAB-PLACEHOLDER: 3-seters rød fløyels-kinostolrad (1,8 × 0,98 × 0,76 m, forsiden mot +z). */
export function cinemaseat() {
  const cushions = [];
  const backs = [];
  const frames = [];
  for (const sx of [-0.58, 0, 0.58]) {
    cushions.push(box(0.49, 0.12, 0.48, sx, 0.42, 0.06));
    const back = box(0.5, 0.62, 0.12, 0, 0, 0);
    back.rotateX(-0.14);
    back.translate(sx, 0.66, -0.2);
    backs.push(back);
    frames.push(box(0.46, 0.05, 0.42, sx, 0.34, 0.04));
  }
  for (const ax of [-0.88, -0.29, 0.29, 0.88]) {
    frames.push(
      box(0.08, 0.58, 0.56, ax, 0.31, -0.02), // sidevange ned til gulvet
      box(0.09, 0.06, 0.54, ax, 0.61, 0.01), // armlene
      cylinder(0.036, 0.05, ax, 0.61, 0.22, 10), // koppholder
    );
  }
  return parts([
    { color: VELVET, geoms: [...cushions, ...backs] },
    { color: DARK, geoms: frames },
  ]);
}

/** Gigantisk, glødende kinolerret (12 × 4,4 m) med svart maskeringsramme og tunge, foldede burgunderrøde scenetepper. */
export function cinemascreen() {
  const [W, H] = [12.0, 4.4];
  const screenW = 9.4;
  const screenH = 4.0;
  // Subtil filmduk-tekstur: varm-hvit midte, svak mørk vignett langs kanten og tynne 16:9-rammer.
  const map = canvasTexture(4.7, 2.0, (g, cw, ch) => {
    const grd = g.createRadialGradient(cw / 2, ch / 2, ch * 0.1, cw / 2, ch / 2, cw * 0.62);
    grd.addColorStop(0, '#fffcf2');
    grd.addColorStop(0.75, '#e8e4da');
    grd.addColorStop(1, '#b8b2a8');
    g.fillStyle = grd;
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = 'rgba(30,24,24,0.16)';
    g.lineWidth = 4;
    g.strokeRect(18, 18, cw - 36, ch - 36);
  });
  const screenPlane = new THREE.PlaneGeometry(screenW, screenH).translate(0, H / 2, 0.15);
  // Foldede scenetepper langs begge sider av lerretet.
  const folds = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const x = side * (screenW / 2 + 0.18 + k * 0.25);
      folds.push(cylinder(0.16, H, x, H / 2, 0.16 + (k % 2) * 0.04, 10));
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
      { color: VELVET_DARK, geoms: [...folds, valance] },
      { color: BRASS, geoms: [box(W, 0.05, 0.36, 0, H - 0.33, 0.17)] },
    ]),
    ...parts([{ color: '#ffffff', map, unlit: true, geoms: [screenPlane] }]),
  ];
}

/** Maskinrom-vindu høyt på bakveggen i kinosalen, med mørke glassfelt og sterkt glødende projektorlinse i midten. */
export function projectorbooth() {
  return parts([
    { color: DARK, geoms: [box(2.2, 0.9, 0.12, 0, 0.45, 0.06)] },
    // Den nederste listen går 3 mm under kassen: ellers lå undersidene i samme plan (synes nedenfra, bua henger høyt).
    { color: BRASS, geoms: [box(2.26, 0.06, 0.14, 0, 0.9, 0.07), box(2.26, 0.063, 0.14, 0, 0.0285, 0.07)] },
    { color: '#101218', geoms: [box(0.75, 0.65, 0.04, -0.58, 0.45, 0.12), box(0.75, 0.65, 0.04, 0.58, 0.45, 0.12)] },
    { color: '#fff8e2', unlit: true, geoms: [cylinder(0.14, 0.06, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(0, 0.45, 0.14)] },
  ]);
}

const POSTERS = [
  ['THE CORRIDOR', 'COMING SOON', '#1c2434', '#d9a446'],
  ['FLOOR ZERO', 'NOW SHOWING', '#2c1820', '#e06650'],
  ['LATE SHOW', 'SCREEN 1 · 23:55', '#182b26', '#66c2a5'],
  ['NO EXIT', 'PLEASE REMAIN SEATED', '#241c30', '#c48ee0'],
];

/** Opplyst filmplakat i mørk/messing-ramme på foajéveggen (key movieposter:v). */
export function movieposter(key) {
  const [title, sub, bg, accent] = POSTERS[+key.split(':')[1] % POSTERS.length] ?? POSTERS[0];
  const map = canvasTexture(0.72, 1.12, (g, cw, ch) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, cw, ch);
    // Enkel, stemningsfull plakatgrafikk (en opplyst døråpning i midten).
    g.fillStyle = accent;
    g.fillRect(cw * 0.34, ch * 0.24, cw * 0.32, ch * 0.44);
    g.fillStyle = '#0e0c10';
    g.fillRect(cw * 0.39, ch * 0.29, cw * 0.22, ch * 0.39);
    g.fillStyle = '#f5eedc';
    g.font = `bold ${Math.round(ch * 0.085)}px sans-serif`;
    g.textAlign = 'center';
    g.fillText(title, cw / 2, ch * 0.14, cw * 0.88);
    g.fillStyle = accent;
    g.font = `${Math.round(ch * 0.048)}px monospace`;
    g.fillText(sub, cw / 2, ch * 0.84, cw * 0.88);
  });
  const face = new THREE.PlaneGeometry(0.72, 1.12).translate(0, 0.625, 0.068);
  return [
    ...parts([
      { color: DARK, geoms: [box(0.82, 1.25, 0.06, 0, 0.625, 0.03)] },
      { color: BRASS, geoms: [box(0.84, 0.04, 0.07, 0, 1.23, 0.035), box(0.84, 0.04, 0.07, 0, 0.02, 0.035)] },
    ]),
    ...parts([{ color: '#ffffff', map, unlit: true, geoms: [face] }]),
  ];
}
