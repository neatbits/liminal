// Lettvekts utendørs sol- og himmelshader for eksteriøret, GLB-trærne og nabolaget rundt «Home & Home».
// Bruker ingen globale Three.js-lys i scenen (som ellers kan lekke inn i nabo-soner i Noclip),
// gir 100 % forutsigbart lys fra første bilde, og følger scenens FogExp2, alphaTest og InstancedMesh.
import * as THREE from 'three';

const VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
#ifdef USE_MAP
varying vec2 vUv;
uniform vec2 uRepeat;
#endif
#ifdef USE_COLOR
varying vec3 vColor;
#endif
varying vec3 vNormalW;
void main() {
  vec4 pos = vec4(position, 1.0);
  vec3 norm = normal;
  #ifdef USE_INSTANCING
    pos = instanceMatrix * pos;
    norm = mat3(instanceMatrix) * norm;
  #endif
  vec4 worldPos = modelMatrix * pos;
  vec4 mvPosition = viewMatrix * worldPos;
  vNormalW = normalize(mat3(modelMatrix) * norm);
  #ifdef USE_MAP
    vUv = uv * uRepeat;
  #endif
  #ifdef USE_COLOR
    vColor = color;
  #endif
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform vec3 uColor, uEmissive, uSunDir, uSunCol, uSkyCol, uGroundCol;
#ifdef USE_MAP
uniform sampler2D uMap;
varying vec2 vUv;
#endif
#ifdef USE_ALPHATEST
uniform float uAlphaTest;
#endif
#ifdef USE_COLOR
varying vec3 vColor;
#endif
varying vec3 vNormalW;
void main() {
  vec3 base = uColor;
  #ifdef USE_MAP
    vec4 tex = texture2D(uMap, vUv);
    #ifdef USE_ALPHATEST
      if (tex.a < uAlphaTest) discard;
    #endif
    base *= tex.rgb;
  #endif
  #ifdef USE_COLOR
    base *= vColor;
  #endif
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  float ndl = max(0.0, dot(N, uSunDir));
  // Myk himmel-/bakke-hemisfære + klar retningsbestemt sol, med litt «wrap» så skyggesider aldri blir kullsvarte.
  float hemi = 0.5 + 0.5 * N.y;
  float wrap = max(0.0, (dot(N, uSunDir) + 0.35) / 1.35);
  vec3 light = mix(uGroundCol, uSkyCol, hemi) + uSunCol * (ndl * 0.78 + wrap * 0.22);
  gl_FragColor = vec4(base * light + uEmissive, 1.0);
  #include <fog_fragment>
}`;

const DAY = {
  sunDir: new THREE.Vector3(0.42, 0.72, -0.55).normalize(),
  sunCol: new THREE.Color('#fff4df').multiplyScalar(0.76),
  skyCol: new THREE.Color('#cfe4f7').multiplyScalar(0.74),
  groundCol: new THREE.Color('#8c947d').multiplyScalar(0.56),
};
const GOLDEN = {
  sunDir: new THREE.Vector3(-0.52, 0.36, -0.77).normalize(),
  sunCol: new THREE.Color('#ffb96b').multiplyScalar(0.92),
  skyCol: new THREE.Color('#f7cca0').multiplyScalar(0.68),
  groundCol: new THREE.Color('#8c7356').multiplyScalar(0.48),
};

/** Lager et solbelyst utendørsmateriale som matcher scenens FogExp2, tone-mapping, alphaTest og InstancedMesh. */
export function createExtMaterial({ color = '#ffffff', map = null, repeat = null, vertexColors = false, emissive = '#000000', side = THREE.FrontSide, alphaTest = 0, golden = false } = {}) {
  const p = golden ? GOLDEN : DAY;
  const defines = {};
  if (map) defines.USE_MAP = '';
  if (vertexColors) defines.USE_COLOR = '';
  if (alphaTest > 0) defines.USE_ALPHATEST = '';
  const rep = repeat ? new THREE.Vector2(...repeat) : (map ? map.repeat.clone() : new THREE.Vector2(1, 1));
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uColor: { value: new THREE.Color(color) },
      uEmissive: { value: new THREE.Color(emissive) },
      uSunDir: { value: p.sunDir.clone() },
      uSunCol: { value: p.sunCol.clone() },
      uSkyCol: { value: p.skyCol.clone() },
      uGroundCol: { value: p.groundCol.clone() },
      uMap: { value: map },
      uRepeat: { value: rep },
      uAlphaTest: { value: alphaTest },
    },
  ]);
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, defines, fog: true, side, vertexColors });
}
