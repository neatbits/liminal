// Innredning av enkle former (core/object-catalog-rooms.js), forsiden mot +z og bunnen i y = 0:
// speil, arkivhyller, heisdører og rammen til glassvegger (nattbordet og kopimaskinen er modeller).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';
import { canvasTexture } from './props-story.js';
import { HALF_WALL, GLASS_WALL } from '../core/half-walls.js';

const DARK = '#2c2e31';
let mirrorTex = null;

/** Sølvbelagt speilflate med svak skrå glans og fasett-kant (sammen med chrome-finish fanger den romspeiling). */
function mirrorGlass() {
  if (mirrorTex) return mirrorTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#cfdce0');
  grad.addColorStop(0.35, '#e8f0f2');
  grad.addColorStop(0.52, '#ffffff');
  grad.addColorStop(0.68, '#d4dfe4');
  grad.addColorStop(1, '#b8c5cb');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  // Svak fasettkant rundt glasset.
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 4;
  g.strokeRect(5, 5, 246, 246);
  g.strokeStyle = 'rgba(40,52,60,0.28)';
  g.lineWidth = 2;
  g.strokeRect(10, 10, 236, 236);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (mirrorTex = t);
}

/** Firkanten på lagerveggen i Noclip: en tegnet ramme som en dør, med skrå streker innenfor (som kritt eller tusj). */
export function noclipmark() {
  const [w, h, t] = [1, 2.1, 0.035];
  const lines = [box(w, t, 0.01, 0, t / 2, 0), box(w, t, 0.01, 0, h - t / 2, 0), box(t, h, 0.01, -w / 2 + t / 2, h / 2, 0), box(t, h, 0.01, w / 2 - t / 2, h / 2, 0)];
  const len = Math.hypot(w - 2 * t, w - 2 * t);
  for (let y = 0.1 + w / 2; y <= h - w / 2 - 0.05; y += 0.24) lines.push(box(len, t * 0.8, 0.01, 0, 0, 0).rotateZ(Math.PI / 4).translate(0, y, 0.001));
  return parts([{ color: '#2e2b27', geoms: lines }]);
}

/**
 * En lapp stiftet på veggen (Noclip, ved inngangen til hvert område): et hvitt ark, litt skjevt, med blå-grå håndskrevne
 * linjer og en stift øverst. Bunnen i y = 0 (catalogens lift setter høyden), baksiden mot veggen.
 */
export function letter() {
  const [w, h, t] = [0.21, 0.28, 0.002];
  const tilt = (g) => g.rotateZ(0.05).translate(0, 0.006, 0); // hengt litt skjevt
  const sheet = [box(w, h * 0.62, t, 0, h * 0.69, 0.006), box(w, h * 0.38, t, 0, h * 0.19, 0.009)].map(tilt); // bretten litt ut fra veggen
  const lines = [];
  for (let k = 0; k < 11; k++) {
    const y = h - 0.035 - k * 0.022;
    const len = k === 0 ? 0.07 : k === 10 ? 0.05 : 0.13 + ((k * 37) % 5) * 0.006; // hilsen øverst, kort linje nederst
    lines.push(tilt(box(len, 0.0035, 0.0006, -w / 2 + 0.025 + len / 2, y, (y > h * 0.38 ? 0.006 : 0.009) + t / 2 + 0.0004)));
  }
  const staple = tilt(box(0.012, 0.003, 0.004, 0, h - 0.012, 0.009));
  return parts([{ color: '#f4f2ec', geoms: sheet }, { color: '#4a5266', geoms: lines }, { color: '#8a8f93', geoms: [staple] }]);
}

/**
 * Et innrammet fotografi (Noclip, gen/noclip-photos.js): mørk treramme med lyst passepartout, og selve bildet som egen del (photo)
 * – forsiden av den tynne boksen har UV 0–1 over hele bildet. Bunnen i y = 0, baksiden mot veggen.
 */
export function photo() {
  const [w, h, t, b] = [0.62, 0.48, 0.03, 0.035]; // rammen: bredde, høyde, dybde, kant
  const frame = [box(w, b, t, 0, b / 2, 0), box(w, b, t, 0, h - b / 2, 0), box(b, h, t, -w / 2 + b / 2, h / 2, 0), box(b, h, t, w / 2 - b / 2, h / 2, 0)];
  const [pw, ph] = [w - 2 * b, h - 2 * b];
  const [iw, ih] = [pw - 0.06, ph - 0.06]; // bildet innenfor passepartouten
  return parts([
    { color: '#3a2a1e', geoms: frame },
    { color: '#ece8de', geoms: [box(pw, ph, 0.004, 0, h / 2, -0.006)] },
    { color: '#ffffff', geoms: [box(iw, ih, 0.002, 0, h / 2 + 0.006, -0.002)], photo: true },
  ]);
}

