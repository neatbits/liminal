// Furuene i Pool Day-utsikten (world/alpine-shader.js): de tre snødekte furuene (snowpine*, core/object-catalog-packs.js) tegnet fra
// siden én gang, hver i sin rute i ett bilde, som utsikten bruker som loddrette kort i lia i stedet for kjeglene. Modellene er grove
// (PS1), så de tegnes med Canvas 2D – trekant for trekant med teksturen (affint, som mønster så uv utenfor 0–1 gjentas), bakerst
// først, og litt mørkere på flatene som vender bort fra lyset. Ingen egen WebGL-kontekst.
import * as THREE from 'three';
import { OBJECTS } from '../core/objects.js';
import { loadModel } from './objects.js';

import { PINE_ASPECT } from './alpine-shader.js';

export const PINE_CARDS = { IDS: ['snowpine', 'snowpinetall', 'snowpinewide'], TILE: [256, 256 / PINE_ASPECT], LIGHT: [0.45, 0.75, 0.5] };

let baked = null;

/** Bildet med de tre furuene (CanvasTexture, rutene side om side, bunnen nederst), eller null uten DOM eller modeller. */
export function pineCards() {
  if (typeof document === 'undefined') return Promise.resolve(null);
  baked ??= Promise.all(PINE_CARDS.IDS.map((id) => loadModel(OBJECTS[id].file, OBJECTS[id].turn ?? 0)))
    .then(drawCards)
    .catch(() => null);
  return baked;
}

function drawCards(models) {
  const [TW, TH] = PINE_CARDS.TILE;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [TW * models.length, TH];
  const ctx = canvas.getContext('2d');
  const L = new THREE.Vector3(...PINE_CARDS.LIGHT).normalize();
  models.forEach((parts, k) => {
    let [half, top] = [0, 0];
    for (const p of parts) {
      const a = p.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) [half, top] = [Math.max(half, Math.abs(a.getX(i))), Math.max(top, a.getY(i))];
    }
    const s = 0.98 * Math.min(TH / top, TW / (2 * half)); // piksler per meter: hele treet i ruten, bunnen nederst
    const tris = [];
    for (const p of parts) tris.push(...triangles(p, ctx, L));
    tris.sort((a, b) => a.z - b.z); // sett fra +z: bakerst først
    for (const t of tris) drawTriangle(ctx, t, (x, y) => [k * TW + TW / 2 + x * s, TH - y * s]);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Trekantene i en del: { pts: [[x, y, z] ×3], uv: [[px, py] ×3] (i bildets piksler), z, shade, fill }. */
function triangles(part, ctx, L) {
  const g = part.geometry, pos = g.attributes.position, uv = g.attributes.uv, index = g.index?.array;
  const img = part.map?.image ?? null;
  const fill = img ? ctx.createPattern(img, 'repeat') : `#${part.color.getHexString()}`;
  const [iw, ih] = img ? [img.width, img.height] : [1, 1];
  const n = index ? index.length : pos.count;
  const out = [];
  const v = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (let t = 0; t + 2 < n; t += 3) {
    const ids = [0, 1, 2].map((j) => (index ? index[t + j] : t + j));
    const pts = ids.map((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)]);
    e1.set(...pts[1]).sub(v.set(...pts[0]));
    e2.set(...pts[2]).sub(v);
    const normal = e1.cross(e2).normalize();
    out.push({
      pts,
      uv: ids.map((i) => (uv ? [uv.getX(i) * iw, uv.getY(i) * ih] : [0, 0])),
      z: (pts[0][2] + pts[1][2] + pts[2][2]) / 3,
      shade: 0.62 + 0.38 * Math.abs(normal.dot(L)),
      fill,
    });
  }
  return out;
}

/** Én trekant: teksturen avbildet affint fra bildet til ruten, så skyggen over. at(x, y) → [px, py] i bildet. */
function drawTriangle(ctx, { pts, uv, shade, fill }, at) {
  const [[x0, y0], [x1, y1], [x2, y2]] = pts.map(([x, y]) => at(x, y));
  const [[u0, v0], [u1, v1], [u2, v2]] = uv;
  const det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
  ctx.save();
  if (Math.abs(det) > 1e-9 && typeof fill !== 'string') {
    const a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / det;
    const b = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / det;
    const c = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / det;
    const d = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / det;
    ctx.setTransform(a, b, c, d, x0 - a * u0 - c * v0, y0 - b * u0 - d * v0);
    path(ctx, [[u0, v0], [u1, v1], [u2, v2]]);
    ctx.fillStyle = fill;
  } else {
    path(ctx, [[x0, y0], [x1, y1], [x2, y2]]);
    ctx.fillStyle = typeof fill === 'string' ? fill : '#55605a';
  }
  ctx.fill();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  path(ctx, [[x0, y0], [x1, y1], [x2, y2]]);
  ctx.globalCompositeOperation = 'source-atop'; // bare der treet er tegnet
  ctx.fillStyle = `rgba(0,0,0,${(1 - shade).toFixed(3)})`;
  ctx.fill();
  ctx.restore();
}

function path(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(...pts[0]);
  ctx.lineTo(...pts[1]);
  ctx.lineTo(...pts[2]);
  ctx.closePath();
}
