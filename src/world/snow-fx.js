// Puddersnø-effekter i The Whiteout (gen/whiteout.js, nivå 96):
// 1. Ekte fotspor i snøen (InstancedMesh ringbuffer) – nedtrykt blålig skyggegrop med myk lys pudderkant rundt,
//    vippet etter terrenghelningen (terrainNormal) og annenhver venstre/høyre fot, pluss et svakt gammelt spor fra lyktene mot busskuret.
// 2. Fallende og drivende snøfnugg rundt kameraet (én GPU-animert THREE.Points-batch som ruller sømløst rundt spilleren).
import * as THREE from 'three';
import { terrainAt, terrainNormal } from '../core/terrain.js';
import { mulberry32 } from '../core/rng.js';
import { createSnowBlanket } from './snow-blanket.js';

const MAX_PRINTS = 240;
const FLAKE_COUNT = 1400;
const BOX_W = 24;
const BOX_H = 10;

/** Prosedyrell støvelavtrykk-tekstur: myk lys pudderkant rundt en kjølig, komprimert blågrå grop med hæl og såle. */
function footprintTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  // Lys, oppsparket pudderkant rundt hele sporet.
  const rim = g.createRadialGradient(32, 64, 16, 32, 64, 31);
  rim.addColorStop(0, 'rgba(255,255,255,0)');
  rim.addColorStop(0.62, 'rgba(252,254,255,0.42)');
  rim.addColorStop(1, 'rgba(252,254,255,0)');
  g.save();
  g.scale(0.82, 1.55);
  g.translate(7, -14);
  g.fillStyle = rim;
  g.beginPath();
  g.arc(32, 54, 30, 0, Math.PI * 2);
  g.fill();
  g.restore();
  // Kjølig blålig skygge i forfot + hæl (støvelens nedtrykk i pudderet).
  const indent = (cx, cy, rx, ry, a) => {
    const gr = g.createRadialGradient(cx, cy - ry * 0.12, 2, cx, cy, Math.max(rx, ry));
    gr.addColorStop(0, `rgba(118,142,172,${a})`);
    gr.addColorStop(0.7, `rgba(148,170,196,${a * 0.72})`);
    gr.addColorStop(1, 'rgba(180,198,218,0)');
    g.save();
    g.translate(cx, cy);
    g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  indent(32, 42, 17, 29, 0.84); // forfot
  indent(32, 92, 14, 18, 0.78); // hæl
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SNOW_VERT = /* glsl */ `
  uniform vec3 uCam;
  uniform float uTime;
  attribute vec4 aSeed; // x, y, z i boksen [0..1], w = størrelse/hastighet
  varying float vAlpha;
  void main() {
    float speed = 0.85 + 0.75 * aSeed.w;
    float wx = aSeed.x * ${BOX_W.toFixed(1)} + uTime * (1.1 + 0.5 * aSeed.w) + sin(uTime * 1.3 + aSeed.z * 19.0) * 0.45;
    float wy = aSeed.y * ${BOX_H.toFixed(1)} - uTime * speed;
    float wz = aSeed.z * ${BOX_W.toFixed(1)} + uTime * 0.35 + cos(uTime * 1.1 + aSeed.x * 17.0) * 0.45;
    vec3 rel = vec3(
      mod(wx - uCam.x, ${BOX_W.toFixed(1)}) - ${(BOX_W / 2).toFixed(1)},
      mod(wy - uCam.y, ${BOX_H.toFixed(1)}) - ${(BOX_H / 2).toFixed(1)},
      mod(wz - uCam.z, ${BOX_W.toFixed(1)}) - ${(BOX_W / 2).toFixed(1)}
    );
    vec3 worldPos = uCam + rel;
    vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
    float dist = max(0.8, -mvPosition.z);
    vAlpha = smoothstep(13.0, 2.5, dist) * smoothstep(0.35, 1.1, dist) * (0.45 + 0.45 * aSeed.w);
    gl_PointSize = clamp((16.0 + 20.0 * aSeed.w) / dist, 1.8, 12.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SNOW_FRAG = /* glsl */ `
  uniform float uBoost;
  varying float vAlpha;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = dot(d, d);
    if (r > 0.25) discard;
    float soft = exp(-r * 13.0);
    gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) * clamp(uBoost, 0.45, 1.0), soft * vAlpha * 0.82);
  }
