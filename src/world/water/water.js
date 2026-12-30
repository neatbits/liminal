// Vannflaten i 3D. Bruker three.js' Reflector (speiling) og Refractor (lysbrytning) bare
// for kameraoppsett og render targets; selve utseendet kommer fra vår egen shader.
// Alt vann ligger i samme høyde, så én speiling + én brytning dekker alle bassenger.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Refractor } from 'three/addons/objects/Refractor.js';
import { WATER_SURFACE } from '../../core/level.js';
import { WATER_VERT, WATER_FRAG } from './shader.js';
import { RIPPLES } from '../ripples.js';
import { waveStrength } from '../../core/water.js';
import { refractionDepth } from './refraction.js';
import { waterBlocks, waterRect, drawCropped, WaterSight } from './visible.js';
import { HULL_BINS, HULL_SHAPE } from '../sea-boat.js';

const DEFAULTS = { tint: '#3a4a48', absorb: [1.2, 0.9, 0.9], wave: 0.4 };
let rendering = false; // hindrer at to vannflater i samme scene (Pool Day) tegner speil/brytning rekursivt inni hverandre

function toGeometry(data) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
  g.setAttribute('aLight', new THREE.Float32BufferAttribute(data.light, 3));
  g.setAttribute('aFlick', new THREE.Float32BufferAttribute(data.flick, 4));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(data.edge, 1));
  g.setIndex(Array.isArray(data.index) ? data.index : new THREE.BufferAttribute(data.index, 1)); // typet array fra en bakgrunnstråd (world/world-meshes.js)
  g.computeBoundingSphere();
  return g;
}

/**
 * @param data  resultatet av buildWaterData
 * @param shared felles uniforms (uFlick, uFlickColor, uTime, uBoost)
 * @param detail detaljert vann: speil- og brytningsbildet i full oppløsning, og flere småbølger
 * @returns {{ mesh, setSize(w,h), setMirror(on), setQuality(high), setDetail(on), setWaves(value), setRipples(values), dispose() } | null}
 */
