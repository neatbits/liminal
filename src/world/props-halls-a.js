// Gjenstandene i salene under utsiktsnivåene (core/object-catalog-halls.js), første del: stupetårnet, bunnlyset og stigen i
// bassengene, benkeradene og lampen i operasjonssalen, og tribunen og risten i gymsalen. Forsiden mot +z, bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { label, plane, rod } from './props-seam-kit.js';

const STEEL = '#c3cace';
const CONCRETE = '#d9dcd8';

/** Rekkverket rundt en plattform som er åpen foran (+z): stolper, håndlist og en list midt på. */
function platformRail(w, back, front, y) {
  const x = w / 2 - 0.05;
  const run = (h) => [rod(0.022, [-x, y + h, back], [x, y + h, back]), ...[-x, x].map((s) => rod(0.022, [s, y + h, back], [s, y + h, front]))];
  const posts = [];
  for (const s of [-x, x]) for (let z = back; z <= front + 0.01; z += (front - back) / 4) posts.push(rod(0.018, [s, y, z], [s, y + 1, z], 6));
  return [...run(1), ...run(0.55), ...posts];
}

/** Stupetårnet: en betongskive med plattformer på 3, 5 og 7,5 m som stikker fram over vannet, og en stige bak. */
export function divetower() {
  const levels = [[3, 1.5, -0.6, '3'], [5, 2.1, 1.6, '5'], [7.5, 2.6, 3.1, '7.5']]; // høyde, bredde, hvor langt fram, tallet
  const back = -2.6;
  const slabs = levels.map(([y, w, front]) => box(w, 0.22, front - back, 0, y - 0.11, (front + back) / 2));
  const mats = levels.map(([y, w, front]) => box(w - 0.3, 0.012, front - back - 0.2, 0, y + 0.006, (front + back) / 2 + 0.08));
  const rails = levels.flatMap(([y, w, front]) => platformRail(w, back, front - 0.7, y));
  const ladder = [-0.24, 0.24].map((x) => rod(0.022, [x, 0, -3], [x, 8.5, -3]));
  for (let y = 0.3; y < 8.4; y += 0.3) ladder.push(rod(0.014, [-0.24, y, -3], [0.24, y, -3], 6));
  const hoops = [];
  for (let y = 2.4; y < 8.4; y += 0.9) hoops.push(new THREE.TorusGeometry(0.36, 0.012, 5, 14, Math.PI).rotateX(-Math.PI / 2).translate(0, y, -3)); // ryggbøylene
  const signs = levels.map(([y, , front, text]) => ({
    color: '#ffffff', map: label(`dive:${text}`, 0.5, 0.2, '#1f5f8c', [{ text, size: 0.85, y: 0.55, color: '#f4f7f5' }]), geoms: [plane(0.5, 0.2, 0, y - 0.11, front + 0.002)],
  }));
  return parts([
    { color: CONCRETE, geoms: [box(0.5, 7.3, 1.5, 0, 3.65, -1.6), box(1.5, 0.25, 2.4, 0, 0.125, -1.6), ...slabs] },
    { color: '#2f8fa8', geoms: mats },
    { color: STEEL, finish: 'chrome', geoms: [...rails, ...ladder, ...hoops] },
    ...signs,
  ]);
}

/** Lyset i bunnen av det tomme bassenget: et rundt glass i en stålring, som lyser rett opp. */
export function basinlight() {
  const ring = new THREE.TorusGeometry(0.42, 0.03, 8, 28).rotateX(Math.PI / 2).translate(0, 0.012, 0);
  return parts([
    { color: '#b7f7f2', unlit: true, geoms: [cylinder(0.4, 0.02, 0, 0.012, 0, 28)] },
    { color: STEEL, finish: 'steel', geoms: [ring] },
  ]);
}

/** Bassengstigen, 2,8 m ned til bunnen, med buer over kanten bak (-z). */
export function poolladder() {
  const rails = [-0.24, 0.24].flatMap((x) => [
    rod(0.022, [x, 0.15, 0.12], [x, 3.5, 0.12]), rod(0.022, [x, 3.5, 0.12], [x, 3.62, 0], 8), rod(0.022, [x, 3.62, 0], [x, 3.5, -0.2], 8), rod(0.022, [x, 3.5, -0.2], [x, 2.8, -0.22], 8),
  ]);
  const steps = [];
  for (let y = 0.35; y < 2.8; y += 0.32) steps.push(box(0.46, 0.03, 0.09, 0, y, 0.12));
  return parts([{ color: STEEL, finish: 'chrome', geoms: [...rails, ...steps] }]);
}

