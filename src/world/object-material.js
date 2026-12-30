// Materialet for en modelldel med bakt lys (world/object-shader.js): gjenstandene (world/objects.js) og dørbladene
// (world/door-models.js). `shared` er verdenens delte uniformer (lys, blinking, lommelykt, tid).
import * as THREE from 'three';
import { VERT, FRAG } from './object-shader.js';
import { FLASH_PARS } from './flashlight.js';

const UV_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const UV_FRAG = /* glsl */ `
uniform sampler2D map;
varying vec2 vUv;
varying vec3 vWorld;
${FLASH_PARS}
void main() {
  vec4 tex = texture2D(map, vUv);
  if (tex.a < 0.08) discard;
  // Usynlig i vanlig dagslys og varm lommelykt; lyser sterkt opp bare når UV-filteret (uFlashCol.b > 0.95) treffer veggen!
  float uvOn = smoothstep(0.92, 1.05, uFlashCol.b);
  float hit = clamp(length(flashBeam(vWorld)) * 1.45, 0.0, 1.0) * uvOn;
  if (hit < 0.02) discard;
  gl_FragColor = vec4(tex.rgb * (1.35 * hit), tex.a * hit);
}`;

/**
 * @param part { map, arm, color, alphaTest, unlit, side, vinyl, photo, decal, uvReactive }
 * @param opts { screen: [x0, y0, x1, y1] (sne-støy på skjermen), photo: tekstur i rammen }
 */
export function objectMaterial(part, shared, { screen = null, photo = null } = {}) {
  if (part.uvReactive) {
    return new THREE.ShaderMaterial({
      uniforms: Object.assign({}, shared, { map: { value: part.map } }),
      vertexShader: UV_VERT, fragmentShader: UV_FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
  }
  const uniforms = Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), shared, {
    map: { value: part.map },
    arm: { value: part.arm },
    uColor: { value: part.color },
    uHasMap: { value: part.map ? 1 : 0 },
    uHasArm: { value: part.arm ? 1 : 0 },
    uAlphaTest: { value: part.alphaTest ?? 0 },
    uUnlit: { value: part.unlit ? 1 : 0 },
    uScreen: { value: new THREE.Vector4(...(screen ?? [0, 0, 0, 0])) },
    uFeed: { value: null },
    uFeedOn: { value: 0 },
    uPhoto: { value: part.photo ? photo : null },
    uPhotoOn: { value: part.photo && photo ? 1 : 0 },
    uTexAlpha: { value: part.texAlpha ? 1 : 0 },
  });
  const defines = { ...(part.vinyl ? { SOFT_VINYL: 1 } : {}), ...(part.photo ? { PHOTO: 1 } : {}) };
  return new THREE.ShaderMaterial({ uniforms, defines,
    vertexShader: VERT, fragmentShader: FRAG, fog: true, side: part.side ?? THREE.FrontSide,
    ...(part.texAlpha ? { transparent: true } : {}),
    // Kritt og annet som ligger flatt på en flate (props-story.js decal): foran den, ikke i samme plan.
    ...(part.decal ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 } : {}) });
}
