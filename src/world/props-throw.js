// Kastbare smågjenstander rundt i Noclip og editoren (core/object-catalog-built.js):
// papirball, badeball, snøball, kulebanekule (skeeball), ønskemønt, kastestein og golfball.
// Alle bygges med bunnen i y = 0 og brukes med fysikken i world/softphysics.js og view3d/ball-carry.js.
import * as THREE from 'three';
import { parts, cylinder } from './props-geo.js';

let glossyArm = null;
let matteArm = null;
function armTex(rough, metal = 0) {
  const tex = new THREE.DataTexture(new Uint8Array([255, Math.round(rough * 255), Math.round(metal * 255), 255]), 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}
const glossy = () => (glossyArm ??= armTex(0.28, 0.02));
const matte = () => (matteArm ??= armTex(0.88, 0));

/** Sammenkrøllet kontor-papirball (r ≈ 5,5 cm) med uregelmessige bretter. */
export function paperball() {
  const g = new THREE.IcosahedronGeometry(0.055, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.84 + 0.32 * Math.abs(Math.sin(x * 73 + y * 41 + z * 59));
    p.setXYZ(i, x * n, y * n, z * n);
  }
  g.computeVertexNormals();
  g.translate(0, 0.055, 0);
  return [{ geometry: g, color: new THREE.Color('#f4f1e6'), map: null, arm: matte(), alphaTest: 0, side: THREE.FrontSide }];
}

let beachMap = null;
function beachTexture() {
  if (beachMap) return beachMap;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const stripes = ['#f8fafc', '#e63946', '#f8fafc', '#1d84d8', '#f8fafc', '#f4c430'];
  const w = c.width / stripes.length;
  stripes.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(i * w, 0, w + 1, c.height); });
  // Hvite polknapper øverst og nederst.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, 16);
  ctx.fillRect(0, c.height - 16, c.width, 16);
  beachMap = new THREE.CanvasTexture(c);
  beachMap.colorSpace = THREE.SRGBColorSpace;
  return beachMap;
}

/** Klassisk 6-felts stripete badeball (r = 21 cm) som flyter og spretter på bassengvann. */
export function beachball() {
  const g = new THREE.SphereGeometry(0.21, 20, 14).translate(0, 0.21, 0);
  return [{ geometry: g, color: new THREE.Color('#ffffff'), map: beachTexture(), arm: glossy(), alphaTest: 0, side: THREE.FrontSide }];
}

/** Håndpakket, kritthvit snøball (r = 6 cm) til snøfeltet. */
export function snowball() {
  const g = new THREE.IcosahedronGeometry(0.06, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.93 + 0.14 * Math.sin(x * 61 + y * 37) * Math.cos(z * 53);
    p.setXYZ(i, x * n, y * n, z * n);
  }
  g.computeVertexNormals();
  g.translate(0, 0.06, 0);
  return [{ geometry: g, color: new THREE.Color('#f7fbff'), map: null, arm: matte(), alphaTest: 0, side: THREE.FrontSide }];
}

const ARC_COLORS = ['#b9352c', '#d88c28', '#2c7ea8'];
/** Blank kulebanekule (skeeball, r = 5,5 cm) i tre klassiske arkadefarger. */
export function arcball(key) {
  const v = Number(key.split(':')[1]) || 0;
  const g = new THREE.SphereGeometry(0.055, 16, 12).translate(0, 0.055, 0);
  return [{ geometry: g, color: new THREE.Color(ARC_COLORS[v % ARC_COLORS.length]), map: null, arm: glossy(), alphaTest: 0, side: THREE.FrontSide }];
}

/** Blank ønskemønt i messing til fontenen i glassgården (Atrium). */
export function coin() {
  return parts([
    { color: '#e2bc58', finish: 'brass', geoms: [cylinder(0.044, 0.01, 0, 0.005, 0, 18), new THREE.TorusGeometry(0.041, 0.004, 6, 18).rotateX(Math.PI / 2).translate(0, 0.008, 0)] },
  ]);
}

/** Flat, glatt kastestein til havet og cisternen. */
export function pebble() {
  const g = new THREE.IcosahedronGeometry(0.054, 2);
  g.scale(1.12, 0.42, 0.92);
  g.computeVertexNormals();
  g.translate(0, 0.023, 0);
  return [{ geometry: g, color: new THREE.Color('#7f878e'), map: null, arm: matte(), alphaTest: 0, side: THREE.FrontSide }];
}

/** UV-glødende neon-golfball (r = 4,5 cm) som lyser klart opp i 80-talls blacklight-minigolfen. */
export function golfball() {
  return parts([{ color: '#e6ff6e', unlit: true, geoms: [new THREE.IcosahedronGeometry(0.045, 2).translate(0, 0.045, 0)] }]);
}

export const THROW_BUILDERS = { paperball, beachball, snowball, arcball, coin, pebble, golfball };
