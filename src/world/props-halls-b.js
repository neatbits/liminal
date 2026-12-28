// Gjenstandene i salene under utsiktsnivåene (core/object-catalog-halls.js), andre del: båndet og skanneren i pakkehallen,
// bordet, lysekronen og parketten i ballsalen, og hullene i minigolfen. Forsiden mot +z, bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { label, plane, rod, seeded } from './props-seam-kit.js';
import { canvasTexture } from './props-story.js';
import { cone, sphere } from './props-boutique.js';

const v = (key) => +key.split(':')[1] || 0;
const GOLD = '#c9a252';

/** To meter bånd langs x: mørk duk mellom to vanger, ruller under og to bukker. */
function beltParts() {
  const rollers = [];
  for (let x = -0.9; x <= 0.91; x += 0.2) rollers.push(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 8).rotateX(Math.PI / 2).translate(x, 0.71, 0));
  return [
    { color: '#23272a', geoms: [box(2, 0.03, 0.8, 0, 0.785, 0)] },
    { color: '#e0a52e', geoms: [-1, 1].map((s) => box(2, 0.16, 0.06, 0, 0.74, s * 0.44)) },
    { color: '#8b959b', finish: 'steel', geoms: [...rollers, ...[-0.7, 0.7].flatMap((x) => [-0.42, 0.42].map((z) => box(0.07, 0.68, 0.07, x, 0.34, z))), ...[-0.7, 0.7].map((x) => box(0.05, 0.05, 0.8, x, 0.2, 0))] },
  ];
}
export const conveyor = () => parts(beltParts());

/** Båndet gjennom en skanner: en kasse med plaststrimler i begge åpningene og en rød lyslinje. */
export function conveyorgate() {
  const strips = [];
  for (const x of [-0.62, 0.62]) for (let z = -0.36; z <= 0.37; z += 0.12) strips.push(box(0.01, 0.62, 0.105, x, 1.3, z));
  return parts([
    ...beltParts(),
    { color: '#dfe3e2', finish: 'paint', geoms: [box(1.3, 0.36, 1.24, 0, 1.78, 0), ...[-1, 1].map((s) => box(1.3, 1.62, 0.12, 0, 0.81, s * 0.56))] },
    { color: '#2c3a40', geoms: strips },
    { color: '#ff4a38', unlit: true, geoms: [box(0.03, 0.03, 0.86, 0.66, 1.66, 0), box(0.03, 0.03, 0.86, -0.66, 1.66, 0), cylinder(0.05, 0.1, 0.4, 2.0 - 0.05, 0.4, 12)] },
  ]);
}

