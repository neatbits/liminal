// Ståldøren til trappene ned i The Descent (view3d/descent-stairs.js): en malt branndør med smalt vindu med trådglass, skyvestang
// og sparkeplate på rommets side, håndtak og dørpumpe på trappens, en stålkarm i døråpningen og et skilt på veggen ved siden av
// med nivået man går ned til. Fargene ligger i hjørnene (lakken, skitt nederst, sider og kanter mørkere); lyset fra rommet og
// strømmen er materialets farge, og lommelykten lyser opp fargen i hjørnene (flashByColor).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DOOR_HEIGHT } from '../core/level.js';
import { FLASH, FLASH_PARS } from '../world/flashlight.js';

/** Bladet: bredde, tykkelse, høyde (m). Vinduet: midt på, fra LOW til HIGH. SIGN: skiltets midte fra døråpningens kant. */
export const STEEL_DOOR = { W: 0.94, T: 0.05, H: DOOR_HEIGHT - 0.05, LOW: 1.22, HIGH: 1.84, PANE: 0.2, SIGN: 0.36 };
const PAINT = {
  leaf: [0.12, 0.145, 0.14],
  frame: [0.085, 0.1, 0.1],
  steel: [0.34, 0.35, 0.35],
  kick: [0.22, 0.22, 0.215],
  glass: [0.018, 0.022, 0.026],
  wire: [0.085, 0.085, 0.085],
  bead: [0.28, 0.3, 0.29],
};

/** Hvor mye lys en side får etter retningen den vender (forsidene fullt, kantene mindre, undersiden minst). */
function faceShade(nx, ny) {
  if (ny > 0.5) return 0.9;
  if (ny < -0.5) return 0.55;
  return Math.abs(nx) > 0.5 ? 0.72 : 1;
}

/** Skitt nederst på døren (y i meter over gulvet). */
const grime = (y) => (y < 0.45 ? 0.72 + 0.62 * y : 1);

/** En boks fra hjørne til hjørne, farget i hjørnene. seg: oppdelinger i høyden (for skitten). */
function box(parts, [x0, x1], [y0, y1], [z0, z1], color, seg = 1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 1, seg, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = g.attributes.position.array;
  const n = g.attributes.normal.array;
  const c = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) {
    const k = faceShade(n[i], n[i + 1]) * grime(p[i + 1]);
    for (let j = 0; j < 3; j++) c[i + j] = color[j] * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  parts.push(g);
}

/**
 * Bladet i sitt eget rammeverk: x fra hengslet (0) til låsen (W), y opp fra gulvet, z gjennom bladet; rommets side er z·room > 0.
 */
export function leafGeometry(room) {
  const { W, T, H, LOW, HIGH, PANE } = STEEL_DOOR;
  const parts = [];
  const side = (a, b) => (room > 0 ? [a, b] : [-b, -a]); // fra flaten og ut mot rommet (a, b: avstand fra midten)
  const back = (a, b) => (room > 0 ? [-b, -a] : [a, b]); // det samme mot trappen
  box(parts, [0, W], [0, H], [-T / 2, T / 2], PAINT.leaf, 8);
  // Vinduet går gjennom: list rundt, mørkt glass og tråden i det, på begge sider.
  const [x0, x1] = [W / 2 - PANE / 2, W / 2 + PANE / 2];
  for (const at of [side, back]) {
    for (const [a, b] of [[x0 - 0.03, x0], [x1, x1 + 0.03]]) box(parts, [a, b], [LOW - 0.03, HIGH + 0.03], at(T / 2, T / 2 + 0.008), PAINT.bead);
    for (const [a, b] of [[LOW - 0.03, LOW], [HIGH, HIGH + 0.03]]) box(parts, [x0, x1], [a, b], at(T / 2, T / 2 + 0.008), PAINT.bead);
    box(parts, [x0, x1], [LOW, HIGH], at(T / 2 - 0.01, T / 2 + 0.002), PAINT.glass);
    for (let k = 1; k < 4; k++) box(parts, [x0 + (PANE * k) / 4 - 0.002, x0 + (PANE * k) / 4 + 0.002], [LOW, HIGH], at(T / 2 + 0.002, T / 2 + 0.003), PAINT.wire);
    for (let k = 1; k < 6; k++) box(parts, [x0, x1], [LOW + ((HIGH - LOW) * k) / 6 - 0.002, LOW + ((HIGH - LOW) * k) / 6 + 0.002], at(T / 2 + 0.002, T / 2 + 0.003), PAINT.wire);
  }
  // Rommets side: skyvestangen tvers over (to fester og stangen), sparkeplaten nederst.
  box(parts, [0.1, 0.15], [0.95, 1.05], side(T / 2, T / 2 + 0.065), PAINT.steel);
  box(parts, [W - 0.22, W - 0.07], [0.94, 1.06], side(T / 2, T / 2 + 0.07), PAINT.steel);
  box(parts, [0.15, W - 0.22], [0.985, 1.015], side(T / 2 + 0.04, T / 2 + 0.065), PAINT.steel);
  box(parts, [0.03, W - 0.03], [0.02, 0.26], side(T / 2, T / 2 + 0.003), PAINT.kick);
  // Trappens side: et håndtak ved låsen og dørpumpen oppe ved hengslet.
  box(parts, [W - 0.12, W - 0.1], [0.82, 1.18], back(T / 2 + 0.04, T / 2 + 0.06), PAINT.steel);
  for (const y of [0.84, 1.14]) box(parts, [W - 0.12, W - 0.1], [y - 0.015, y + 0.015], back(T / 2, T / 2 + 0.04), PAINT.steel);
  box(parts, [0.06, 0.38], [H - 0.13, H - 0.05], back(T / 2, T / 2 + 0.07), PAINT.frame);
  return mergeGeometries(parts);
}

