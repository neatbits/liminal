// Varene i supermarkedet (world/props-market.js): esker, bokser, flasker og poser med etiketter fra ett lerret per avdeling, så en
// hel reol er to tegnekall. Bare sidene man ser, bygges (foran, over og på endene). Butikkens eget merke: ett ord og et fargefelt,
// de samme pakkene overalt. Ingen ekte varemerker.
import * as THREE from 'three';
import { canvasTexture } from './props-story.js';

const COLS = 4;
const ROWS = 2;

/** Avdelingene: formen på varene, målene (bredde, høyde, dybde i m) og åtte etiketter [ord, bunn, fargefelt]. */
export const GOODS = {
  cereal: { shape: 'box', size: [0.19, 0.27, 0.12], labels: [['OATS', '#e9d9b4', '#b5522f'], ['CORN', '#f1c84c', '#2f6f4f'], ['BRAN', '#c98f56', '#f5ead2'], ['PUFFS', '#d9503f', '#fbe7b0'], ['RICE', '#4f8fc0', '#f6f3e8'], ['WHEAT', '#f3ead6', '#c98a2b'], ['HOOPS', '#7a4f9a', '#f4d35e'], ['FLAKES', '#5aa469', '#fdf6e3']] },
  tins: { shape: 'can', size: [0.1, 0.13, 0.1], labels: [['SOUP', '#c8372d', '#f7efe0'], ['BEANS', '#2f8f8a', '#f6e7bd'], ['PEAS', '#4c9a4a', '#f4f2dc'], ['PEACHES', '#f2a65a', '#fff3dc'], ['TOMATO', '#d9483b', '#dfeccb'], ['TUNA', '#2d5f97', '#e6eef2'], ['PEARS', '#c9cf62', '#fbf8e6'], ['STEW', '#7b4a34', '#f1d9ae']] },
  drinks: { shape: 'bottle', size: [0.105, 0.3, 0.105], labels: [['COLA', '#4a2418', '#d8352a'], ['LEMON', '#f0d94a', '#3f8f4e'], ['ORANGE', '#ef8a2c', '#fdf2dc'], ['WATER', '#9fcfe2', '#2c6fa8'], ['LIME', '#8dc63f', '#f7f9e6'], ['CHERRY', '#a3203c', '#f9dfe2'], ['GINGER', '#c98a3a', '#f8ecd0'], ['TONIC', '#cfe3e4', '#d2a63c']] },
  household: { shape: 'box', size: [0.24, 0.29, 0.14], labels: [['SOAP', '#5fb3c9', '#ffffff'], ['BLEACH', '#f2f4f2', '#2a6fb5'], ['POWDER', '#e2543b', '#fff0c4'], ['TISSUE', '#d9c4e2', '#ffffff'], ['SPONGE', '#f3cf4b', '#2d7f62'], ['POLISH', '#c77b36', '#fbeed8'], ['TOWEL', '#a8d3b5', '#ffffff'], ['STARCH', '#3b62a4', '#e8eef6']] },
  snacks: { shape: 'box', size: [0.21, 0.27, 0.09], labels: [['CRISPS', '#d93a31', '#ffe28a'], ['SALTED', '#2f6fb0', '#f5f7f8'], ['ONION', '#4f9d57', '#f7f3d8'], ['CHEESE', '#f2a531', '#8f2f1f'], ['NUTS', '#8a5a34', '#f5d79b'], ['PRETZEL', '#c98f45', '#5b2d1d'], ['POPCORN', '#f4e6c5', '#cf3b34'], ['PLAIN', '#e8e6de', '#7f8587']] },
  baking: { shape: 'box', size: [0.15, 0.22, 0.12], labels: [['FLOUR', '#f4efe2', '#3d6fa3'], ['SUGAR', '#f7f5ef', '#d24a4a'], ['PASTA', '#2f5fa0', '#f3d77c'], ['SALT', '#355f8f', '#ffffff'], ['COCOA', '#6b3e28', '#f0c987'], ['TEA', '#3d7a56', '#f0e3bb'], ['COFFEE', '#a53527', '#f4dfb8'], ['YEAST', '#e7c26a', '#7a4a2b']] },
  dairy: { shape: 'box', size: [0.1, 0.23, 0.1], labels: [['MILK', '#f6f8f8', '#2c6fb5'], ['CREAM', '#fbf3df', '#c94a45'], ['YOGURT', '#f7e4ea', '#c94f7c'], ['BUTTER', '#f5dc7a', '#3a7d53'], ['JUICE', '#f39a35', '#fff5dd'], ['CHEESE', '#f2c23e', '#a8442a'], ['SKIMMED', '#eef4f6', '#6aa8c9'], ['WHEY', '#e9e2d0', '#7a8f5a']] },
  frozen: { shape: 'box', size: [0.24, 0.17, 0.12], labels: [['PEAS', '#3f8f5a', '#eef7e4'], ['FISH', '#2f73a8', '#f1f6f8'], ['CHIPS', '#e2b13c', '#b2382c'], ['ICE CREAM', '#f2c9d3', '#8a3f5a'], ['PIZZA', '#c43c30', '#f7e3b2'], ['BERRIES', '#70407f', '#f3e4f2'], ['WAFFLES', '#d99a4a', '#fbf0d6'], ['DINNER', '#46586f', '#e3e9ee']] },
};