`;

/** Bygger tykt 3D-puddersnølag med brøyting + fotspor + snøfall for snøfeltet (world/build.js). */
export function createSnowFx(level, field, shared) {
  if (level.theme !== 'whiteout' || typeof document === 'undefined') return null;
  const group = new THREE.Group();
  group.name = 'snowFx';

  const blanket = createSnowBlanket(level, field, shared);
  group.add(blanket.mesh);

  // 1. Fotspor i snøen (InstancedMesh ringbuffer)
  const printGeo = new THREE.PlaneGeometry(0.26, 0.44);
  printGeo.rotateX(-Math.PI / 2);
  const printTex = footprintTexture();
  const printMat = new THREE.MeshBasicMaterial({
    map: printTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    fog: true,
  });
  const prints = new THREE.InstancedMesh(printGeo, printMat, MAX_PRINTS);
  prints.frustumCulled = false;
  prints.renderOrder = 1;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX_PRINTS; i++) prints.setMatrixAt(i, zero);
  prints.instanceMatrix.needsUpdate = true;
  group.add(prints);

  // 2. Fallende og drivende snøfnugg rundt kameraet
  const rand = mulberry32(0x5a0f);
  const seeds = new Float32Array(FLAKE_COUNT * 4);
  const dummyPos = new Float32Array(FLAKE_COUNT * 3);
  for (let i = 0; i < FLAKE_COUNT; i++) {
    seeds[i * 4] = rand();
    seeds[i * 4 + 1] = rand();
    seeds[i * 4 + 2] = rand();
    seeds[i * 4 + 3] = rand();
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
  snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const uCam = { value: new THREE.Vector3() };
  const snowMat = new THREE.ShaderMaterial({
    uniforms: { uCam, uTime: shared.uTime, uBoost: shared.uBoost },
    vertexShader: SNOW_VERT,
    fragmentShader: SNOW_FRAG,
    transparent: true,
    depthWrite: false,
  });
  const flakes = new THREE.Points(snowGeo, snowMat);
  flakes.frustumCulled = false;
  flakes.renderOrder = 3;
  group.add(flakes);

  // Hjelpeobjekter for å sette ned fotspor vippet etter snøhellingen.
  let next = 0, side = 1;
  const up = new THREE.Vector3(0, 1, 0);
  const nVec = new THREE.Vector3();
  const qSlope = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();

  function stamp(x, z, yaw, scale = 1) {
    if (x < 1 || z < 1 || x > level.w - 1 || z > level.h - 1) return;
    const lat = side * 0.14;
    side = -side;
    const fx = x + Math.cos(yaw) * lat;
    const fz = z - Math.sin(yaw) * lat;
    const y = terrainAt(level, fx, fz) + 0.042; // bunnen av det nedtrykte brøytesporet
    const n = terrainNormal(level, fx, fz);
    nVec.set(n[0], n[1], n[2]).normalize();
    qSlope.setFromUnitVectors(up, nVec);
    qYaw.setFromAxisAngle(up, yaw + (rand() - 0.5) * 0.08);
    qSlope.multiply(qYaw);
    pos.set(fx, y, fz);
    sc.set(side < 0 ? scale : -scale, scale, scale);
    m.compose(pos, qSlope, sc);
    prints.setMatrixAt(next, m);
    prints.instanceMatrix.needsUpdate = true;
    next = (next + 1) % MAX_PRINTS;
  }

  // Et gammelt, delvis nedsnødd fotspor fra startområdet langs lyktene mot busskuret.
  const lamps = level.objects.filter((o) => o.id === 'snowlamp').sort((a, b) => a.x - b.x);
  if (lamps.length >= 2) {
    for (let k = 0; k < lamps.length - 1; k++) {
      const [a, b] = [lamps[k], lamps[k + 1]];
      const az = a.z + (k % 2 ? -2 : 2), bz = b.z + ((k + 1) % 2 ? -2 : 2);
      const dist = Math.hypot(b.x - a.x, bz - az);
      const steps = Math.max(4, Math.round(dist / 1.15));
      const yaw = Math.atan2(-(b.x - a.x), -(bz - az));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        stamp(a.x + (b.x - a.x) * t + (rand() - 0.5) * 0.18, az + (bz - az) * t + (rand() - 0.5) * 0.18, yaw, 0.85);
      }
    }
  }

  const local = new THREE.Vector3();
  let shown = false;
  return {
    group,
    plow(x, z) {
      blanket.plow(x, z);
    },
    step(x, z, yaw) {
      blanket.plow(x, z);
      stamp(x, z, yaw, 1);
    },
    setVisible(on) {
      shown = on;
      group.visible = on;
    },
    update(camera) {
      if (!shown || !camera || !group.parent) return;
      camera.getWorldPosition(local);
      group.parent.worldToLocal(local);
      uCam.value.copy(local);
      blanket.update(local);
    },
    dispose() {
      blanket.dispose();
      printGeo.dispose();
      printTex.dispose();
      printMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
    },
  };
}