/** Ballbordet: hvit duk til gulvet, seks forgylte stoler med rødt sete, kuverter og en femarmet stake som brenner. o.v 1: én stol er skjøvet ut. */
export function balltable(key) {
  const out = v(key) % 2, cloth = [], gilt = [], red = [], china = [], glass = [], flames = [], wax = [];
  const skirt = new THREE.CylinderGeometry(0.8, 0.92, 0.72, 48, 1);
  const p = skirt.attributes.position;
  for (let i = 0; i < p.count; i++) { // foldene: mest nederst
    if (p.getY(i) > 0) continue;
    const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 12) * 0.05;
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  skirt.computeVertexNormals();
  cloth.push(skirt.translate(0, 0.38, 0));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, far = out && k === 1 ? 1.16 : 0.98, ry = -a + Math.PI / 2;
    const at = (r, side = 0) => [Math.cos(a) * r - Math.sin(a) * side, Math.sin(a) * r + Math.cos(a) * side];
    const [cx, cz] = at(far);
    red.push(box(0.36, 0.07, 0.34, cx, 0.46, cz, ry));
    for (const s of [-0.16, 0.16]) {
      const [bx, bz] = at(far + 0.16, s), [fx, fz] = at(far - 0.15, s);
      gilt.push(rod(0.014, [bx, 0, bz], [bx, 0.94, bz], 6), rod(0.014, [fx, 0, fz], [fx, 0.44, fz], 6));
    }
    const [hx, hz] = at(far + 0.16);
    for (const y of [0.92, 0.74, 0.62]) gilt.push(box(0.34, y > 0.9 ? 0.05 : 0.025, 0.022, hx, y, hz, ry));
    const [px, pz] = at(0.56), [gx, gz] = at(0.4, 0.14), [nx, nz] = at(0.56);
    china.push(cylinder(0.125, 0.012, px, 0.747, pz, 20), cone(0.05, 0.004, 0.11, nx, 0.81, nz, 6));
    glass.push(cylinder(0.022, 0.006, gx, 0.744, gz, 10), cylinder(0.004, 0.08, gx, 0.785, gz, 5), cone(0.018, 0.034, 0.085, gx, 0.867, gz, 10));
  }
  gilt.push(cone(0.09, 0.03, 0.04, 0, 0.76, 0, 16), cylinder(0.014, 0.34, 0, 0.93, 0, 8));
  for (let k = 0; k < 5; k++) {
    const [x, z] = k ? [Math.cos(k * Math.PI / 2) * 0.17, Math.sin(k * Math.PI / 2) * 0.17] : [0, 0], y = k ? 1.04 : 1.1;
    if (k) gilt.push(rod(0.009, [0, 0.95, 0], [x, y, z], 6));
    gilt.push(cylinder(0.026, 0.014, x, y, z, 10));
    wax.push(cylinder(0.011, 0.12, x, y + 0.065, z, 8));
    flames.push(sphere(0.012, x, y + 0.148, z, 1.9, 8));
  }
  return parts([
    { color: '#f3eee2', geoms: cloth },
    { color: GOLD, finish: 'brass', geoms: gilt },
    { color: '#7d1f28', geoms: red },
    { color: '#fbfaf5', finish: 'paint', geoms: [...china, ...wax] },
    { color: '#dcecf0', glass: 0.35, geoms: glass },
    { color: '#ffd98a', unlit: true, geoms: flames },
  ]);
}

/** Lysekronen: kjetting fra taket, tre ringer i messing med lys, og prismer som henger i kjeder mellom dem. */
export function chandelier() {
  const brass = [cylinder(0.018, 2.9, 0, 3.5, 0, 8), cone(0.03, 0.2, 0.14, 0, 4.93, 0, 20), cylinder(0.06, 1.9, 0, 1.2, 0, 14), sphere(0.17, 0, 0.42, 0, 1, 16), sphere(0.13, 0, 1.3, 0, 1.2, 14)];
  const bulbs = [], candles = [], drops = [];
  const ring = (r, y, n) => {
    brass.push(new THREE.TorusGeometry(r, 0.022, 8, 48).rotateX(Math.PI / 2).translate(0, y, 0));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      if (k % 2 === 0) brass.push(rod(0.012, [0, y - 0.12, 0], [x, y, z], 6));
      brass.push(cylinder(0.035, 0.015, x, y + 0.03, z, 10));
      candles.push(cylinder(0.014, 0.12, x, y + 0.095, z, 8));
      bulbs.push(sphere(0.026, x, y + 0.19, z, 1.6, 8));
      for (let d = 1; d <= 3; d++) drops.push(new THREE.OctahedronGeometry(0.026 - d * 0.003).scale(1, 1.7, 1).translate(x, y - d * 0.085, z));
    }
  };
  ring(1.32, 0.55, 18);
  ring(0.88, 1.15, 12);
  ring(0.46, 1.75, 8);
  for (let k = 0; k < 18; k++) for (let d = 1; d < 7; d++) { // prismekjedene fra den øverste ringen til den nederste
    const a = (k / 18) * Math.PI * 2, t = d / 7, r = 0.46 + 0.86 * t * t;
    drops.push(new THREE.OctahedronGeometry(0.02).scale(1, 1.5, 1).translate(Math.cos(a) * r, 1.75 - 1.2 * t, Math.sin(a) * r));
  }
  return parts([
    { color: GOLD, finish: 'brass', geoms: brass },
    { color: '#fff6e2', geoms: candles },
    { color: '#ffe9bd', unlit: true, geoms: bulbs },
    { color: '#e9f3f6', finish: 'chrome', geoms: drops },
  ]);
}

