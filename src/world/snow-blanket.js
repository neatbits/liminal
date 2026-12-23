// Tykt 3D-puddersnølag i The Whiteout (nivå 96) som spilleren brøyter seg gjennom i sanntid:
// – Høyoppløst 160×160-rutenett (24×24 m, 15 cm oppløsning) som låses til verdensgitteret rundt kameraet (ingen flimmer).
// – Dynamisk brøytekart (uPlow: R = nedtrykt grøft, G = oppsparket snøkant langs sidene) som oppdateres fortløpende mens man går.
// – Ekte 3D-forskyvning i vertex-shaderen (+26 cm pudder, −23 cm fordypning i sporet, +9,5 cm brøytekant) + beregnede 3D-normaler
//   i fragment-shaderen, kjølig blå komprimert skygge i bunnen av sporet og fullt lyskart + lommelykt + tåke.
import * as THREE from 'three';
import { TILE } from '../core/level.js';
import { terrainAt, terrainNormal } from '../core/terrain.js';
import { getTexture } from '../textures/index.js';
import { FLASH_PARS } from './flashlight.js';

const PATCH = 24; // m rundt kameraet
const SEGS = 160; // 15 cm mellom hvert hjørne
const STEP = PATCH / SEGS;
const COVER_RES = 2; // terrengpunkter per meter
const PLOW_W = 384;
const PLOW_H = 256;