/** Tilhørerbenken i operasjonssalen: skrå rygg, klappsete og en smal skrivehylle foran. */
export function tierbench() {
  const W = 1.96;
  const rest = box(W, 0.42, 0.035, 0, 0, 0).rotateX(-0.16).translate(0, 0.7, -0.33);
  return parts([
    { color: '#a8713f', geoms: [rest, box(W, 0.04, 0.34, 0, 0.44, -0.13), box(W, 0.035, 0.24, 0, 0.8, 0.29)] },
    { color: '#8a5a32', geoms: [box(W, 0.6, 0.025, 0, 0.48, 0.38), box(W, 0.03, 0.02, 0, 0.83, 0.41)] },
    { color: '#30383a', geoms: [-0.92, 0, 0.92].flatMap((x) => [box(0.04, 0.78, 0.05, x, 0.39, 0.33), box(0.04, 0.5, 0.05, x, 0.25, -0.3), box(0.04, 0.04, 0.66, x, 0.4, 0)]) },
  ]);
}

/** Den store operasjonslampen: en stang fra taket, en arm og et fat med sju linser (en i midten). */
export function theatrelamp() {
  const lenses = [cylinder(0.27, 0.02, 0, 0.05, 0, 24)], rims = [new THREE.TorusGeometry(0.29, 0.025, 6, 24).rotateX(Math.PI / 2).translate(0, 0.055, 0)];
  for (let k = 0; k < 6; k++) {
    const [x, z] = [Math.cos(k * Math.PI / 3) * 0.8, Math.sin(k * Math.PI / 3) * 0.8];
    lenses.push(cylinder(0.27, 0.02, x, 0.05, z, 24));
    rims.push(new THREE.TorusGeometry(0.29, 0.025, 6, 24).rotateX(Math.PI / 2).translate(x, 0.055, z));
  }
  const dome = new THREE.CylinderGeometry(0.45, 1.25, 0.34, 36).translate(0, 0.25, 0);
  return parts([
    { color: '#f6fcff', unlit: true, geoms: lenses },
    { color: '#dfe6e4', finish: 'paint', geoms: [dome, new THREE.TorusGeometry(1.25, 0.05, 8, 40).rotateX(Math.PI / 2).translate(0, 0.09, 0)] },
    { color: STEEL, finish: 'steel', geoms: [...rims, cylinder(0.055, 5.9, 0, 3.45, 0, 12), cylinder(0.2, 0.1, 0, 6.35, 0, 20), cylinder(0.12, 0.3, 0, 0.55, 0, 16), ...[-1, 1].map((s) => rod(0.02, [s * 0.7, 0.4, 0], [0, 0.9, 0]))] },
  ]);
}

/** Tribunen: fem benker i tre, hver bak og over den forrige, på en stålramme. */
export function bleacher() {
  const W = 3.96, planks = [], treads = [], frame = [];
  for (let k = 0; k < 5; k++) {
    const y = 0.45 + k * 0.45, z = 1.45 - k * 0.68;
    planks.push(box(W, 0.045, 0.3, 0, y, z));
    treads.push(box(W, 0.035, 0.34, 0, y - 0.4 + 0.02, z - 0.33 + 0.02), box(W, 0.14, 0.02, 0, y - 0.09, z + 0.12));
    for (const x of [-1.9, -0.65, 0.65, 1.9]) frame.push(box(0.05, y, 0.05, x, y / 2, z));
  }
  for (const x of [-1.9, -0.65, 0.65, 1.9]) frame.push(rod(0.022, [x, 0.08, 1.5], [x, 2.15, -1.4], 6), box(0.05, 0.05, 3, x, 0.04, 0.05));
  return parts([
    { color: '#c08a4c', geoms: planks },
    { color: '#8d6236', geoms: treads },
    { color: '#39424a', geoms: frame },
  ]);
}

/** Den store risten midt i gymsalen: en stålkarm, lameller på tvers og bare mørke under. */
export function gymvent() {
  const S = 2.5, bars = [];
  for (let x = -1.1; x <= 1.11; x += 0.157) bars.push(box(0.05, 0.05, 2.3, x, 0.05, 0));
  return parts([
    { color: '#000000', unlit: true, geoms: [box(2.32, 0.006, 2.32, 0, 0.008, 0)] },
    { color: '#6f7a80', finish: 'steel', geoms: [...bars, ...[-1, 1].flatMap((s) => [box(S, 0.09, 0.12, 0, 0.045, s * 1.2), box(0.12, 0.09, S, s * 1.2, 0.045, 0)]), box(2.3, 0.04, 0.05, 0, 0.045, 0)] },
    { color: '#d9b23c', geoms: [-1, 1].flatMap((s) => [box(2.6, 0.012, 0.05, 0, 0.006, s * 1.275), box(0.05, 0.012, 2.6, s * 1.275, 0.006, 0)]) },
  ]);
}