let boards = null;
/** Dansegulvet, 4 × 4 m per bit: fiskebeinsparkett i valnøtt og eik, malt slik at bitene går opp i hverandre. */
export function parquet() {
  boards ??= canvasTexture(2, 2, (g, W, H) => {
    const rand = seeded(41), n = 8, s = W / n;
    g.fillStyle = '#4a2d18';
    g.fillRect(0, 0, W, H);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const up = (r + c) % 2, k = 4;
      for (let b = 0; b < k; b++) {
        const t = rand();
        g.fillStyle = `rgb(${118 + t * 44},${74 + t * 30},${40 + t * 20})`;
        const [x, y, w, h] = up ? [c * s + (b * s) / k, r * s, s / k, s] : [c * s, r * s + (b * s) / k, s, s / k];
        g.fillRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6);
      }
    }
  });
  boards.wrapS = boards.wrapT = THREE.RepeatWrapping;
  const g = new THREE.PlaneGeometry(4, 4, 8, 8).rotateX(-Math.PI / 2).translate(0, 0.012, 0);
  for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * 2, g.attributes.uv.getY(i) * 2);
  return parts([{ color: '#ffffff', map: boards, geoms: [g] }]).map((p) => ({ ...p, decal: true })); // tegnes foran teppet (world/objects.js)
}

const FELT = '#13465a';
const KERB = ['#3a2b66', '#ff3eb5', '#36f6ff', '#ffe14d'];
const NEON_TRIM = ['#36f6ff', '#ff3eb5', '#7bff5a', '#ffe14d'];
export const GOLF_HOLES = 9;

/** UV-belyst kosmisk filt-tekstur (dyp teal med svake rutenett-/banestriper) så hele banen og rampene er tydelige i blacklight. */
let uvFeltMap = null;
function uvFelt() {
  if (uvFeltMap) return uvFeltMap;
  uvFeltMap = canvasTexture(0.5, 1.0, (g, w, h) => {
    g.fillStyle = '#14445c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#195470';
    for (let y = 0; y < h; y += Math.max(8, Math.round(h / 8))) g.fillRect(0, y, w, Math.max(4, Math.round(h / 16)));
    g.strokeStyle = 'rgba(84, 240, 255, 0.22)';
    g.lineWidth = Math.max(2, Math.round(w / 40));
    g.strokeRect(4, 4, w - 8, h - 8);
    g.beginPath();
    g.moveTo(w / 2, 12);
    g.lineTo(w / 2, h - 12);
    g.stroke();
  });
  return uvFeltMap;
}