const atlases = new Map();

/** Lerretet med de åtte etikettene i avdelingen. Kanten til venstre i hver celle er ensfarget (endene og toppen av pakkene). */
export function goodsAtlas(kind) {
  if (atlases.has(kind)) return atlases.get(kind);
  const { labels, shape } = GOODS[kind];
  const tex = canvasTexture(2, 1, (g, W, H) => {
    const [cw, ch] = [W / COLS, H / ROWS];
    labels.forEach(([word, base, band], k) => {
      const [x, y] = [(k % COLS) * cw, Math.floor(k / COLS) * ch];
      g.save();
      g.beginPath();
      g.rect(x, y, cw, ch);
      g.clip();
      g.fillStyle = base;
      g.fillRect(x, y, cw, ch);
      g.fillStyle = band;
      const at = k % 3;
      if (at === 0) g.fillRect(x + cw * 0.1, y + ch * 0.3, cw * 0.9, ch * 0.3);
      else if (at === 1) { g.beginPath(); g.ellipse(x + cw * 0.54, y + ch * 0.44, cw * 0.4, ch * 0.24, 0, 0, Math.PI * 2); g.fill(); }
      else { g.beginPath(); g.moveTo(x + cw * 0.1, y + ch * 0.32); g.lineTo(x + cw, y + ch * 0.2); g.lineTo(x + cw, y + ch * 0.58); g.lineTo(x + cw * 0.1, y + ch * 0.64); g.fill(); }
      // Ordet er smalere på bokser og flasker, så hele synes på den runde siden. Varen selv, som en enkel form nederst, og ordet i feltet.
      g.globalAlpha = 0.75;
      for (let n = 0; n < 3; n++) { g.beginPath(); g.arc(x + cw * (0.34 + n * 0.2), y + ch * 0.8, cw * 0.09, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
      g.fillStyle = base;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `900 ${Math.round(Math.min(ch * 0.2, (cw * (shape === 'box' ? 1.1 : 0.72)) / word.length))}px Arial, Helvetica, sans-serif`;
      g.fillText(word, x + cw * 0.54, y + ch * 0.45);
      g.fillStyle = 'rgba(0,0,0,0.14)'; // skyggen mot nabopakken
      if (shape === 'box') g.fillRect(x + cw - 3, y, 3, ch);
      g.restore();
    });
  });
  atlases.set(kind, tex);
  return tex;
}

/** Celle k i lerretet: uv for fronten (u, v i 0–1) og for den ensfargede kanten. */
const uvAt = (k, u, v) => [((k % COLS) + 0.1 + u * 0.89) / COLS, 1 - (Math.floor(k / COLS) + 0.01 + (1 - v) * 0.98) / ROWS];
const edgeUv = (k) => [((k % COLS) + 0.05) / COLS, 1 - (Math.floor(k / COLS) + 0.12) / ROWS];

/** En geometri av firkanter: [[hjørner nede-venstre, nede-høyre, oppe-høyre, oppe-venstre], normal, etikett?]. */
function quads(list, k) {
  const pos = [], nor = [], uv = [], index = [];
  for (const [corners, n, face] of list) {
    const b = pos.length / 3;
    corners.forEach((c, i) => {
      pos.push(...c);
      nor.push(...n);
      uv.push(...(face ? uvAt(k, i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0) : edgeUv(k)));
    });
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** En eske med bunnen i y og fronten i z = front (mot +z). */
export function packet(w, h, d, x, y, front, k) {
  const [l, r, t, b] = [x - w / 2, x + w / 2, y + h, front - d];
  return quads([
    [[[l, y, front], [r, y, front], [r, t, front], [l, t, front]], [0, 0, 1], true],
    [[[l, t, front], [r, t, front], [r, t, b], [l, t, b]], [0, 1, 0]],
    [[[l, y, b], [l, y, front], [l, t, front], [l, t, b]], [-1, 0, 0]],
    [[[r, y, front], [r, y, b], [r, t, b], [r, t, front]], [1, 0, 0]],
  ], k);
}

/** Setter uv: etiketten rundt siden (face) eller den ensfargede kanten. */
function relabel(g, k, face) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...(face ? uvAt(k, uv.getX(i), uv.getY(i)) : edgeUv(k)));
  return g;
}

/** En hermetikkboks: den synlige halvdelen (eller hele, all) og lokket. */
export function tin(r, h, x, y, z, k, all = false) {
  const [from, arc, seg] = all ? [0, Math.PI * 2, 12] : [-Math.PI / 2, Math.PI, 6];
  return [
    relabel(new THREE.CylinderGeometry(r, r, h, seg, 1, true, from, arc), k, true).translate(x, y + h / 2, z),
    relabel(new THREE.CircleGeometry(r * 0.97, 8).rotateX(-Math.PI / 2), k, false).translate(x, y + h, z),
  ];
}

/** En flaske: kroppen med etiketten, skulderen og halsen med kork. */
function bottle(r, h, x, y, z, k) {
  const half = [6, 1, true, -Math.PI / 2, Math.PI];
  return [
    relabel(new THREE.CylinderGeometry(r, r, h * 0.62, ...half), k, true).translate(x, y + h * 0.31, z),
    relabel(new THREE.CylinderGeometry(r * 0.32, r, h * 0.22, ...half), k, false).translate(x, y + h * 0.73, z),
    relabel(new THREE.CylinderGeometry(r * 0.32, r * 0.32, h * 0.16, 5), k, false).translate(x, y + h * 0.92, z),
  ];
}

/**
 * En hylle full av varer: grupper på tre til fem like, med et tomrom her og der. Fronten ligger i z = front, mot +z.
 * @param room [x0, x1] langs hylla, y: hylleflaten, max: høyeste vare som får plass
 */
export function shelfOf(kind, rand, [x0, x1], y, front, max = 1) {
  const { shape, size: [w, h0, d] } = GOODS[kind];
  const h = Math.min(h0, max);
  const n = Math.floor((x1 - x0) / (w + 0.008));
  const step = (x1 - x0) / n;
  const out = [];
  let k = Math.floor(rand() * 8), left = 0, gap = false;
  for (let i = 0; i < n; i++) {
    if (left-- <= 0) {
      [k, left] = [(k + 1 + Math.floor(rand() * 6)) % 8, 2 + Math.floor(rand() * 3)];
      gap = rand() < 0.07;
    }
    if (gap) continue;
    const x = x0 + step * (i + 0.5);
    const back = rand() * 0.025; // ikke helt på rekke
    if (shape === 'can') {
      out.push(...tin(w / 2, h, x, y, front - w / 2 - back, k));
      if (h * 2 + 0.02 < max && rand() < 0.8) out.push(...tin(w / 2, h, x, y + h, front - w / 2 - back, k));
    } else if (shape === 'bottle') out.push(...bottle(w / 2, h, x, y, front - w / 2 - back, k));
    else out.push(packet(w * (0.94 + rand() * 0.04), h * (0.94 + rand() * 0.06), d, x, y, front - back, k));
  }
  return out;
}

/** Det samme sett fra baksiden (mot −z): den andre siden av en tosidig reol. */
export const turned = (geoms) => geoms.map((g) => g.rotateY(Math.PI));
