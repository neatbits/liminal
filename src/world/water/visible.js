// Hvor på skjermen det er vann, og om det synes i det hele tatt. Speil- og brytningsbildet (world/water/water.js) er to hele tegninger
// av scenen; her finnes utsnittet de trengs i, så resten av rommet og resten av pikslene spares. Pikslene i utsnittet er de samme som
// før: viewporten og projeksjonen beskjæres likt, og teksturmatrisene er uendret.
//  - waterBlocks: vannet i ruter på BLOCK m (bare grensene deres).
//  - waterRect: utsnittet av bildet (0–1) som rutene kan dekke, null når ingen er i synsfeltet.
//  - WaterSight: synes vannet, eller er alt bak vegger?
import * as THREE from 'three';
import { Sight } from '../sight.js';

const BLOCK = 4; // m
const REACH = 1.4; // m: bølgene bøyer oppslagene i speilet og brytningen så langt langs flaten (world/water/realism.js)
const MARGIN = 0.1; // og så mye av bildet (ringene, world/water/shader.js: offset * 0.05)
const GROW = 0.6; // m eskene er større enn vannet, så bildene er på plass før vannet kommer til syne (tynnere enn en vegg)
const TALL = 0.5; // m eskene stikker opp over vannflaten

/** Rutene i vannflaten (lokale koordinater, x og y i planet + høydeintervall z0..z1): [x0, y0, x1, y1, z0, z1]. */
export function waterBlocks(pos) {
  const blocks = new Map();
  for (let q = 0; q < pos.length; q += 3) {
    const [x, y, z] = [pos[q], pos[q + 1], pos[q + 2]];
    // Et punkt på grensen hører til rutene på begge sider.
    for (const i of new Set([Math.floor(x / BLOCK), Math.ceil(x / BLOCK) - 1])) for (const j of new Set([Math.floor(y / BLOCK), Math.ceil(y / BLOCK) - 1])) {
      const b = blocks.get(`${i},${j}`);
      if (!b) blocks.set(`${i},${j}`, [x, y, x, y, z, z]);
      else {
        b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y);
        b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
        b[4] = Math.min(b[4], z); b[5] = Math.max(b[5], z);
      }
    }
  }
  return [...blocks.values()];
}

const p = new THREE.Vector4();
const toClip = new THREE.Matrix4();
const FULL = Object.freeze([0, 0, 1, 1]);

/** Utsnittet [x0, y0, x1, y1] (0–1, y opp) vannet kan dekke sett fra kameraet, eller null. swell: hvor høyt bølgene går (m). */
export function waterRect(blocks, matrixWorld, camera, swell = 0) {
  toClip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(matrixWorld);
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const b of blocks) {
    let left = 0, right = 0, below = 0, above = 0, behind = 0, count = 0;
    let [bx0, by0, bx1, by1] = [Infinity, Infinity, -Infinity, -Infinity];
    const loZ = (b[4] ?? 0) - swell, hiZ = (b[5] ?? 0) + swell;
    const zs = loZ === hiZ ? [loZ] : [loZ, hiZ];
    for (const x of [b[0] - REACH, b[2] + REACH]) for (const y of [b[1] - REACH, b[3] + REACH]) for (const z of zs) {
      p.set(x, y, z, 1).applyMatrix4(toClip);
      count++;
      if (p.w < camera.near) { behind++; continue; }
      if (p.x < -p.w) left++;
      if (p.x > p.w) right++;
      if (p.y < -p.w) below++;
      if (p.y > p.w) above++;
      bx0 = Math.min(bx0, p.x / p.w); bx1 = Math.max(bx1, p.x / p.w);
      by0 = Math.min(by0, p.y / p.w); by1 = Math.max(by1, p.y / p.w);
    }
    if (behind === count) continue;
    if (behind) return FULL; // ruta krysser nærplanet: grensene kan ikke projiseres eller forkastes på p.w < 0
    if ([left, right, below, above].includes(count)) continue;
    x0 = Math.min(x0, bx0); y0 = Math.min(y0, by0); x1 = Math.max(x1, bx1); y1 = Math.max(y1, by1);
  }
  if (x0 > x1) return null;
  const at = (v, d) => Math.min(1, Math.max(0, v * 0.5 + 0.5 + d));
  return [at(x0, -MARGIN), at(y0, -MARGIN), at(x1, MARGIN), at(y1, MARGIN)];
}