/** Banen alle hullene har: UV-belyst blacklight-filt, mørk vant med glødende neonkant, glødende koppring, flagg og nummerskilt. */
function lane(p, n, W, L) {
  const [hw, hl] = [W / 2 - 0.06, L / 2 - 0.06];
  p.felt.push(box(W - 0.1, 0.06, L - 0.1, 0, 0.03, 0));
  p.kerb.push(box(0.12, 0.17, L, -hw, 0.085, 0), box(0.12, 0.17, L, hw, 0.085, 0), box(W, 0.17, 0.12, 0, 0.085, -hl), box(W, 0.17, 0.12, 0, 0.085, hl));
  // Glødende neonlist langs toppen av alle fire vanter + glødende ring rundt koppen.
  p.flag.push(
    box(0.035, 0.025, L, -hw, 0.18, 0), box(0.035, 0.025, L, hw, 0.18, 0),
    box(W, 0.025, 0.035, 0, 0.18, -hl), box(W, 0.025, 0.035, 0, 0.18, hl),
    new THREE.TorusGeometry(0.09, 0.012, 6, 20).rotateX(Math.PI / 2).translate(0, 0.068, -hl + 0.75),
  );
  p.dark.push(cylinder(0.075, 0.004, 0, 0.0625, -hl + 0.75, 18), box(0.5, 0.01, 0.4, 0, 0.066, hl - 0.45));
  p.white.push(rod(0.012, [0, 0.06, -hl + 0.75], [0, 1.6, -hl + 0.75], 6), cylinder(0.024, 0.02, 0.1, 0.09, hl - 0.4, 10), rod(0.014, [hw, 0.1, hl - 0.2], [hw, 0.85, hl - 0.2], 6));
  const flag = new THREE.BufferGeometry();
  flag.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.6, 0, 0, 1.3, 0, 0.42, 1.45, 0, 0, 1.3, 0, 0, 1.6, 0, 0.42, 1.45, 0], 3));
  flag.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
  flag.computeVertexNormals();
  p.flag.push(flag.translate(0.012, 0, -hl + 0.75));
  const map = label(`hole:${n}`, 0.3, 0.3, '#120b26', [{ text: String(n), size: 0.8, y: 0.55, color: NEON_TRIM[n % NEON_TRIM.length] }]);
  p.sign = [plane(0.3, 0.3, hw, 0.95, hl - 0.18), plane(0.3, 0.3, hw, 0.95, hl - 0.222, Math.PI)];
  p.map = map;
}
/** Teksturert 80-talls laminat/malt tre til banekanter og hindringer (ikke glatte ensfargede klosser). */
let golfTrimMap = null;
function golfTrimTex() {
  if (golfTrimMap) return golfTrimMap;
  golfTrimMap = canvasTexture(0.4, 0.4, (g, w, h) => {
    g.fillStyle = '#3a2b66';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      g.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
      g.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 420; i++) {
      g.fillStyle = i % 3 === 0 ? 'rgba(120,240,255,0.14)' : 'rgba(0,0,0,0.14)';
      g.fillRect((i * 67) % w, (i * 113) % h, 2, 2);
    }
  });
  golfTrimMap.wrapS = golfTrimMap.wrapT = THREE.RepeatWrapping;
  return golfTrimMap;
}

const finish = (p, n) => [
  { color: '#ffffff', map: uvFelt(), unlit: true, geoms: p.felt }, { color: '#ffffff', map: golfTrimTex(), geoms: p.kerb }, { color: '#d2c8f0', map: golfTrimTex(), geoms: p.white }, { color: '#090612', geoms: p.dark },
  { color: NEON_TRIM[n % NEON_TRIM.length], unlit: true, geoms: p.flag }, { color: KERB[1 + (n % 3)], map: golfTrimTex(), unlit: true, geoms: p.accent }, { color: '#ffffff', map: p.map, unlit: true, geoms: p.sign },
].filter((part) => part.geoms.length > 0);
const blank = () => ({ felt: [], kerb: [], dark: [], white: [], flag: [], accent: [] });

/** Hjelper: visuell rampe-konstruksjon som matcher addBridgeRamp() i core/minigolf.js 1:1. */
function visualRamp(p, zc, topW, topLen, rise, rampLen, woodDeck = false) {
  const slope = Math.atan2(rise, rampLen), hyp = Math.hypot(rampLen, rise), midY = 0.06 + rise / 2 - 0.03;
  const target = woodDeck ? p.accent : p.felt;
  target.push(
    box(topW, 0.06, topLen, 0, 0.06 + rise - 0.03, zc),
    box(topW, 0.06, hyp, 0, 0, 0).rotateX(slope).translate(0, midY, zc + topLen / 2 + rampLen / 2),
    box(topW, 0.06, hyp, 0, 0, 0).rotateX(-slope).translate(0, midY, zc - topLen / 2 - rampLen / 2),
  );
  // Sideplater under rampen så den ser helt massiv ut fra siden.
  p.white.push(box(topW - 0.04, rise, topLen + rampLen * 0.6, 0, 0.06 + rise / 2 - 0.02, zc));
}

