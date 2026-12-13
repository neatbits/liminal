// Svevende luftpartikler per 3D-rom (støvkorn i lysstråler, svak damp i basseng/oversvømte rom, pollen i drivhus):
// én lett THREE.Points-batch per verden, animert helt på GPU via shared.uTime og dempet med shared.uBoost ved strømbrudd.
import * as THREE from 'three';
import { TILE } from '../core/level.js';
import { ceilingAt, floorAt } from '../core/heights.js';
import { mulberry32 } from '../core/rng.js';

const PRESETS = {
  mist: { count: 140, color: [0.80, 0.94, 0.96], size: 28, alpha: 0.16, vy: 0.10, sway: 0.22 },
  pollen: { count: 160, color: [0.96, 0.95, 0.72], size: 14, alpha: 0.34, vy: -0.03, sway: 0.28 },
  projector: { count: 160, color: [1.00, 0.93, 0.78], size: 12, alpha: 0.36, vy: -0.02, sway: 0.18 },
  grit: { count: 120, color: [0.78, 0.80, 0.82], size: 11, alpha: 0.22, vy: -0.03, sway: 0.16 },
  dust: { count: 110, color: [0.96, 0.92, 0.80], size: 10, alpha: 0.20, vy: -0.02, sway: 0.15 },
};

/** Velger partikkeltype for rommet (ren funksjon, null utendørs eller i tomme rom). */
export function airParticleSpec(level, theme) {
  if (!level || theme?.outdoor) return null;
  const id = level.theme;
  if (id === 'pool' || id === 'cistern' || level.floodWater) return { kind: 'mist', ...PRESETS.mist };
  if (id === 'conservatory') return { kind: 'pollen', ...PRESETS.pollen };
  if (id === 'cinema') return { kind: 'projector', ...PRESETS.projector };
  if (id === 'subway' || id === 'basement' || id === 'parking' || id === 'brutalist') return { kind: 'grit', ...PRESETS.grit };
  return { kind: 'dust', ...PRESETS.dust };
}

/** Samler gyldige gulv-/vannruter for jevn fordeling av partiklene i rommet. */
export function sampleAirCells(level, count, seed = 0x51a7) {
  const open = [];
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = 1; x < level.w - 1; x++) {
      const tile = level.tiles[z * level.w + x];
      if (tile === TILE.FLOOR || tile === TILE.WATER) open.push([x, z]);
    }
  }
  if (!open.length) return [];
  const rand = mulberry32(seed ^ (level.w * 73856093) ^ (level.h * 19349663));
  const n = Math.min(count, Math.max(24, Math.floor(open.length * 0.45)));
  const out = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = open[Math.floor(rand() * open.length)];
    const y0 = floorAt(level, x, z) + 0.35;
    const y1 = Math.max(y0 + 0.6, ceilingAt(level, x, z) - 0.35);
    out.push({
      x: x + rand(),
      y: y0 + rand() * (y1 - y0),
      z: z + rand(),
      y0,
      span: y1 - y0,
      phase: rand() * Math.PI * 2,
      scale: 0.65 + rand() * 0.7,
    });
  }
  return out;
}

const VERT = `
  uniform float uTime;
  uniform float uSize;
  uniform float uVy;
  uniform float uSway;
  attribute vec4 aMeta; // y0, span, phase, scale
  varying float vFade;
  void main() {
    float t = uTime;
    float ph = aMeta.z;
    vec3 p = position;
    float yRel = mod(p.y - aMeta.x + uVy * t + aMeta.y * 4.0, max(0.5, aMeta.y));
    p.y = aMeta.x + yRel;
    p.x += sin(t * 0.45 + ph) * uSway;
    p.z += cos(t * 0.38 + ph * 1.3) * uSway;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); // navnet: klippingen i Noclip (world/clip.js) trenger det
    float dist = max(1.0, -mvPosition.z);
    vFade = smoothstep(26.0, 5.0, dist) * smoothstep(0.4, 1.6, dist) * sin(3.14159 * (yRel / max(0.5, aMeta.y)));
    gl_PointSize = clamp((uSize * aMeta.w) / dist, 1.5, 26.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAG = `
  uniform vec3 uColor;
  uniform float uAlpha;
  uniform float uBoost;
  varying float vFade;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = dot(d, d);
    if (r > 0.25) discard;
    float soft = exp(-r * 14.0);
    float a = soft * uAlpha * vFade * clamp(uBoost, 0.08, 1.0);
    if (a < 0.008) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

/** Bygger svevende partikler for et 3D-rom (world/build.js). */
export function createAirParticles(level, theme, shared) {
  const spec = airParticleSpec(level, theme);
  if (!spec) return { mesh: null, dispose() {} };
  const pts = sampleAirCells(level, spec.count);
  if (!pts.length) return { mesh: null, dispose() {} };

  const pos = new Float32Array(pts.length * 3);
  const meta = new Float32Array(pts.length * 4);
  pts.forEach((p, i) => {
    pos[i * 3] = p.x;
    pos[i * 3 + 1] = p.y;
    pos[i * 3 + 2] = p.z;
    meta[i * 4] = p.y0;
    meta[i * 4 + 1] = p.span;
    meta[i * 4 + 2] = p.phase;
    meta[i * 4 + 3] = p.scale;
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('aMeta', new THREE.BufferAttribute(meta, 4));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: shared.uTime,
      uBoost: shared.uBoost,
      uColor: { value: new THREE.Color(...spec.color) },
      uSize: { value: spec.size * (typeof devicePixelRatio === 'number' ? Math.min(2, devicePixelRatio) : 1) },
      uAlpha: { value: spec.alpha },
      uVy: { value: spec.vy },
      uSway: { value: spec.sway },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Points(geometry, material);
  mesh.name = 'airParticles';
  mesh.frustumCulled = false;
  return {
    mesh,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
