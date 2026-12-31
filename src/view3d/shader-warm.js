// Forhåndskompilering av kjerne-shadere (kikkertens DoF-pass + klippede Noclip-varianter for flater, gjenstander, vann og kritt)
// samt oppvarming av vanlige plasserte lydlooper og romklanger i bakgrunnsworkeren. Kjøres én gang per økt mens lasteskjermen
// eller hovedmenyen vises, og lagres permanent i Electrons GPUCache mellom starter.
import * as THREE from 'three';
import { createSharedUniforms, surfaceMaterial } from '../world/materials.js';
import { objectMaterial } from '../world/object-material.js';
import { WATER_VERT, WATER_FRAG } from '../world/water/shader.js';
import { withFlash } from '../world/flashlight.js';
import { clipObject } from '../world/clip.js';
import { warmSpace } from '../audio/space.js';
import { warmSpeech } from '../audio/speech.js';
import { RIPPLES } from '../world/ripples.js';
import { HULL_BINS, HULL_SHAPE } from '../world/sea-boat.js';
import { METAL_LAMPS } from '../world/metal.js';
import { warmSkyline } from '../world/skyline.js';
import { compileFor } from './compile.js';
import { warmCity } from './city-warm.js';

const COMMON_PLACED = ['hallwind', 'machinery', 'rain', 'mallmuzak', 'fountain', 'escalator', 'arcade', 'train', 'freezer', 'radio'];
const COMMON_SPEECH = ['come_back_saturday', 'intro_tape', 'ellis', 'phone_june', 'phone_murmur', 'phone_counting', 'radio_914', 'radio_968', 'radio_1012', 'radio_1065'];
const COMMON_REVERBS = [
  { reverb: 0.25, reverbTime: 1.4 }, // vanlige rom (2.6 s, 0.5)
  { reverb: 0.55, reverbTime: 2.0 }, // store flis-/bassengrom (2.8 s, 0.7)
  { reverb: 0.65, reverbTime: 2.6 }, // haller/katedral (3.64 s, 0.7)
];

const warmed = new WeakMap();
const audioWarmed = new WeakSet();
let keptGroup = null;

function dummyTex() {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function tinyGeo(attrs) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  for (const [k, size] of attrs) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(3 * size), size));
  return g;
}