/** Et hull i minigolfen (o.v = 0..8): 1:1 med fysikken i core/minigolf.js – ingen gjennomtrengelige hindringer. */
export function golflane(key) {
  const n = v(key) % GOLF_HOLES, p = blank();
  lane(p, n + 1, 2.1, 6.3);
  if (n === 0) { // 1: The Archways + 45° hjørnebankere
    for (const z of [1.2, 0, -1.1]) {
      p.accent.push(new THREE.TorusGeometry(0.54, 0.055, 8, 22, Math.PI).translate(0, 0.06, z));
      p.white.push(box(0.14, 0.42, 0.14, -0.54, 0.25, z), box(0.14, 0.42, 0.14, 0.54, 0.25, z));
    }
    p.accent.push(box(0.52, 0.18, 0.1, -0.74, 0.13, -2.84, Math.PI / 4), box(0.52, 0.18, 0.1, 0.74, 0.13, -2.84, -Math.PI / 4));
  }
  if (n === 1) { // 2: The Ramp & Ridge – dobbel kjørbar rampe med glødende kantstripe over ryggene
    visualRamp(p, 0.95, 1.88, 0.45, 0.15, 0.72);
    visualRamp(p, -0.65, 1.88, 0.45, 0.15, 0.72);
    for (const z of [0.95, -0.65]) p.accent.push(box(1.88, 0.025, 0.06, 0, 0.215, z));
  }
  if (n === 2) { // 3: Pinball Zig-Zag – skråstilte bankevegger + runde bumpere
    p.accent.push(
      box(1.15, 0.18, 0.14, -0.38, 0.14, 1.35, 0.35),
      box(1.15, 0.18, 0.14, 0.38, 0.14, 0.35, -0.35),
      box(1.15, 0.18, 0.14, -0.38, 0.14, -0.65, 0.35),
    );
    p.white.push(cylinder(0.15, 0.2, 0.32, 0.15, -1.55, 14), cylinder(0.15, 0.2, -0.35, 0.15, -1.55, 14));
  }
  if (n === 3) { // 4: The Pastel Castle – to tårn + skrå ledevegger inn mot midtporten
    p.white.push(...[-0.72, 0.72].map((x) => cylinder(0.26, 1.25, x, 0.68, -0.2, 16)), box(1.1, 0.5, 0.3, 0, 0.85, -0.2), ...[-0.4, -0.13, 0.13, 0.4].map((x) => box(0.14, 0.13, 0.3, x, 1.16, -0.2)));
    p.accent.push(...[-0.72, 0.72].map((x) => cone(0.34, 0.01, 0.5, x, 1.55, -0.2, 16)), box(0.52, 0.18, 0.12, -0.72, 0.14, 0.42, -0.45), box(0.52, 0.18, 0.12, 0.72, 0.14, 0.42, 0.45));
  }
  if (n === 5) { // 6: The Elevated Bridge – ekte kjørbar trebro med hvite rekkverk
    visualRamp(p, 0.1, 0.88, 1.2, 0.18, 0.85, true);
    p.white.push(box(0.48, 0.28, 2.9, -0.7, 0.19, 0.1), box(0.48, 0.28, 2.9, 0.7, 0.19, 0.1));
    for (const s of [-0.46, 0.46]) {
      p.white.push(rod(0.022, [s, 0.62, -1.1], [s, 0.62, 1.3], 6));
      for (const z of [-1.0, -0.2, 0.6, 1.25]) p.white.push(rod(0.02, [s, 0.24, z], [s, 0.62, z], 6));
    }
  }
  if (n === 6) { // 7: The Split Pyramid – solid 80-talls pyramide/obelisk + skrå sidebankere
    p.accent.push(cone(0.52, 0.04, 0.92, 0, 0.52, 0.1, 4), box(0.46, 0.18, 0.12, -0.76, 0.14, -1.25, 0.55), box(0.46, 0.18, 0.12, 0.76, 0.14, -1.25, -0.55));
    p.white.push(box(0.68, 0.16, 0.68, 0, 0.14, 0.1, Math.PI / 4));
  }
  if (n === 7) { // 8: The Resort Pavilion – dobbeltsidig buepaviljong + midtsøyle + bakre hjørnebankere
    p.white.push(box(0.52, 0.44, 1.84, -0.66, 0.28, 0.1), box(0.52, 0.44, 1.84, 0.66, 0.28, 0.1), cylinder(0.13, 0.34, 0, 0.22, -1.15, 14));
    p.accent.push(
      new THREE.CylinderGeometry(0.76, 0.76, 1.84, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0.5, 0.1),
      new THREE.CylinderGeometry(0.72, 0.72, 1.84, 20, 1, true, 0, Math.PI).scale(-1, 1, 1).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0.5, 0.1),
      new THREE.TorusGeometry(0.74, 0.035, 6, 20, Math.PI).translate(0, 0.5, 1.02),
      new THREE.TorusGeometry(0.74, 0.035, 6, 20, Math.PI).translate(0, 0.5, -0.82),
      box(0.52, 0.18, 0.1, -0.74, 0.13, -2.84, Math.PI / 4),
      box(0.52, 0.18, 0.1, 0.74, 0.13, -2.84, -Math.PI / 4),
    );
  }
  if (n === 8) { // 9: Sunset Finale – diamant-splitter + kjørbar midtrampe + bueport
    p.accent.push(box(0.44, 0.2, 0.44, 0, 0.16, 1.25, Math.PI / 4), box(0.56, 0.22, 0.18, -0.66, 0.16, -1.4), box(0.56, 0.22, 0.18, 0.66, 0.16, -1.4));
    visualRamp(p, -0.15, 1.88, 0.5, 0.14, 0.65);
    p.white.push(new THREE.TorusGeometry(0.44, 0.045, 8, 20, Math.PI).translate(0, 0.06, -1.4));
  }
  return parts(finish(p, n));
}

