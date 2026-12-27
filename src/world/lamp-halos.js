// Myke lyskjegler / glorier rundt tente takarmaturer innendørs (world/fixtures.js):
// én instansiert kjegle-mesh per armaturgruppe med kantmykning mot synsvinkelen (ingen skarpe kanter)
// og adaptiv styrke etter tåke/stemning (view3d/look.js). Null kostnad når uHaloOn = 0.
import * as THREE from 'three';

/** Globale brytere for lampeglorier (settes i view3d/look.js). */
export const LAMP_HALOS = {
  uHaloOn: { value: 1 },
  uHaloFog: { value: 0.45 }, // sterkere i tåkete/mørke rom, subtil i lyse rom
};

const VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWPos;
  varying vec3 vWNorm;
  void main() {
    vUv = uv;
    vec4 wp = vec4(position, 1.0);
    #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
    #endif
    wp = modelMatrix * wp;
    vWPos = wp.xyz;
    vec3 n = normal;
    #ifdef USE_INSTANCING
    n = mat3(instanceMatrix) * n;
    #endif
    vWNorm = normalize(mat3(modelMatrix) * n);
    vec4 mvPosition = viewMatrix * wp; // navnet trengs for klippingen mellom Noclip-områdene (world/clip.js)
    gl_Position = projectionMatrix * mvPosition;
  }`;

const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uHaloOn, uHaloFog;
  varying vec2 vUv;
  varying vec3 vWPos;
  varying vec3 vWNorm;
  void main() {
    if (uHaloOn < 0.5) discard;
    vec3 toCam = cameraPosition - vWPos;
    float dist = length(toCam);
    vec3 V = toCam / max(dist, 1e-4);
    // Myke kanter mot synsvinkelen (høy eksponent + FrontSide) så kjeglen blir en disig glorie uten skarpe kanter.
    float rim = pow(max(dot(normalize(vWNorm), V), 0.0), 3.2);
    // Myk vertikal uttoning uten brå slutt i bunnen.
    float vert = pow(smoothstep(0.0, 0.95, vUv.y), 2.4) * smoothstep(1.0, 0.88, vUv.y);
    float nearFade = smoothstep(0.75, 2.2, dist);
    float farFade = smoothstep(32.0, 7.0, dist);
    // Normaliser HDR-styrken fra f.glow (2–3×) så glorien aldri blåser ut i bloom, men fortsatt følger blafring/strøm.
    float peak = max(uColor.r, max(uColor.g, uColor.b));
    vec3 col = peak > 1.0 ? uColor / peak : uColor;
    float a = rim * vert * nearFade * farFade * (0.014 + 0.026 * uHaloFog);
    gl_FragColor = vec4(col * a, 1.0);
  }`;

/** Bygger kjeglegeometri tilpasset armaturens størrelse (bredere for lysrør, smalere for spot/kuppel). */
export function haloGeometry(f) {
  const topR = Math.max(0.22, Math.min(0.75, Math.max(f.size[0], f.size[2]) * 0.48));
  const botR = topR * 1.75;
  const h = 1.25;
  const g = new THREE.CylinderGeometry(topR, botR, h, 16, 1, true);
  g.translate(0, -h * 0.5, 0); // festet i toppen (y = 0) rett under armaturen
  return g;
}

/** Materiale for én armaturgruppe (deler LAMP_HALOS, egen uColor som følger blafring og strøm). */
export function haloMaterial(color) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uColor: { value: color.clone() },
      uHaloOn: LAMP_HALOS.uHaloOn,
      uHaloFog: LAMP_HALOS.uHaloFog,
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
}