function buildProbeGroup(settings) {
  const detailed = settings?.lighting === 'detailed';
  const waterDetail = settings?.waterDetail === true;
  const group = new THREE.Group();
  const tex = dummyTex();
  const shared = createSharedUniforms([1, 1, 1], [0.1, 0.1, 0.1]);
  const surfGeo = tinyGeo([['aLight', 3], ['aFlick', 4], ['aAo', 1], ['aLmUv', 2]]);
  const objGeo = tinyGeo([['aLight', 3], ['aFlick', 4], ['aGround', 1], ['aBackLight', 3], ['aBackFlick', 4]]);
  const watGeo = tinyGeo([['aLight', 3], ['aFlick', 4], ['aEdge', 1]]);

  // 1. Overflater (farget, treverk, tapet+listverk, todelt vegg+list+sokkel+glans, basseng+kaustikk+glans, speilgulv, eng, metall + evt. lyskart).
  const sharedGloss = {
    ...shared,
    uLamps: { value: tex },
    uLampGrid: { value: new THREE.Vector2(8, 8) },
    uLampHalf: { value: new THREE.Vector2(0.4, 0.4) },
    uLampRound: { value: 0 },
    uLampColor: { value: new THREE.Color(1, 1, 1) },
  };
  const sharedMirror = {
    ...sharedGloss,
    uFloorMirror: { value: tex },
    uFloorMatrix: { value: new THREE.Matrix4() },
    uFloorHeight: { value: 0 },
    uFloorMirrorOn: { value: 0 },
  };
  const dummyMetalLamps = { value: Array.from({ length: METAL_LAMPS }, () => new THREE.Vector4(0, 0, 0, 0)) };
  const baseMats = [
    surfaceMaterial({ color: '#cccccc' }, shared, 4),
    surfaceMaterial({ color: '#a8845a', grain: 'wood' }, shared, 4),
    surfaceMaterial({ tex: 'carpetDamp', size: [2, 2] }, shared, 4),
    surfaceMaterial({ tex: 'wallpaperYellow', size: [2, 2], base: { h: 0.12, color: '#78746c' } }, shared, 4),
    surfaceMaterial({ tex: 'wallpaperYellow', size: [2, 2], map2: { tex: 'tileWallWhite', size: [2, 2], split: 1.2, trim: { h: 0.08, color: '#c8c4b8' }, gloss: { amount: 0.4, grid: 4 } }, base: { h: 0.12, color: '#78746c' } }, sharedGloss, 4),
    surfaceMaterial({ tex: 'poolTiles', size: [2, 2], caustics: true, gloss: { amount: 0.4, grid: 4 } }, sharedGloss, 4),
    surfaceMaterial({ tex: 'tileFloorGrey', size: [2, 2], gloss: { amount: 0.45, grid: 2 } }, sharedGloss, 4),
    surfaceMaterial({ tex: 'tileFloorGrey', size: [2, 2], mirror: true, gloss: { amount: 0.5, grid: 2 } }, sharedMirror, 4),
    surfaceMaterial({ tex: 'meadowGrass', size: [4, 4], meadow: true }, shared, 4),
    surfaceMaterial({ color: '#8a9096', metal: { amount: 0.6, lamps: dummyMetalLamps } }, shared, 4),
  ];
  const mats = [...baseMats];
  if (detailed) {
    for (const base of baseMats.slice(2, 8)) {
      mats.push(new THREE.ShaderMaterial({
        uniforms: { ...base.uniforms, lmA: { value: tex }, lmB: { value: tex }, uLmMix: { value: 1 } },
        defines: { ...base.defines, USE_LIGHTMAP: '' },
        vertexShader: base.vertexShader, fragmentShader: base.fragmentShader, fog: true,
      }));
    }
  }
  for (const m of mats) group.add(new THREE.Mesh(surfGeo, m));

  // 2. 3D-gjenstander (standard, dobbeltsidig, myk vinyl, bilderamme).
  const objMats = [
    objectMaterial({ map: tex, arm: tex, color: new THREE.Color(1, 1, 1) }, shared),
    objectMaterial({ map: tex, arm: null, color: new THREE.Color(1, 1, 1), side: THREE.DoubleSide }, shared),
    objectMaterial({ map: null, arm: null, color: new THREE.Color(1, 1, 1), vinyl: true }, shared),
    objectMaterial({ map: tex, arm: null, color: new THREE.Color(1, 1, 1), photo: true }, shared, { photo: tex }),
  ];
  for (const m of objMats) group.add(new THREE.Mesh(objGeo, m));

  // 3. Vann (uten og med speiling/brytning: USE_RT / USE_DETAIL).
  const watU = Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), shared, {
    tReflection: { value: tex }, tRefraction: { value: tex }, tRefractionDepth: { value: tex },
    uReflectMatrix: { value: new THREE.Matrix4() }, uRefractMatrix: { value: new THREE.Matrix4() }, uRefractWorld: { value: new THREE.Matrix4() },
    uMirror: { value: 1 }, uWave: { value: 0.4 }, uWaveStrength: { value: 1 },
    uTint: { value: new THREE.Color('#3a4a48') }, uAbsorb: { value: new THREE.Vector3(1.2, 0.9, 0.9) }, uSimpleDepth: { value: 1 },
    uRipples: { value: new Float32Array(RIPPLES * 4) }, uSwell: { value: 0 }, uSwellScale: { value: 1 }, uWild: { value: 0 },
    uHull: { value: new THREE.Vector4(0, 0, 0, 1) }, uHullLen: { value: 0 }, uHullY: { value: new THREE.Vector4(0, 0, 1, 1) },
    uHullTilt: { value: new THREE.Vector2(0, 0) }, uHullW: { value: new Float32Array(HULL_SHAPE.LEVELS * (HULL_BINS + 1)) },
    uGlow: { value: new THREE.Color(0, 0, 0) },
  });
  const rtDefines = waterDetail ? { USE_RT: '', USE_DETAIL: '' } : { USE_RT: '' };
  group.add(new THREE.Mesh(watGeo, new THREE.ShaderMaterial({ uniforms: watU, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, fog: true, side: THREE.DoubleSide, transparent: true, depthWrite: false })));
  group.add(new THREE.Mesh(watGeo, new THREE.ShaderMaterial({ uniforms: watU, defines: rtDefines, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, fog: true, side: THREE.DoubleSide })));

  // 4. Krittavle (klippet) og okklusjonsboks.
  const chalkMat = withFlash(new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, depthWrite: false }), [0.92, 0.9, 0.84]);
  group.add(new THREE.Mesh(surfGeo, chalkMat));
  const planes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e6), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e6)];
  clipObject(group, planes);
  return group;
}

/** Forhåndskompilerer DoF (kikkert/fotomodus) og klippede Noclip-kjerne-shadere én gang per økt (uten blokkering). */
export function warmCoreShaders(viewer) {
  if (!viewer?.renderer?.compileAsync) return Promise.resolve();
  if (warmed.has(viewer.renderer)) return warmed.get(viewer.renderer);
  const run = (async () => {
    warmSkyline();
    await viewer.postfx?.warm?.().catch(() => {});
    const prevClip = viewer.renderer.localClippingEnabled;
    viewer.renderer.localClippingEnabled = true;
    try {
      keptGroup ??= buildProbeGroup(viewer.settings);
      await compileFor(viewer, keptGroup).catch(() => {});
      warmCity(viewer); // tar flere sekunder: ventes ikke på
    } finally {
      if (!viewer.explorer?.noclip?.zones?.active) viewer.renderer.localClippingEnabled = prevClip;
    }
  })();
  warmed.set(viewer.renderer, run);
  return run;
}

/** Forhåndssyntetiserer vanlige plasserte lydlooper, romklanger og stemmeklipp stille i bakgrunnen. */
export function warmCommonAudio(audio) {
  if (!audio?.ctx || !audio.eerie || audioWarmed.has(audio)) return;
  audioWarmed.add(audio);
  audio.eerie.preparePlaced(COMMON_PLACED);
  for (const s of COMMON_REVERBS) warmSpace(audio.ctx, s, audio.eerie);
  warmSpeech(audio.ctx, COMMON_SPEECH);
}
