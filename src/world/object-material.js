// Materialet for en modelldel med bakt lys (world/object-shader.js): gjenstandene (world/objects.js) og dørbladene
// (world/door-models.js). `shared` er verdenens delte uniformer (lys, blinking, lommelykt, tid).
import * as THREE from 'three';
import { VERT, FRAG } from './object-shader.js';

/**
 * @param part { map, arm, color, alphaTest, unlit, side, vinyl, photo, decal }
 * @param opts { screen: [x0, y0, x1, y1] (sne-støy på skjermen), photo: tekstur i rammen }
 */
export function objectMaterial(part, shared, { screen = null, photo = null } = {}) {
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