/** Utsnittet i hele piksler: { x, y, w, h }. mirror: speilbildet er speilvendt sideveis. */
export function pixelRect([x0, y0, x1, y1], width, height, mirror = false) {
  const [a, b] = mirror ? [1 - x1, 1 - x0] : [x0, x1];
  const x = Math.floor(a * width), y = Math.floor(y0 * height);
  return { x, y, w: Math.max(1, Math.ceil(b * width) - x), h: Math.max(1, Math.ceil(y1 * height) - y) };
}

/** Beskjærer projeksjonen til pikselutsnittet r av et bilde på width × height (viewporten settes til det samme). */
export function cropProjection(m, r, width, height) {
  const sx = width / r.w, sy = height / r.h;
  const tx = (width - 2 * r.x) / r.w - 1, ty = (height - 2 * r.y) / r.h - 1;
  const e = m.elements;
  for (let c = 0; c < 16; c += 4) {
    e[c] = e[c] * sx + e[c + 3] * tx;
    e[c + 1] = e[c + 1] * sy + e[c + 3] * ty;
  }
  return m;
}

/** Kjører draw (som tegner scenen i target med et eget kamera), men bare utsnittet rect. */
export function drawCropped(scene, target, rect, mirror, draw) {
  const full = new THREE.Matrix4(); // lokal per kall så nøstede tegninger aldri overskriver hverandres projeksjonsmatrise
  const { width, height } = target;
  const r = pixelRect(rect, width, height, mirror);
  const { onBeforeRender, onAfterRender } = scene;
  target.viewport.set(r.x, r.y, r.w, r.h);
  target.scissor.set(r.x, r.y, r.w, r.h);
  target.scissorTest = true;
  let depth = 0; // bare den ytterste tegningen (byen kan tegne skyggekart inne i den)
  scene.onBeforeRender = (renderer, s, camera) => {
    if (depth++) return;
    full.copy(camera.projectionMatrix);
    cropProjection(camera.projectionMatrix, r, width, height);
  };
  scene.onAfterRender = (renderer, s, camera) => {
    if (--depth === 0) camera.projectionMatrix.copy(full); // dybden i brytningen regnes tilbake med hele projeksjonen (refraction.js)
  };
  try { draw(); } finally {
    Object.assign(scene, { onBeforeRender, onAfterRender });
    target.scissorTest = false;
    target.viewport.set(0, 0, width, height);
    target.scissor.set(0, 0, width, height);
  }
}

/** Synes vannet, eller er det bak vegger (world/sight.js)? Eskene er litt større enn rutene, så bildene er på plass i tide. */
export class WaterSight {
  constructor(blocks) {
    this.blocks = blocks;
    this.sight = new Sight(blocks.map(([x0, y0, x1, y1]) => [x0 - GROW, y0 - GROW, 0, x1 + GROW, y1 + GROW, TALL]), 1.9); // rett før vannet (2)
    this.mesh = this.sight.mesh;
  }

  watch(camera) {
    this.sight.camera = camera;
  }

  /** Andre kameraer (speil, prober) får alltid ja. */
  visible(camera) {
    if (camera !== this.sight.camera || !this.sight.hidden) return true;
    p.set(camera.position.x, camera.position.y, camera.position.z, 1).applyMatrix4(toClip.copy(this.mesh.matrixWorld).invert());
    return this.blocks.some((b) => p.x > b[0] - 1 && p.x < b[2] + 1 && p.y > b[1] - 1 && p.y < b[3] + 1); // man står i eller ved vannet
  }

  dispose() {
    this.sight.dispose();
  }
}