/**
 * En dør i veggen som ikke går opp (Noclip, feil skala: gen/noclip-doors.js): karm, et malt dørblad med fire fyllinger og en
 * messingknott. Vanlig størrelse; o.scale gjør den bitte liten nede ved gulvet eller altfor høy. Bunnen i y = 0, baksiden mot veggen.
 */
export function walldoor() {
  const [w, h, t] = [1, 2.15, 0.07]; // karmen ytterst; bladet er temaets dørmodell (core/objects.js doorLeaf, world/door-models.js)
  const frame = [box(0.08, h, t, -w / 2 + 0.04, h / 2, 0), box(0.08, h, t, w / 2 - 0.04, h / 2, 0), box(w, 0.08, t, 0, h - 0.04, 0)];
  return parts([{ color: '#bdb6a6', geoms: frame }, { color: '#2a2724', geoms: [box(w - 0.16, h - 0.08, 0.01, 0, (h - 0.08) / 2, -0.03)] }]);
}

/** Et mørkt vindu inn til et rom uten lys: brun karm og nesten svart glass (hallene i Level 0). */
export function darkwindow() {
  const [w, h] = [1.6, 1.05];
  return parts([
    { color: '#4a3c2c', geoms: [box(w, 0.07, 0.08, 0, 0.035, 0), box(w, 0.07, 0.08, 0, h - 0.035, 0), box(0.07, h, 0.08, -w / 2 + 0.035, h / 2, 0), box(0.07, h, 0.08, w / 2 - 0.035, h / 2, 0)] },
    { color: '#1b1d1f', geoms: [box(w - 0.12, h - 0.12, 0.01, 0, h / 2, -0.01)] },
    { color: '#6b7275', geoms: [box(w - 0.1, 0.03, 0.06, 0, 0.05, 0.03)] },
  ]);
}

/** Ventil i gulvet: en flat, mørk rist. */
export function floorvent() {
  const tex = propTextures();
  return parts([
    { color: '#ffffff', map: tex.floorGrate, arm: tex.steelArm, geoms: [box(0.3, 0.008, 0.14, 0, 0.004, 0)] },
  ]);
}

/** Speilet over vasken på bad og toaletter: blank, speilende glassflate i børstet metallramme med kromfester. */
export function mirror() {
  const tex = propTextures();
  return parts([
    { color: '#e6eff2', map: mirrorGlass(), finish: 'chrome', geoms: [box(0.52, 0.72, 0.012, 0, 0.38, 0.004)] },
    { color: '#383d42', map: tex.brushedSteel, finish: 'steel', geoms: [
      box(0.58, 0.032, 0.022, 0, 0.746, 0.002), box(0.58, 0.032, 0.022, 0, 0.014, 0.002),
      box(0.032, 0.764, 0.022, -0.274, 0.38, 0.002), box(0.032, 0.764, 0.022, 0.274, 0.38, 0.002),
      box(0.54, 0.74, 0.008, 0, 0.38, -0.006),
    ] },
    { color: '#d8dfe4', finish: 'chrome', geoms: [[-0.25, 0.73], [0.25, 0.73], [-0.25, 0.03], [0.25, 0.03]].map(([x, y]) => box(0.022, 0.022, 0.018, x, y, 0.008)) },
  ]);
}

export function archiveshelf() {
  const [w, h, d] = [1.9, 2.05, 0.5];
  const levels = [0.1, 0.5, 0.9, 1.3, 1.7];
  const cardboard = [[], []];
  levels.forEach((y, k) => {
    for (let i = 0; i < 5; i++) {
      if ((k * 3 + i * 7) % 6 === 5) continue; // noen hull
      const lean = ((k * 5 + i * 3) % 4) * 0.02;
      cardboard[(k + i) % 2].push(box(0.32, 0.26 + lean, 0.36, -0.72 + i * 0.36, y + 0.15 + lean / 2, 0));
    }
  });
  const tex = propTextures();
  return parts([
    { color: '#686e72', map: tex.brushedSteel, arm: tex.steelArm, geoms: [...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.04, h, 0.04, x * (w / 2 - 0.02), h / 2, z * (d / 2 - 0.02)))),
      ...levels.map((y) => box(w, 0.025, d, 0, y, 0))] },
    { color: '#e6d8c0', map: tex.cardboard, geoms: cardboard[0] },
    { color: '#cbb99e', map: tex.cardboard, geoms: cardboard[1] },
  ]);
}