/** Mølla (hull 5): huset over banen med en port tvers gjennom, og vingene som en egen del (wheel) som går rundt om navet. */
export function golfmill() {
  const p = blank();
  lane(p, 5, 2.1, 6.3);
  const body = [new THREE.CylinderGeometry(0.62, 0.92, 1.5, 8).translate(0, 1.55, 0), box(0.5, 0.75, 1.5, -0.66, 0.43, 0), box(0.5, 0.75, 1.5, 0.66, 0.43, 0)];
  const roof = [cone(0.78, 0.02, 0.85, 0, 2.72, 0, 8)];
  const trim = [box(0.26, 0.34, 0.03, 0, 1.6, 0.78), new THREE.TorusGeometry(0.72, 0.03, 6, 8).rotateX(Math.PI / 2).translate(0, 2.3, 0), rod(0.04, [0, 2.35, 0.4], [0, 2.35, 0.92])];
  const wings = [], cloth = [];
  for (let k = 0; k < 4; k++) {
    const turn = (g) => g.rotateZ((k * Math.PI) / 2 + 0.3).translate(0, 2.35, 0.95);
    wings.push(turn(box(0.05, 1.15, 0.03, 0, 0.57, 0)), ...[0.35, 0.6, 0.85, 1.1].map((y) => turn(box(0.3, 0.025, 0.025, 0.13, y, 0))));
    cloth.push(turn(box(0.25, 0.8, 0.008, 0.14, 0.73, -0.004)));
  }
  wings.push(sphere(0.08, 0, 2.35, 0.97));
  const still = parts([...finish(p, 4), { color: '#251a40', geoms: body }, { color: '#ff3eb5', unlit: true, geoms: roof }, { color: '#36f6ff', unlit: true, geoms: trim }]);
  const wheel = parts([{ color: '#36f6ff', unlit: true, geoms: wings }, { color: '#ff3eb5', unlit: true, geoms: cloth }]).map((w) => ({ ...w, wheel: true }));
  return [...still, ...wheel];
}

export const HALLS_B = { conveyor, conveyorgate, balltable, chandelier, parquet, golflane, golfmill };
