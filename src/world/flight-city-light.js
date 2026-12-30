// Lyset i betongbyen under flyturen (world/flight-city-mesh.js): byen og sola står stille, så skyggene regnes ut én gang – første gang
// byen tegnes (onBeforeRender, som speilingen i vannet) – i to dybdekart: ett sett fra sola (skyggene tårnene kaster over hverandre og
// ned i gatene) og ett rett ovenfra (høydekartet). Høydekartet sier hvor mye himmel et punkt ser (mørkt nede i smale gater, i kroker
// der et tårn møter et lavere tak), og hvor fuktig og mørk foten av en vegg er. FLIGHT_LIGHT er GLSL-delen; disen (mot sola lys og
// varm, tettere nede mot gatene) er cityHaze.
import * as THREE from 'three';

export const CITY_LIGHT = Object.freeze({
  SUN_MAP: 4096, // teksler: skyggekartet fra sola
  HEIGHT_MAP: 2048, // teksler: høydekartet ovenfra
  REACH: 580, // m ut fra midten: så langt dekker kartene (byen går til CITY.REACH; lenger ut er det dis)
  HAZE: [48, 0.007, 0.55], // disen nede: m over gatene den når, tetthet, hvor mye lysere disen er mot sola
});

export const FLIGHT_LIGHT = /* glsl */ `
uniform sampler2D uShadowMap, uHeightMap;
uniform mat4 uShadowMatrix, uHeightMatrix;
uniform vec2 uHeightDepth; // høyden der kameraet ovenfra står minus near, og far − near
uniform vec4 uHaze; // høyden disen når opp til (lokalt), hvor tykk den er, lyset mot sola, gatene
uniform float uLightOn; // 1 når kartene er regnet ut
float citySunShadow(vec3 p, vec3 n) {
  if (uLightOn < 0.5 || dot(n, uSun) <= 0.0) return dot(n, uSun) <= 0.0 ? 0.0 : 1.0;
  vec4 s = uShadowMatrix * vec4(p + n * 0.35 + uSun * 0.2, 1.0);
  vec3 c = s.xyz * 0.5 + 0.5;
  if (any(lessThan(c.xy, vec2(0.0))) || any(greaterThan(c.xy, vec2(1.0)))) return 1.0;
  vec2 texel = vec2(1.0 / ${CITY_LIGHT.SUN_MAP}.0);
  float lit = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
    lit += step(c.z - 0.0004, textureLod(uShadowMap, c.xy + vec2(float(i), float(j)) * texel * 1.25, 0.0).r);
  return lit / 9.0;
}
float cityHeightAt(vec2 xz) {
  vec4 s = uHeightMatrix * vec4(xz.x, 0.0, xz.y, 1.0);
  vec2 c = s.xy * 0.5 + 0.5;
  if (any(lessThan(c, vec2(0.0))) || any(greaterThan(c, vec2(1.0)))) return uHaze.w;
  return uHeightDepth.x - textureLod(uHeightMap, c, 0.0).r * uHeightDepth.y;
}
// Hvor mye av himmelen punktet ser (0–1): det høyeste som står rundt i noen retninger (ut fra veggen, eller rundt på tak og gater).
float cityOpen(vec3 p, vec3 n) {
  if (uLightOn < 0.5) return 1.0;
  float sum = 0.0;
  bool wall = abs(n.y) < 0.5;
  vec2 out2 = wall ? normalize(n.xz) : vec2(1.0, 0.0);
  for (int k = 0; k < 4; k++) {
    float a = wall ? (float(k) - 1.5) * 0.55 : float(k) * 1.5708 + 0.4;
    vec2 dir = vec2(out2.x * cos(a) - out2.y * sin(a), out2.x * sin(a) + out2.y * cos(a));
    float rise = 0.0;
    for (int s = 0; s < 4; s++) {
      float dist = 1.6 * pow(2.6, float(s));
      rise = max(rise, (cityHeightAt(p.xz + dir * dist) - p.y) / dist);
    }
    sum += atan(max(rise, 0.0)) / 1.5708;
  }
  float open = 1.0 - sum / 4.0;
  if (wall) { // kroken der veggen møter taket eller gata nedenfor
    float below = p.y - cityHeightAt(p.xz + n.xz * 0.7);
    open *= mix(0.55, 1.0, smoothstep(0.0, 2.8, below));
  }
  return open;
}
// Disen: som scenens tåke, men tettere nede mot gatene og lys og varm mot sola (blir scenens tåkefarge helt ute).
// CITY_OWN_HAZE: byen rundt et vanlig nivå (world/city-around.js) har sin egen dis (uOwnHaze: farge, tetthet exp²), ikke rommets tåke.
vec3 cityHaze(vec3 col, vec3 local, vec3 world, float depth) {
  #if defined(CITY_OWN_HAZE)
    vec3 hazeColor = uOwnHaze.rgb;
    float f = 1.0 - exp(-uOwnHaze.w * uOwnHaze.w * depth * depth);
  #elif defined(USE_FOG)
    vec3 hazeColor = fogColor;
    #ifdef FOG_EXP2
      float f = 1.0 - exp(-fogDensity * fogDensity * depth * depth);
    #else
      float f = smoothstep(fogNear, fogFar, depth);
    #endif
  #endif
  #if defined(CITY_OWN_HAZE) || defined(USE_FOG)
    float low = clamp((uHaze.x - local.y) / max(uHaze.x - uHaze.w, 1.0), 0.0, 1.0);
    f = max(f, 1.0 - exp(-depth * uHaze.y * low * low));
    float glow = pow(max(dot(normalize(world - cameraPosition), uSun), 0.0), 5.0);
    vec3 tint = mix(vec3(0.97, 0.98, 1.02), vec3(1.08, 1.01, 0.9) * (1.0 + uHaze.z * glow), glow);
    col = mix(col, mix(hazeColor * tint, hazeColor, f * f), f);
  #endif
  return col;
}
`;