const LIFT_FLOORS = [['02', '▲'], ['04', '▼'], ['B1', '▲'], ['03', '▼'], ['01', '▲'], ['06', '▼']];

/** Heisdører i børstet stål (key elevator:v) med digital etasjeviser, tilkallingsknapper med lys, gummilist og terskel. */
export function elevator(key = 'elevator:0') {
  const tex = propTextures();
  const [w, h] = [1.7, 2.22];
  const [floor, arrow] = LIFT_FLOORS[(+key.split(':')[1] || 0) % LIFT_FLOORS.length];
  const disp = canvasTexture(0.28, 0.08, (g, W, H) => {
    g.fillStyle = '#0d0f12';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#383d42';
    g.lineWidth = 4;
    g.strokeRect(2, 2, W - 4, H - 4);
    g.fillStyle = '#ffaa3b';
    g.font = `bold ${Math.round(H * 0.68)}px "Consolas", "Courier New", monospace`;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(`${arrow} ${floor}`, W / 2, H * 0.54);
  });
  return [
    ...parts([
      { color: '#787e84', map: tex.brushedSteel, finish: 'steel', geoms: [
        box(0.13, h, 0.085, -w / 2 + 0.065, h / 2, 0),
        box(0.13, h, 0.085, w / 2 - 0.065, h / 2, 0),
        box(w, 0.15, 0.085, 0, h - 0.075, 0),
        box(w - 0.24, 0.022, 0.095, 0, 0.011, 0.008), // terskel
      ] },
      { color: '#c4cace', map: tex.brushedSteel, finish: 'steel', geoms: [
        box(0.715, 2.05, 0.03, -0.364, 1.045, 0.005),
        box(0.715, 2.05, 0.03, 0.364, 1.045, 0.005),
        box(0.08, 0.2, 0.014, w / 2 - 0.065, 1.08, 0.044), // tilkallingspanel
      ] },
      { color: '#d8dfe4', finish: 'chrome', geoms: [
        box(0.3, 0.095, 0.012, 0, h - 0.075, 0.042),
        cylinder(0.016, 0.014, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(w / 2 - 0.065, 1.12, 0.052),
        cylinder(0.016, 0.014, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(w / 2 - 0.065, 1.05, 0.052),
      ] },
      { color: '#1a1c1e', geoms: [
        box(0.014, 2.05, 0.036, 0, 1.045, 0.006), // gummilist i midten
        box(w - 0.26, 0.008, 0.014, 0, 0.024, 0.01), // føringsspor i terskelen
        cylinder(0.009, 0.016, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(w / 2 - 0.065, 1.005, 0.052),
      ] },
      { color: '#ffb347', unlit: true, geoms: [cylinder(0.011, 0.016, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(w / 2 - 0.065, 1.12, 0.055)] },
    ]),
    ...parts([{ color: '#ffffff', map: disp, unlit: true, geoms: [new THREE.PlaneGeometry(0.28, 0.08).translate(0, h - 0.075, 0.05)] }]),
  ];
}

/** Rammen i børstet aluminium med gummilister; selve glasset tegnes av world/glass-walls.js (gjennomsiktig, tegnes for seg). */
export function glasswall() {
  const tex = propTextures();
  const { width: w } = HALF_WALL;
  const { height: h, depth: d } = GLASS_WALL;
  const posts = [-1.47, -0.5, 0.5, 1.47];
  return parts([
    { color: '#9ca4aa', map: tex.brushedSteel, finish: 'steel', geoms: [
      box(w, 0.1, d + 0.01, 0, 0.05, 0), box(w, 0.055, d + 0.01, 0, h - 0.0275, 0),
      ...posts.map((x) => box(0.052, h, d, x, h / 2, 0)),
    ] },
    { color: '#1e2124', geoms: [
      box(w, 0.014, d + 0.014, 0, 0.105, 0),
      ...posts.map((x) => box(0.062, h - 0.14, 0.018, x, h / 2 + 0.02, 0)),
    ] },
  ]);
}