export function createWater(data, theme, shared, { quality = true, detail = false, waves = 1 } = {}) {
  if (!data.vertexCount) return null;
  const params = { ...DEFAULTS, ...theme.water };
  const geometry = toGeometry(data);
  const uniforms = Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), shared, {
    tReflection: { value: null },
    tRefraction: { value: null },
    uReflectMatrix: { value: new THREE.Matrix4() },
    uRefractMatrix: { value: new THREE.Matrix4() },
    uMirror: { value: 1 },
    uWave: { value: params.wave },
    uWaveStrength: { value: waveStrength(waves) },
    uTint: { value: new THREE.Color(params.tint) },
    uAbsorb: { value: new THREE.Vector3(...params.absorb) },
    // Enkel modus har ingen dybdetekstur: bruk én tynn vannhinne over hele bassenget.
    uSimpleDepth: { value: data.depth.reduce((min, depth) => Math.min(min, depth), Infinity) },
    uRipples: { value: new Float32Array(RIPPLES * 4) },
    uSwell: { value: 0 }, // dønningene (world/swell.js), meter
    uSwellScale: { value: 1 }, // og hvor lange (havet: SWELL.SEA.SCALE)
    uWild: { value: 0 }, // kryssbølger (Wildness, 0..1)
    uHull: { value: new THREE.Vector4(0, 0, 0, 1) }, // båten på havet: vannet i skroget klippes (setHull)
    uHullLen: { value: 0 },
    uHullY: { value: new THREE.Vector4(0, 0, 1, 1) },
    uHullTilt: { value: new THREE.Vector2(0, 0) },
    uHullW: { value: new Float32Array(HULL_SHAPE.LEVELS * (HULL_BINS + 1)) },
    uGlow: { value: new THREE.Color(0, 0, 0) }, // lys under vann (lineær farge), 0 = av
  });
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, fog: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'water';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = WATER_SURFACE;
  mesh.renderOrder = 2;
  // Havet utenfor kartet (world/sea.js seaRing): samme stoff, speiling og brytning, men uklippet og bare der man står – som bakken
  // utenfor landskapet (groundFar, world/build.js og view3d/zone-clip.js).
  const far = data.ring?.vertexCount ? new THREE.Mesh(toGeometry(data.ring), new THREE.ShaderMaterial({ uniforms, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, fog: true, side: THREE.DoubleSide })) : null;
  if (far) {
    Object.assign(far, { name: 'groundFar', renderOrder: 2 });
    far.userData.noClip = true;
    far.rotation.x = -Math.PI / 2;
    far.position.y = WATER_SURFACE;
  }
  // Og bunnen under det (uklippet, som ringen): ellers så vannet rett utenfor skjøtene, der områdets egen bunn er klippet bort, rett
  // gjennom til den lyse disen – en lys stripe langs kaien.
  const bed = far ? new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: data.ring.bed.color })) : null;
  if (bed) {
    const [x0, z0, x1, z1] = data.ring.bed.rect;
    Object.assign(bed, { name: 'groundFar' });
    bed.userData.noClip = true;
    bed.rotation.x = -Math.PI / 2;
    bed.scale.set(x1 - x0, z1 - z0, 1);
    bed.position.set((x0 + x1) / 2, data.ring.bed.y, (z0 + z1) / 2);
  }
  const materials = far ? [material, far.material] : [material];

  const rtOptions = { textureWidth: 512, textureHeight: 512, clipBias: 0.002, multisample: 0 };
  const reflector = new Reflector(geometry, rtOptions);
  const refractor = new Refractor(geometry, rtOptions);
  const depth = refractionDepth(refractor);
  Object.assign(uniforms, depth.uniforms);
  reflector.matrixAutoUpdate = refractor.matrixAutoUpdate = false;
  uniforms.tReflection.value = reflector.getRenderTarget().texture;
  uniforms.tRefraction.value = refractor.getRenderTarget().texture;
  uniforms.uReflectMatrix.value = reflector.material.uniforms.textureMatrix.value;
  uniforms.uRefractMatrix.value = refractor.material.uniforms.textureMatrix.value;

  let mirror = true;
  let high = quality;
  let fine = detail;
  let under = false;
  let size = [512, 512];
  // Bare der det er vann i bildet, og bare når det synes (world/water/visible.js). Havet går ut til horisonten: hele bildet.
  const blocks = far ? null : waterBlocks(data.pos);
  const sight = blocks ? new WaterSight(blocks) : null;
  if (sight) mesh.add(sight.mesh);

  // Før vannet tegnes: tegn speil- og brytningsbildet (med vannet selv skjult). Under vann eller inne i et annet vannpass hoppes det over.
  mesh.onBeforeRender = (renderer, scene, camera) => {
    if (!high || rendering || camera.position.y < mesh.matrixWorld.elements[13] || (sight && !sight.visible(camera))) return;
    const rect = blocks ? waterRect(blocks, mesh.matrixWorld, camera, uniforms.uSwell.value * 2) : [0, 0, 1, 1];
    if (!rect) return;
    rendering = true;
    const farShown = far?.visible;
    mesh.visible = false;
    if (far) far.visible = false;
    try {
      reflector.matrixWorld.copy(mesh.matrixWorld);
      refractor.matrixWorld.copy(mesh.matrixWorld);
      if (mirror) drawCropped(scene, reflector.getRenderTarget(), rect, true, () => reflector.onBeforeRender(renderer, scene, camera));
      drawCropped(scene, refractor.getRenderTarget(), rect, false, () => refractor.onBeforeRender(renderer, scene, camera));
      depth.update();
    } finally {
      mesh.visible = true;
      if (far) far.visible = farShown;
      rendering = false;
    }
  };

  const applyQuality = () => {
    for (const m of materials) {
      if (high) m.defines.USE_RT = '';
      else delete m.defines.USE_RT;
      if (fine) m.defines.USE_DETAIL = '';
      else delete m.defines.USE_DETAIL;
      m.transparent = !high || under;
      m.depthWrite = high && !under;
      m.needsUpdate = true;
    }
    if (sight) sight.mesh.visible = high;
  };
  applyQuality();

  return {
    mesh,
    far, // havet utenfor kartet, eller null
    bed, // og bunnen under det
    /** Hovedkameraet: det er derfra vannet kan være skjult bak vegger. */
    watch(camera) {
      sight?.watch(camera);
    },
    /** Skjermstørrelsen i piksler: speil-/brytningsbildet er halvparten (hele med detaljert vann). */
    setSize(w, h) {
      size = [w, h];
      const f = fine ? 1 : 0.5;
      const tw = Math.max(64, Math.round(w * f));
      const th = Math.max(64, Math.round(h * f));
      const rRt = reflector.getRenderTarget();
      const fRt = refractor.getRenderTarget();
      if (rRt.width !== tw || rRt.height !== th) rRt.setSize(tw, th);
      if (fRt.width !== tw || fRt.height !== th) fRt.setSize(tw, th);
    },
    /** Speiling av/på (av i oversikten, der taket ellers ville speilet seg i bassenget). */
    setMirror(on) {
      mirror = on;
      uniforms.uMirror.value = on ? 1 : 0;
    },
    setQuality(on) {
      if (on === high) return;
      high = on;
      applyQuality();
    },
    setDetail(on) {
      if (on === fine) return;
      fine = on;
      applyQuality();
      this.setSize(...size);
    },
    /** Bølgestyrke uten ombygging av verdenen eller rekompilering av shaderen. */
    setWaves(value) {
      uniforms.uWaveStrength.value = waveStrength(value);
    },
    /** Dønningene: amplituden i meter (world/swell.js; 0 = flatt) og hvor mange ganger lengre de er. Pool Day: kontrollbordet ved bassenget. */
    setSwell(amp, scale = 1, wild = 0) {
      uniforms.uSwell.value = amp;
      uniforms.uSwellScale.value = scale;
      uniforms.uWild.value = wild;
    },
    /**
     * Båten på havet (world/sea-world.js): midten (x, z i verden), retningen, formen rundt vannlinjen (world/sea-boat.js hullShape), kjølen
     * (y i verden) og stampingen og rullingen.
     */
    setHull(x, z, yaw, { half, y0, dy, widths }, keel, pitch, roll) {
      uniforms.uHull.value.set(x, z, Math.sin(yaw), Math.cos(yaw));
      uniforms.uHullLen.value = half;
      uniforms.uHullY.value.set(keel, y0, dy, HULL_SHAPE.LEVELS);
      uniforms.uHullTilt.value.set(Math.sin(pitch), Math.sin(roll));
      uniforms.uHullW.value.set(widths);
    },
    /** Lys under vann: [r, g, b] lineært (0 = av). Pool Day: kontrollbordet. */
    setGlow(rgb) {
      uniforms.uGlow.value.setRGB(rgb[0], rgb[1], rgb[2]);
    },
    /** Under vann: vannflaten gjøres halvgjennomsiktig sett nedenfra (Snells vindu). */
    setUnderwater(on) {
      const next = Boolean(on);
      if (next === under) return;
      under = next;
      for (const m of materials) {
        m.transparent = !high || under;
        m.depthWrite = high && !under;
      }
    },
    /** Ringene i vannet (Ripples.values()). */
    setRipples(values) {
      uniforms.uRipples.value.set(values);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      sight?.dispose();
      far?.geometry.dispose();
      far?.material.dispose();
      bed?.geometry.dispose();
      bed?.material.dispose();
      reflector.dispose();
      refractor.dispose();
    },
  };
}