/** Et ortografisk kamera som ser langs `dir` og dekker boksen [lo, hi] (Vector3). */
function boxCamera(lo, hi, dir, up) {
  const cam = new THREE.OrthographicCamera();
  const centre = lo.clone().add(hi).multiplyScalar(0.5);
  const far = lo.distanceTo(hi);
  cam.position.copy(centre).addScaledVector(dir, -far);
  cam.up.copy(up);
  cam.lookAt(centre);
  cam.updateMatrixWorld();
  const view = cam.matrixWorldInverse;
  const box = new THREE.Box3();
  for (let i = 0; i < 8; i++) box.expandByPoint(new THREE.Vector3(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z).applyMatrix4(view));
  Object.assign(cam, { left: box.min.x, right: box.max.x, bottom: box.min.y, top: box.max.y, near: -box.max.z - 1, far: -box.min.z + 1 });
  cam.updateProjectionMatrix();
  return cam;
}

// Kartene tegnes med ett felles materiale som aldri kastes: med et nytt for hver by (hvert Noclip-område med byen rundt) ble
// programmet laget på nytt hver gang, opptil 0,1 s midt i et bilde.
let depthOnly = null;

function depthTarget(size) {
  const t = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: true });
  t.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
  return t;
}

/**
 * Skyggene og høydekartet for byen: { uniforms, bake(renderer), dispose() }. geometry: byens geometri (lokale koordinater), centre:
 * [x, z] midten av nivået, top: det høyeste i byen, ground: gatene, sun: Vector3 mot sola.
 */
export function createCityLight(geometry, { centre, top, ground, sun }) {
  const R = CITY_LIGHT.REACH;
  const lo = new THREE.Vector3(centre[0] - R, ground - 1, centre[1] - R);
  const hi = new THREE.Vector3(centre[0] + R, top + 2, centre[1] + R);
  const sunCam = boxCamera(lo, hi, sun.clone().negate(), new THREE.Vector3(0, 1, 0));
  const topCam = boxCamera(lo, hi, new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1));
  const matrix = (cam) => new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const [sunTarget, topTarget] = [depthTarget(CITY_LIGHT.SUN_MAP), depthTarget(CITY_LIGHT.HEIGHT_MAP)];
  const [haze, thick, glow] = CITY_LIGHT.HAZE;
  const topY = topCam.position.y;
  const uniforms = {
    uShadowMap: { value: sunTarget.depthTexture },
    uHeightMap: { value: topTarget.depthTexture },
    uShadowMatrix: { value: matrix(sunCam) },
    uHeightMatrix: { value: matrix(topCam) },
    uHeightDepth: { value: new THREE.Vector2(topY - topCam.near, topCam.far - topCam.near) },
    uHaze: { value: new THREE.Vector4(ground + haze, thick, glow, ground) },
    uLightOn: { value: 0 },
  };
  const material = depthOnly ??= new THREE.MeshBasicMaterial({ colorWrite: false }); // felles: programmet lever videre mellom byene
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  scene.updateMatrixWorld(true);
  const passes = [[sunTarget, sunCam], [topTarget, topCam]];
  let step = 0;
  return {
    uniforms,
    /** Tegner ett dybdekart per bilde (2 bilder totalt) så første visning av byen ikke lager ett langt bilde. Returnerer true når begge er ferdige. */
    bake(renderer) {
      if (step >= passes.length) return true;
      const current = renderer.getRenderTarget();
      const [xr, shadows, clear] = [renderer.xr.enabled, renderer.shadowMap.autoUpdate, renderer.getClearColor(new THREE.Color())];
      const alpha = renderer.getClearAlpha();
      renderer.xr.enabled = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.setClearColor(0x000000, 1);
      const [target, cam] = passes[step++];
      renderer.setRenderTarget(target);
      renderer.clear(true, true, true);
      renderer.render(scene, cam);
      renderer.setRenderTarget(current);
      renderer.setClearColor(clear, alpha);
      renderer.xr.enabled = xr;
      renderer.shadowMap.autoUpdate = shadows;
      if (step >= passes.length) uniforms.uLightOn.value = 1;
      return step >= passes.length;
    },
    dispose() {
      sunTarget.depthTexture.dispose();
      topTarget.depthTexture.dispose();
      sunTarget.dispose();
      topTarget.dispose();
    },
  };
}