const VERT = /* glsl */ `
  uniform vec2 uCam;
  uniform vec2 uMapSize;
  uniform sampler2D uGround;
  uniform sampler2D uLightMap;
  uniform sampler2D uPlow;
  uniform vec3 uTint;
  varying vec2 vWorldXZ;
  varying vec2 vMapUV;
  varying vec3 vLight;
  varying vec3 vWorld;
  varying float vFade;
  varying float vTrench;
  varying float vBerm;
  #include <fog_pars_vertex>
  void main() {
    vec2 snap = floor(uCam / ${STEP.toFixed(4)}) * ${STEP.toFixed(4)};
    vec2 p = snap + position.xz;
    vec2 uv = clamp(p / uMapSize, vec2(0.001), vec2(0.999));
    vec2 g = texture2D(uGround, uv).rg; // r = terrenghøyde, g = snømaske (0 ved kanter/skur)
    float dist = length(p - uCam);
    float fade = (1.0 - smoothstep(${(PATCH * 0.38).toFixed(2)}, ${(PATCH * 0.49).toFixed(2)}, dist)) * g.y;
    vec2 plow = texture2D(uPlow, uv).rg;
    float depth = 0.26 * fade;
    float y = g.x + depth * (1.0 - 0.88 * plow.r) + 0.095 * fade * plow.g;
    vec3 pos = vec3(p.x, y, p.y);
    vWorldXZ = p;
    vMapUV = uv;
    vLight = texture2D(uLightMap, uv).rgb * uTint;
    vWorld = (modelMatrix * vec4(pos, 1.0)).xyz;
    vFade = fade;
    vTrench = plow.r * fade;
    vBerm = plow.g * fade;
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uSnowMap;
  uniform sampler2D uPlow;
  uniform vec2 uMapSize;
  uniform float uBoost;
  varying vec2 vWorldXZ;
  varying vec2 vMapUV;
  varying vec3 vLight;
  varying vec3 vWorld;
  varying float vFade;
  varying float vTrench;
  varying float vBerm;
  ${FLASH_PARS}
  #include <fog_pars_fragment>
  float snowH(vec2 uv) {
    vec2 p = texture2D(uPlow, uv).rg;
    return -0.23 * p.r + 0.095 * p.g;
  }
  void main() {
    if (vFade < 0.02) discard;
    vec2 du = vec2(0.22 / uMapSize.x, 0.0);
    vec2 dv = vec2(0.0, 0.22 / uMapSize.y);
    float hL = snowH(vMapUV - du), hR = snowH(vMapUV + du);
    float hD = snowH(vMapUV - dv), hU = snowH(vMapUV + dv);
    vec3 N = normalize(vec3(hL - hR, 0.44, hD - hU));
    // Retningslys fra den lyse overskyede himmelen og skrått inn i grøfteveggene.
    float shade = 0.78 + 0.24 * max(dot(N, normalize(vec3(0.35, 0.88, -0.30))), 0.0);
    vec3 tex = texture2D(uSnowMap, vWorldXZ / 3.0).rgb;
    // Kjølig, komprimert blåskygge nede i brøytesporet; lys pudderkant på sidene.
    vec3 trenchTint = mix(vec3(1.0), vec3(0.73, 0.81, 0.92), vTrench * 0.85);
    vec3 bermLift = vec3(1.0 + vBerm * 0.08);
    vec3 albedo = tex * trenchTint * bermLift * shade;
    vec3 col = min(albedo * vLight * uBoost + albedo * flashBeam(vWorld), vec3(0.97));
    gl_FragColor = vec4(col, vFade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

function buildMaps(level, field) {
  const { w, h } = level;
  const edge = level.edge ?? 0;
  const [W, H] = [w * COVER_RES, h * COVER_RES];
  const groundData = new Float32Array(W * H * 4);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const [x, z] = [(i + 0.5) / COVER_RES, (j + 0.5) / COVER_RES];
      const [cx, cz] = [Math.min(w - 1, Math.floor(x)), Math.min(h - 1, Math.floor(z))];
      const k = (j * W + i) * 4;
      groundData[k] = terrainAt(level, x, z);
      // Ton ned snølaget mot Noclip-skjøtene og kartkantene så overgangen mot skur/dør er helt jevn.
      const inPlay = level.tiles[cz * w + cx] === TILE.FLOOR;
      const ex = Math.min(x - (edge + 1.2), w - (edge + 1.2) - x);
      const ez = Math.min(z - 1.5, h - 1.5 - z);
      const mask = inPlay ? Math.max(0, Math.min(1, Math.min(ex, ez) / 2.2)) : 0;
      groundData[k + 1] = mask;
      groundData[k + 3] = 1;
    }
  }
  const groundTex = new THREE.DataTexture(groundData, W, H, THREE.RGBAFormat, THREE.FloatType);
  groundTex.minFilter = groundTex.magFilter = THREE.LinearFilter;
  groundTex.needsUpdate = true;

  const lightData = new Float32Array(w * h * 4);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const [px, pz] = [x + 0.5, z + 0.5];
      const n = terrainNormal(level, px, pz);
      const s = field ? field.sample(px, terrainAt(level, px, pz), pz, n[0], n[1], n[2]) : [1, 1, 1];
      const k = (z * w + x) * 4;
      lightData[k] = s[0];
      lightData[k + 1] = s[1];
      lightData[k + 2] = s[2];
      lightData[k + 3] = 1;
    }
  }
  const lightTex = new THREE.DataTexture(lightData, w, h, THREE.RGBAFormat, THREE.FloatType);
  lightTex.minFilter = lightTex.magFilter = THREE.LinearFilter;
  lightTex.needsUpdate = true;

  return { groundTex, lightTex };
}

/** Bygger det tykke 3D-puddersnølaget med sanntids brøyting: { mesh, plow(x, z), update(localPos), dispose() }. */
export function createSnowBlanket(level, field, shared) {
  const { w, h } = level;
  const { groundTex, lightTex } = buildMaps(level, field);
  const plowData = new Uint8Array(PLOW_W * PLOW_H * 4);
  const plowTex = new THREE.DataTexture(plowData, PLOW_W, PLOW_H, THREE.RGBAFormat, THREE.UnsignedByteType);
  plowTex.minFilter = plowTex.magFilter = THREE.LinearFilter;
  plowTex.needsUpdate = true;

  let lastX = -999, lastZ = -999;

  /** Brøyter en myk fordypning i (x, z) med oppsparket snøkant langs sidene. */
  function stamp(x, z, strength = 1, radius = 0.44) {
    if (x < 1 || z < 1 || x > w - 1 || z > h - 1) return;
    const outer = radius * 2.15;
    const tx0 = Math.max(0, Math.floor(((x - outer) / w) * PLOW_W));
    const tx1 = Math.min(PLOW_W - 1, Math.ceil(((x + outer) / w) * PLOW_W));
    const tz0 = Math.max(0, Math.floor(((z - outer) / h) * PLOW_H));
    const tz1 = Math.min(PLOW_H - 1, Math.ceil(((z + outer) / h) * PLOW_H));
    let dirty = false;
    for (let tz = tz0; tz <= tz1; tz++) {
      const wz = ((tz + 0.5) / PLOW_H) * h;
      const dz = wz - z;
      for (let tx = tx0; tx <= tx1; tx++) {
        const wx = ((tx + 0.5) / PLOW_W) * w;
        const r = Math.hypot(wx - x, dz);
        if (r > outer) continue;
        const k = (tz * PLOW_W + tx) * 4;
        const trench = Math.exp(-((r / (radius * 0.72)) ** 2)) * strength;
        const newR = Math.min(255, Math.max(plowData[k], Math.round(trench * 255)));
        if (newR !== plowData[k]) { plowData[k] = newR; dirty = true; }
        // Oppsparket snøkant rett utenfor sporet (trykkes ned igjen hvis man går over den senere).
        const ring = Math.exp(-(((r - radius * 1.32) / (radius * 0.42)) ** 2)) * strength;
        const clear = 1 - (newR / 255);
        const targetG = Math.round(Math.max(plowData[k + 1] * clear, ring * clear * 235));
        if (targetG !== plowData[k + 1]) { plowData[k + 1] = targetG; dirty = true; }
      }
    }
    if (dirty) plowTex.needsUpdate = true;
  }

  // Forhåndsbrøytet, halvt nedsnødd sti langs lyktestolpene mot busskuret.
  const lamps = level.objects.filter((o) => o.id === 'snowlamp').sort((a, b) => a.x - b.x);
  for (let k = 0; k < lamps.length - 1; k++) {
    const [a, b] = [lamps[k], lamps[k + 1]];
    const az = a.z + (k % 2 ? -2 : 2), bz = b.z + ((k + 1) % 2 ? -2 : 2);
    const steps = Math.max(6, Math.round(Math.hypot(b.x - a.x, bz - az) / 0.45));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      stamp(a.x + (b.x - a.x) * t, az + (bz - az) * t, 0.52, 0.38);
    }
  }

  const geo = new THREE.PlaneGeometry(PATCH, PATCH, SEGS, SEGS);
  geo.rotateX(-Math.PI / 2);
  const uCam = { value: new THREE.Vector2() };
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uCam,
      uMapSize: { value: new THREE.Vector2(w, h) },
      uGround: { value: groundTex },
      uLightMap: { value: lightTex },
      uPlow: { value: plowTex },
      uSnowMap: { value: getTexture('snow') },
      uTint: shared.uTint,
      uBoost: shared.uBoost,
      uFlashPos: shared.uFlashPos,
      uFlashDir: shared.uFlashDir,
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: true,
    fog: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'snowBlanket';
  mesh.frustumCulled = false;

  return {
    mesh,
    plow(x, z) {
      if (Math.hypot(x - lastX, z - lastZ) < 0.08) return;
      // Fyll inn mellomsteg hvis spilleren løper fort, så grøften alltid blir helt sammenhengende.
      const d = Math.hypot(x - lastX, z - lastZ);
      if (lastX > -900 && d > 0.25 && d < 4) {
        const n = Math.ceil(d / 0.2);
        for (let i = 1; i < n; i++) stamp(lastX + ((x - lastX) * i) / n, lastZ + ((z - lastZ) * i) / n, 1, 0.44);
      }
      stamp(x, z, 1, 0.44);
      lastX = x;
      lastZ = z;
    },
    update(localPos) {
      uCam.value.set(localPos.x, localPos.z);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      groundTex.dispose();
      lightTex.dispose();
      plowTex.dispose();
    },
  };
}