/**
 * Stålkarmen i trappens rammeverk (r på tvers, y opp, f innover fra veggflaten på rommets side): to stolper og et overstykke, litt
 * ut fra veggen.
 */
export function frameGeometry() {
  const parts = [];
  const top = STEEL_DOOR.H + 0.01;
  for (const s of [-1, 1]) {
    const span = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
    box(parts, span(0.44, 0.5), [0, top], [-0.03, 0.06], PAINT.frame, 4); // stolpen i åpningen
    box(parts, span(0.5, 0.56), [0, DOOR_HEIGHT + 0.06], [-0.03, -0.002], PAINT.frame, 4); // og listen ut på veggen
  }
  box(parts, [-0.5, 0.5], [top, DOOR_HEIGHT], [-0.03, 0.06], PAINT.frame);
  box(parts, [-0.5, 0.5], [DOOR_HEIGHT, DOOR_HEIGHT + 0.06], [-0.03, -0.002], PAINT.frame);
  return mergeGeometries(parts);
}

/**
 * Lommelykten på flater der fargen ligger i hjørnene eller i et bilde (som withFlash, men med fargen fra vColor eller fra bildet):
 * albedo er GLSL-uttrykket for fargen.
 */
export function flashByColor(material, albedo = 'vColor.rgb') {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, FLASH);
    shader.vertexShader = `varying vec3 vFlashWorld;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvFlashWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
    );
    shader.fragmentShader = `varying vec3 vFlashWorld;\n${FLASH_PARS}\n${shader.fragmentShader}`.replace(
      '#include <opaque_fragment>',
      `#include <opaque_fragment>\ngl_FragColor.rgb += ${albedo} * flashlight(vFlashWorld);`,
    );
  };
  material.customProgramCacheKey = () => `descent-door:${albedo}`;
  return material;
}

/** Skiltet ved døren: nivået man går ned til («B2») og en trapp ned. Et lerret, så teksten er skarp. */
export function signTexture(depth) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const g = canvas.getContext('2d');
  g.fillStyle = '#23292a';
  g.fillRect(0, 0, 256, 320);
  g.strokeStyle = '#c9cbc4';
  g.lineWidth = 8;
  g.strokeRect(14, 14, 228, 292);
  g.fillStyle = '#d8d9d2';
  g.font = 'bold 118px Arial, Helvetica, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(`B${depth}`, 128, 112);
  // Trappen ned mot høyre, og en pil langs den.
  g.lineWidth = 10;
  g.lineJoin = 'miter';
  g.beginPath();
  g.moveTo(52, 206);
  for (let k = 0; k < 4; k++) {
    g.lineTo(52 + (k + 1) * 34, 206 + k * 18);
    g.lineTo(52 + (k + 1) * 34, 206 + (k + 1) * 18);
  }
  g.stroke();
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(70, 172);
  g.lineTo(168, 224);
  g.stroke();
  g.beginPath();
  g.moveTo(178, 230);
  g.lineTo(146, 226);
  g.lineTo(164, 200);
  g.closePath();
  g.fillStyle = '#d8d9d2';
  g.fill();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
