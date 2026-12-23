// 3D-modeller / placeholders for T-banestasjonen (core/object-catalog-biomes.js): T-banevogn, togskinner med sviller,
// gul taktil sikkerhetsstripe, sperreporter og hengende stasjonsskilt. Forsiden mot +z, bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { rod } from './props-seam-kit.js';
import { propTextures } from './prop-textures.js';
import { canvasTexture } from './props-story.js';
import { trackTextures } from './track-textures.js';

const STEEL = '#9da6a8';
const STEEL_DARK = '#4d5457';
const DARK = '#1c2022';

/** SKETCHFAB-PLACEHOLDER: T-banevogn (10 × 3,2 × 2,5 m) i børstet stål med grønn/gul linjestripe, frontlykter og opplyste vinduer. */
export function subwaycar() {
  const [L, H, W] = [10.0, 3.2, 2.5];
  const wheels = [];
  for (const bx of [-3.3, 3.3]) {
    for (const dx of [-0.65, 0.65]) {
      for (const sz of [-0.72, 0.72]) {
        wheels.push(cylinder(0.32, 0.14, 0, 0, 0, 14).rotateX(Math.PI / 2).translate(bx + dx, 0.34, sz));
      }
    }
  }
  // Opplyste sidevinduer og dørvinduer på begge sider + frontrute.
  const winLit = [];
  const trim = [];
  for (const side of [-1, 1]) {
    const z = side * (W / 2 + 0.01);
    for (let x = -4.0; x <= 4.0; x += 1.6) {
      const door = Math.abs(x) === 2.4;
      winLit.push(box(door ? 0.95 : 1.15, door ? 1.05 : 0.9, 0.02, x, door ? 1.88 : 1.95, z));
      trim.push(box(door ? 1.06 : 1.24, door ? 2.02 : 0.98, 0.014, x, door ? 1.48 : 1.95, side * (W / 2 + 0.004)));
    }
  }
  // Front- og bakrute, frontlykter (hvite) og baklykter (røde).
  const headLights = [box(0.03, 0.2, 0.26, L / 2 + 0.01, 1.05, -0.78), box(0.03, 0.2, 0.26, L / 2 + 0.01, 1.05, 0.78)];
  const tailLights = [box(0.03, 0.2, 0.26, -L / 2 - 0.01, 1.05, -0.78), box(0.03, 0.2, 0.26, -L / 2 - 0.01, 1.05, 0.78)];
  const destMap = canvasTexture(1.4, 0.28, (g, cw, ch) => {
    g.fillStyle = '#0c1010';
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#f5c242';
    g.font = `bold ${Math.round(ch * 0.58)}px monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('LINE 0 · OUT OF SERVICE', cw / 2, ch / 2);
  });
  const destFront = new THREE.PlaneGeometry(1.4, 0.28).rotateY(Math.PI / 2).translate(L / 2 + 0.02, 2.66, 0);
  const destBack = new THREE.PlaneGeometry(1.4, 0.28).rotateY(-Math.PI / 2).translate(-L / 2 - 0.02, 2.66, 0);
  return [
    ...parts([
      { color: DARK, geoms: [box(L - 0.3, 0.45, W - 0.25, 0, 0.5, 0), ...wheels, ...trim] },
      { color: STEEL, geoms: [box(L, 2.1, W, 0, 1.72, 0), box(L - 0.2, 0.32, W - 0.26, 0, 2.9, 0)] },
      { color: STEEL_DARK, geoms: [box(L - 0.5, 0.14, W - 0.7, 0, 3.12, 0), box(L + 0.08, 0.16, W - 0.1, 0, 0.72, 0)] },
      { color: '#1b6d5e', geoms: [box(L + 0.02, 0.32, W + 0.02, 0, 1.24, 0)] }, // grønn linjestripe
      { color: '#d8ab36', geoms: [box(L + 0.03, 0.08, W + 0.03, 0, 1.44, 0)] }, // gul fartsstripe
      { color: '#ffefc8', unlit: true, geoms: [...winLit, box(0.02, 0.85, 1.85, L / 2 + 0.01, 1.98, 0), box(0.02, 0.85, 1.85, -L / 2 - 0.01, 1.98, 0)] },
      { color: '#ffffff', unlit: true, geoms: headLights },
      { color: '#ff3434', unlit: true, geoms: tailLights },
    ]),
    ...parts([{ color: '#ffffff', map: destMap, unlit: true, geoms: [destFront, destBack] }]),
  ];
}

/** Sporseksjon (4 m lang × 2,2 m bred, flat): pukk med tekstur, kreosot-sviller, festeplater, blanke stålskinner og strømskinne. */
export function subwaytrack() {
  const tex = trackTextures();
  const sleepers = [];
  const clips = [];
  const insulators = [];
  for (let x = -1.75; x <= 1.76; x += 0.5) {
    sleepers.push(box(0.18, 0.045, 2.05, x, 0.025, 0));
    clips.push(box(0.2, 0.014, 0.16, x, 0.05, -0.68), box(0.2, 0.014, 0.16, x, 0.05, 0.68));
  }
  for (let x = -1.5; x <= 1.51; x += 1.0) insulators.push(box(0.1, 0.055, 0.12, x, 0.045, 1.02));
  return parts([
    { color: '#ffffff', map: tex.ballast, geoms: [box(4.0, 0.014, 2.2, 0, 0.007, 0)] },
    { color: '#ffffff', map: tex.sleeper, geoms: sleepers },
    // Rustent stål i skinnefot/steg + festeplater på hver sville.
    { color: '#ffffff', map: tex.railWeb, geoms: [box(4.0, 0.04, 0.076, 0, 0.054, -0.68), box(4.0, 0.04, 0.076, 0, 0.054, 0.68), ...clips] },
    // Blankt, hjulslitt skinnehode med metallisk ARM-kart som fanger refleksjoner nedover tunnelen.
    { color: '#ffffff', map: tex.railTop, arm: tex.railArm, geoms: [box(4.0, 0.018, 0.056, 0, 0.082, -0.68), box(4.0, 0.018, 0.056, 0, 0.082, 0.68)] },
    // Isolatorer og strømskinne med rusten kjerne og slitt sikkerhetsskjold.
    { color: '#45484a', geoms: insulators },
    { color: '#9c6428', map: tex.railWeb, geoms: [box(4.0, 0.042, 0.08, 0, 0.068, 1.02)] },
  ]);
}

/** Gul taktil sikkerhetsstripe langs perrongkanten (4 m lang, flat) med knoppetekstur. */
export function subwayedge() {
  const tex = trackTextures();
  return parts([
    { color: '#ffffff', map: tex.tactile, geoms: [box(4.0, 0.01, 0.34, 0, 0.005, 0)] },
  ]);
}

/** T-bane-sperreport i børstet stål med forkrommede rør-armer, kortleser og opplyste statussymboler (grønn pil / rødt kryss). */
export function turnstile() {
  const tex = propTextures();
  const statusIcon = (ok) => canvasTexture(0.14, 0.14, (g, W, H) => {
    g.fillStyle = '#0c1012';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = ok ? '#42e884' : '#ff4848';
    g.fillStyle = g.strokeStyle;
    g.lineWidth = 10;
    g.lineCap = 'round';
    if (ok) {
      g.beginPath(); g.moveTo(W * 0.5, H * 0.2); g.lineTo(W * 0.5, H * 0.78);
      g.moveTo(W * 0.26, H * 0.54); g.lineTo(W * 0.5, H * 0.78); g.lineTo(W * 0.74, H * 0.54); g.stroke();
    } else {
      g.beginPath(); g.moveTo(W * 0.26, H * 0.26); g.lineTo(W * 0.74, H * 0.74);
      g.moveTo(W * 0.74, H * 0.26); g.lineTo(W * 0.26, H * 0.74); g.stroke();
    }
  });
  const reader = canvasTexture(0.18, 0.22, (g, W, H) => {
    g.fillStyle = '#121820';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#5ac8f0';
    g.lineWidth = 5;
    for (const r of [18, 32, 46]) { g.beginPath(); g.arc(W * 0.5, H * 0.55, r, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
    g.fillStyle = '#d8e4ec';
    g.fillRect(W * 0.34, H * 0.62, W * 0.32, H * 0.22);
  });
  const arms = [
    rod(0.019, [-0.14, 0.78, 0.02], [0.42, 0.78, 0.02], 10),
    rod(0.019, [-0.14, 0.74, 0.02], [0.24, 0.44, 0.26], 10),
    rod(0.019, [-0.14, 0.74, 0.02], [0.24, 0.44, -0.22], 10),
  ];
  return [
    ...parts([
      { color: '#b4bcc0', map: tex.brushedSteel, finish: 'steel', geoms: [
        box(0.32, 0.88, 0.88, -0.34, 0.5, 0),
        box(0.36, 0.06, 0.94, -0.34, 0.96, 0),
      ] },
      { color: '#d8dfe4', finish: 'chrome', geoms: [
        cylinder(0.075, 0.07, 0, 0, 0, 16).rotateZ(Math.PI / 2).translate(-0.15, 0.75, 0.02),
        ...arms,
      ] },
      { color: DARK, finish: 'steel', geoms: [
        box(0.28, 0.06, 0.82, -0.34, 0.03, 0),
        box(0.22, 0.035, 0.26, -0.34, 1.0, 0.16),
        box(0.2, 0.2, 0.03, -0.34, 0.78, 0.442),
        box(0.2, 0.2, 0.03, -0.34, 0.78, -0.442),
      ] },
    ]),
    ...parts([
      { color: '#ffffff', map: statusIcon(true), unlit: true, geoms: [new THREE.PlaneGeometry(0.14, 0.14).translate(-0.34, 0.78, 0.46)] },
      { color: '#ffffff', map: statusIcon(false), unlit: true, geoms: [new THREE.PlaneGeometry(0.14, 0.14).rotateY(Math.PI).translate(-0.34, 0.78, -0.46)] },
      { color: '#ffffff', map: reader, unlit: true, geoms: [new THREE.PlaneGeometry(0.18, 0.22).rotateX(-Math.PI / 2).translate(-0.34, 1.02, 0.16)] },
    ]),
  ];
}

const SUBWAY_SIGNS = [
  ['0', 'PLATFORM 1 · NORTHBOUND', '#1e7868'],
  ['0', 'PLATFORM 2 · TERMINUS', '#1e7868'],
  ['→', 'EXIT · STREET LEVEL', '#263848'],
  ['T', 'TRANSFERS · LINES 0–4', '#263848'],
];

/** Hengende, opplyst T-baneskilt fra taket (key subwaysign:v). */
export function subwaysign(key) {
  const [badge, text, bg] = SUBWAY_SIGNS[+key.split(':')[1] % SUBWAY_SIGNS.length] ?? SUBWAY_SIGNS[0];
  const map = canvasTexture(2.1, 0.46, (g, cw, ch) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#e2b638';
    g.fillRect(0, ch - 12, cw, 12);
    g.beginPath();
    g.arc(ch * 0.52, ch * 0.46, ch * 0.3, 0, Math.PI * 2);
    g.fillStyle = '#e8ecea';
    g.fill();
    g.fillStyle = bg;
    g.font = `bold ${Math.round(ch * 0.42)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(badge, ch * 0.52, ch * 0.47);
    g.fillStyle = '#f2f7f4';
    g.font = `bold ${Math.round(ch * 0.34)}px sans-serif`;
    g.textAlign = 'left';
    g.fillText(text, ch * 1.0, ch * 0.47, cw - ch * 1.15);
  });
  const front = new THREE.PlaneGeometry(2.1, 0.46).translate(0, 0.25, 0.075);
  const back = new THREE.PlaneGeometry(2.1, 0.46).rotateY(Math.PI).translate(0, 0.25, -0.075);
  return [
    ...parts([
      { color: DARK, geoms: [box(2.18, 0.52, 0.14, 0, 0.25, 0)] },
      { color: STEEL_DARK, geoms: [cylinder(0.025, 0.26, -0.82, 0.62, 0, 8), cylinder(0.025, 0.26, 0.82, 0.62, 0, 8)] },
    ]),
    ...parts([{ color: '#ffffff', map, unlit: true, geoms: [front, back] }]),
  ];
}
