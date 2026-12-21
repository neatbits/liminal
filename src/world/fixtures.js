// Lysarmaturene i taket som instansierte mesher (én per tilstand/blinkegruppe). Lampene som lyser, gløder av seg selv;
// ødelagte armaturer og rammene rundt dem får lyset fra rommet der de sitter (som taket), så de er mørke i mørket.
import * as THREE from 'three';
import { LIGHT } from '../core/level.js';
import { FLICKER_GROUPS } from './lighting.js';
import { withFlash } from './flashlight.js';
import { haloGeometry, haloMaterial } from './lamp-halos.js';

export const DEAD = '#3a3934'; // en slukket armatur i fullt lys
const DIFFUSER = [0.3, 0.3, 0.28]; // det slukkede glasset i lommelyktstrålen (lineært; lysere enn DEAD, som er sett i romlyset)
const FRAME = 0.55; // rammen i forhold til temaets rammefarge
const LUM = [0.2126, 0.7152, 0.0722];

function fixtureGeometry(f) {
  if (f.shape === 'disc') return new THREE.CylinderGeometry(f.size[0] / 2, f.size[0] / 2.4, f.size[1], 20);
  if (f.shape === 'dome') {
    // Takplafond: nedre halvkule, flatet ut til høyden size[1] og sentrert som de andre.
    const g = new THREE.SphereGeometry(f.size[0] / 2, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    g.scale(1, f.size[1] / (f.size[0] / 2), 1);
    g.translate(0, f.size[1] / 2, 0);
    return g;
  }
  return new THREE.BoxGeometry(f.size[0], f.size[1], f.size[2]);
}

function instanced(geometry, material, items, y) {
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, items.length));
  mesh.count = items.length;
  const m = new THREE.Matrix4();
  items.forEach((l, i) => {
    m.makeTranslation(l.x, y(l), l.z);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * Lyset i taket der en ødelagt armatur sitter, som taket rundt får det (world/lighting.js; blinkende lys regnes som
 * halvt på). fill: med oversiktslyset (world/fill.js), som i 3D-oversikten i editoren.
 */
export function deadLight(field, l, fill = false) {
  const s = field.sample(l.x, l.top - 0.02, l.z, 0, -1, 0);
  const flick = (s[3] + s[4] + s[5] + s[6]) * 0.5;
  const light = [0, 1, 2].map((c) => s[c] + flick * field.color[c]);
  if (!fill) return light;
  const amb = field.ambient;
  const dot = (v) => v[0] * LUM[0] + v[1] * LUM[1] + v[2] * LUM[2];
  const missing = Math.min(1, Math.max(0, 1 - dot(light) / (dot(amb) + 0.15)));
  return light.map((v, c) => v + amb[c] * missing);
}

/**
 * @param lights resultatet av collectLights
 * @param field lysfeltet (createLightField) – gir ødelagte armaturer lyset fra rommet
 * @returns {{ group, update(values, power, tint), setBoost(v), dispose() }}
 */
export function buildFixtures(lights, theme, field) {
  const f = theme.fixture;
  const group = new THREE.Group();
  const geometry = fixtureGeometry(f);
  const frameGeo = f.frame ? new THREE.BoxGeometry(f.size[0] + 0.08, 0.02, f.size[2] + 0.08) : null;
  const coneGeo = haloGeometry(f);
  const glow = new THREE.Color(f.color).multiplyScalar(f.glow);
  const dead = new THREE.Color(DEAD);
  const frame = f.frame ? new THREE.Color(f.frame).multiplyScalar(FRAME) : null;
  const tinted = new THREE.Color();
  const tintColor = new THREE.Color();
  const drop = f.drop ?? 0;
  const y = (l) => l.top - f.size[1] / 2 - drop - 0.005;
  const yFrame = (l) => l.top - 0.012 - drop;
  const yHalo = (l) => l.top - f.size[1] - drop - 0.01;
  const disposables = [geometry, frameGeo, coneGeo].filter(Boolean);
  const meshes = []; // de ødelagte, som får lyset per armatur

  /** Én armaturgruppe med rammer og myk lyskjegle. Lommelykten lyser opp både glasset og rammen (world/flashlight.js). */
  const add = (items, lit) => {
    const material = withFlash(new THREE.MeshBasicMaterial({ color: lit ? glow.clone() : dead.clone() }), DIFFUSER);
    const frameMat = frame && withFlash(new THREE.MeshBasicMaterial({ color: frame.clone() }), frame.toArray());
    const haloMat = lit ? haloMaterial(glow) : null;
    disposables.push(material, frameMat, haloMat);
    if (items.length) {
      const parts = [instanced(geometry, material, items, y)];
      if (frame) parts.push(instanced(frameGeo, frameMat, items, yFrame));
      if (haloMat) parts.push(instanced(coneGeo, haloMat, items, yHalo));
      group.add(...parts);
      if (!lit) meshes.push(...parts);
    }
    return { material, frameMat, haloMat };
  };

  const on = add(lights.filter((l) => l.state === LIGHT.ON), true);
  const broken = lights.filter((l) => l.state === LIGHT.BROKEN);
  const off = add(broken, false);
  const flickers = [];
  for (let g = 0; g < FLICKER_GROUPS; g++) {
    flickers.push(add(lights.filter((l) => l.state === LIGHT.FLICKER && l.group === g), true));
  }

  // Lyset i rommet per ødelagt armatur, i gåmodus og med oversiktslyset; byttes i setBoost.
  const color = new THREE.Color();
  const shades = [false, true].map((fill) => broken.map((l) => deadLight(field, l, fill)));
  const shade = (fill) => {
    for (const mesh of meshes) {
      shades[fill ? 1 : 0].forEach((rgb, i) => mesh.setColorAt(i, color.setRGB(rgb[0], rgb[1], rgb[2])));
      mesh.instanceColor.needsUpdate = true;
    }
  };
  shade(false);
  let boost = 1;

  return {
    group,
    /** values: blinkegruppene (0..1), power: strømmen (0..1, under strømbrudd), tint: lysfargen ([r, g, b]). */
    update(values, power = 1, tint = [1, 1, 1]) {
      tintColor.setRGB(tint[0], tint[1], tint[2]);
      tinted.copy(glow).multiply(tintColor);
      on.material.color.copy(tinted).multiplyScalar(power);
      on.haloMat?.uniforms.uColor.value.copy(tinted).multiplyScalar(power);
      on.frameMat?.color.copy(frame).multiply(tintColor).multiplyScalar(power);
      // Ødelagte armaturer er som flatene rundt: lyset fra rommet × strømmen (uBoost) × lysfargen (uTint).
      off.material.color.copy(dead).multiply(tintColor).multiplyScalar(boost * power);
      off.frameMat?.color.copy(frame).multiply(tintColor).multiplyScalar(boost * power);
      for (let g = 0; g < FLICKER_GROUPS; g++) {
        // Akkurat 0 (taklyset slått av i Pool Day, view3d/pool-controls.js): slukket glass. Blafringen går aldri helt ned dit.
        const fg = (values[g] > 0 ? 0.04 + 0.96 * values[g] : 0.006) * power;
        flickers[g].material.color.copy(tinted).multiplyScalar(fg);
        flickers[g].haloMat?.uniforms.uColor.value.copy(tinted).multiplyScalar(values[g] * power);
        flickers[g].frameMat?.color.copy(frame).multiply(tintColor).multiplyScalar((0.25 + 0.75 * values[g]) * power);
      }
    },
    /** Som world.setBoost: over 1 er oversikten, der omgivelseslyset legges tilbake (world/fill.js). */
    setBoost(v) {
      if ((v > 1) !== (boost > 1)) shade(v > 1);
      boost = v;
    },
    dispose() {
      for (const d of disposables) d?.dispose();
    },
  };
}
