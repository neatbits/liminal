// Materialene for flater med bakt lys; skyggeleggerne ligger i world/surface-shader.js. Vannet ligger i world/water/.
import * as THREE from 'three';
import { getTexture, getRelief } from '../textures/index.js';
import { reliefStrength } from '../textures/relief.js';
import { TILT } from './gloss.js';
import { applyShine } from './shine.js';
import { FLASH } from './flashlight.js';
import { DETAIL, reliefUniforms } from './relief.js';
import { GRIME } from './grime.js';
import { REAL_WATER } from './water/realism.js';
import { ZONE_ENV } from '../view3d/zone-probe.js';
import { WET_FOG } from './wet-fog.js';
import { PROP_BOUNCE } from './object-shader.js';
import { FIRE_COLOR } from './fire-tint.js';
import { meadowPatchTexture } from './meadow-instances.js';
import { VERT, SURFACE_FRAG } from './surface-shader.js';
import { varyDefines } from './surface-vary.js';

/** Uniforms som deles av alle materialer i verdenen (oppdateres én gang per ramme). */
export function createSharedUniforms(flickColor, ambient = [0, 0, 0]) {
  return {
    uAmbient: { value: new THREE.Vector3(...ambient) }, // oversiktslyset (world/fill.js)
    uFill: { value: 0 },
    uFlick: { value: new THREE.Vector4(1, 1, 1, 1) },
    uFlickColor: { value: new THREE.Color().setRGB(...flickColor) },
    uWarm: { value: new THREE.Vector4(0, 0, 0, 0) }, // blinkekanalene med bålets farge (world/fire-tint.js)
    uFireColor: { value: new THREE.Vector3(...FIRE_COLOR) },
    uTime: { value: 0 },
    uBoost: { value: 1 },
    uTint: { value: new THREE.Vector3(1, 1, 1) }, // lysfargen (core/tints.js, world.setTint)
    ...FLASH, // lommelykten, felles for alle etasjene (world/flashlight.js)
    ...DETAIL, // strukturen av/på (world/relief.js)
    ...GRIME, // slitasjen etter stemningen (world/grime.js)
    ...REAL_WATER, // realistisk vann og kaustikk (world/water/realism.js)
    ...ZONE_ENV, // boksprojisert sone-refleksjon (view3d/zone-probe.js)
    ...WET_FOG, // våte vannlinjer, vanndammer og høydetåke (world/wet-fog.js)
    ...PROP_BOUNCE, // gulv-/tak-sprett på 3D-gjenstander (world/object-shader.js)
    uGrimeZone: { value: 0 }, // og verdenens egen (Noclip-områdene, world.setGrime)
  };
}

function baseUniforms(shared) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
  return Object.assign(u, shared);
}

/**
 * @param def { tex, size } fra temaet – eller { color } for en ensfarget flate – pluss
 *            valgfritt map2 ({ tex, size, split, trim }), base ({ h, color }), caustics (bool) og
 *            gloss ({ amount, grid } – blanke fliser, også i map2; krever glansuniformene i shared) og metal ({ amount, lamps }:
 *            blankt metall som speiler heisenes taklys, world/metal.js) og meadow (engen, world/meadow-patches.js)
 */
export function surfaceMaterial(def, shared, anisotropy) {
  const uniforms = baseUniforms(shared);
  const defines = {};
  if (def.color) {
    defines.USE_COLOR = '';
    uniforms.uColor = { value: new THREE.Color(def.color) };
    if (def.grain === 'wood') defines.USE_WOOD_GRAIN = '';
  } else {
    uniforms.map = { value: getTexture(def.tex, anisotropy) };
    uniforms.uTexSize = { value: new THREE.Vector2(...def.size) };
    if (def.triplanar) defines.USE_TRIPLANAR = '';
    if (def.pom) { defines.USE_POM = ''; uniforms.uPom = { value: def.pom }; }
    varyDefines(def.tex, defines, def.gloss?.grid); // brutt gjentakelse og glans på tepper (world/surface-vary.js)
    const relief = reliefUniforms(getRelief(def.tex, anisotropy), reliefStrength(def.tex));
    if (relief) {
      defines.USE_RELIEF = '';
      Object.assign(uniforms, relief);
    }
  }
  if (def.map2) {
    defines.USE_MAP2 = '';
    uniforms.map2 = { value: getTexture(def.map2.tex, anisotropy) };
    uniforms.uTex2Size = { value: new THREE.Vector2(...def.map2.size) };
    uniforms.uSplit = { value: def.map2.split };
    const r2 = reliefUniforms(getRelief(def.map2.tex, anisotropy), reliefStrength(def.map2.tex));
    if (r2) { defines.USE_RELIEF2 = ''; uniforms.relief2 = r2.relief; uniforms.uRelief2 = r2.uRelief; }
    if (def.map2.trim) {
      defines.USE_TRIM = '';
      uniforms.uTrimH = { value: def.map2.trim.h };
      uniforms.uTrimColor = { value: new THREE.Color(def.map2.trim.color) };
    }
  }
  if (def.base) {
    defines.USE_BASE = '';
    uniforms.uBaseH = { value: def.base.h };
    uniforms.uBaseColor = { value: new THREE.Color(def.base.color) };
  }
  if (def.caustics) defines.USE_CAUSTICS = '';
  if (def.meadow && !def.color) { // engen i landskapet: variasjon og blomsterflekker (world/meadow-patches.js)
    defines.USE_MEADOW = '';
    uniforms.uMeadowPatch = { value: meadowPatchTexture() };
  }
  if (def.metal) { // blankt metall i heisene (world/metal.js): uMetalLamps deles av heisens materialer
    defines.USE_METAL = '';
    uniforms.uMetal = { value: def.metal.amount };
    uniforms.uMetalLamps = def.metal.lamps;
  }
  applyShine(def, shared, defines, uniforms); // blanke rør: rekkverkene (world/shine.js)
  const g1 = !def.color && def.gloss;
  const g2 = def.map2?.gloss;
  if ((g1 || g2) && shared.uLamps) {
    defines.USE_GLOSS = '';
    if (def.mirror && shared.uFloorMirror) defines.USE_FLOOR_MIRROR = '';
    // tilt: hvor skjevt hver flis ligger (world/gloss.js TILT); polerte gulv (kjøpesenteret) nesten ikke, ellers hopper speilbildet av
    // lampene fra flis til flis når man går.
    uniforms.uGloss = { value: new THREE.Vector3(g1?.amount ?? 0, g1?.grid ?? 1, g1?.tilt ?? TILT) };
    if (def.map2) uniforms.uGloss2 = { value: new THREE.Vector3(g2?.amount ?? 0, g2?.grid ?? 1, g2?.tilt ?? TILT) };
  }
  return new THREE.ShaderMaterial({ uniforms, defines, vertexShader: VERT, fragmentShader: SURFACE_FRAG, fog: true });
}

export { toGeometry } from './geometry.js'; // MeshData → BufferGeometry
