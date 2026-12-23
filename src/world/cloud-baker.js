// Bakt volumetrisk skylag i panorama (grafikkplanens fase 9, renroms-implementasjon etter Schneider & Vos 2015):
// raymarcher en kumulussky-sone (flat bunn, blomkål-eroderte topper, sølvkant-foroverspredning mot solen og
// skyggelagte undersider) én gang inn i et 1024 × 256 halvkule-panorama fordelt over 4 striper (ingen oppstartsfrys).
// Etter bakingen er kostnaden i hver rute bare ett enkelt tekstur-oppslag i world/sky-dome.js med sakte vinddrift.
import * as THREE from 'three';

/** Globale brytere for skyene: uCloudsOn (0/1 fra innstillingene) og uCloudTime (sekunder, driver sakte drift). */
export const CLOUDS = {
  uCloudsOn: { value: 1 },
  uCloudTime: { value: 0 },
};

const W = 1024;
const H = 256;
const STRIPS = 4;

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec2 vUv;
  const float PI = 3.14159265;
  const float R_EARTH = 6371000.0;
  const float H_BOT = 1450.0;
  const float H_TOP = 3150.0;

  float hash3(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float vnoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash3(i), n100 = hash3(i + vec3(1, 0, 0));
    float n010 = hash3(i + vec3(0, 1, 0)), n110 = hash3(i + vec3(1, 1, 0));
    float n001 = hash3(i + vec3(0, 0, 1)), n101 = hash3(i + vec3(1, 0, 1));
    float n011 = hash3(i + vec3(0, 1, 1)), n111 = hash3(i + vec3(1, 1, 1));
    return mix(
      mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
      mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z
    );
  }

  float fbm3(vec3 p) {
    float v = 0.0, a = 0.52;
    for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.04 + vec3(17.1, 31.7, 11.3); a *= 0.5; }
    return v;
  }

  // Blomkål-støy (1 - |2n - 1|): avrundede kuler for kumulus-topper.
  float billow(vec3 p) {
    float v = 0.0, a = 0.55;
    for (int i = 0; i < 3; i++) {
      v += a * (1.0 - abs(vnoise(p) * 2.0 - 1.0));
      p = p * 2.12 + vec3(9.4, 23.2, 5.7);
      a *= 0.48;
    }
    return v;
  }

  // Skytetthet i punkt p (meter over havoverflaten): flat bunn, avrundet topp, erodert av blomkål-støy.
  float cloudDensity(vec3 p) {
    float h = clamp((p.y - H_BOT) / (H_TOP - H_BOT), 0.0, 1.0);
    if (h <= 0.0 || h >= 1.0) return 0.0;
    // Flat kumulusbunn og avsmalnende topp.
    float heightGrad = smoothstep(0.0, 0.14, h) * smoothstep(1.0, 0.52, h);
    vec3 q = p * 0.00028;
    float weather = fbm3(vec3(q.x, 0.35, q.z) * 0.85);
    float base = fbm3(q * 1.45 + vec3(0.0, h * 0.4, 0.0));
    float shape = (base * 0.65 + weather * 0.55) * heightGrad - 0.36;
    if (shape <= 0.0) return 0.0;
    // Blomkål-erosjon langs kanter og topper (sterkere øverst).
    float detail = billow(p * 0.00135 + vec3(4.2, -h * 0.8, 7.1));
    float d = shape - (1.0 - detail) * mix(0.14, 0.36, h);
    return max(0.0, d) * 1.45;
  }

  // Henyey-Greenstein to-lobe fasefunksjon (sølvkant mot solen + myk tilbakespredning).
  float phaseHG(float cosT) {
    float g1 = 0.72, g2 = -0.22;
    float p1 = (1.0 - g1 * g1) / pow(1.0 + g1 * g1 - 2.0 * g1 * cosT, 1.5);
    float p2 = (1.0 - g2 * g2) / pow(1.0 + g2 * g2 - 2.0 * g2 * cosT, 1.5);
    return mix(p2, p1, 0.72) / (4.0 * PI);
  }

  // Skjæring fra origo (0, R_EARTH, 0) langs rd mot kule med radius R_EARTH + alt.
  float hitSphere(vec3 rd, float alt) {
    float r = R_EARTH + alt;
    float b = R_EARTH * rd.y;
    float c = R_EARTH * R_EARTH - r * r;
    float disc = b * b - c;
    return disc < 0.0 ? -1.0 : -b + sqrt(disc);
  }

  void main() {
    float az = (vUv.x - 0.5) * 2.0 * PI;
    float el = clamp(vUv.y, 0.004, 0.998) * (PI * 0.5);
    vec3 rd = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));

    float t0 = hitSphere(rd, H_BOT);
    float t1 = hitSphere(rd, H_TOP);
    if (t0 < 0.0 || t1 <= t0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    // Begrens horisontlengden så fjerne skyer ikke strekker seg uendelig.
    t1 = min(t1, t0 + 26000.0);

    const int STEPS = 28;
    float dt = (t1 - t0) / float(STEPS);
    vec3 sunDir = normalize(uSunDir);
    float cosT = dot(rd, sunDir);
    float phase = 0.55 + phaseHG(cosT) * 2.4;

    vec3 lightAcc = vec3(0.0);
    float trans = 1.0;
    vec3 sunCol = vec3(1.18, 1.12, 1.02);
    vec3 ambTop = vec3(0.58, 0.68, 0.84);
    vec3 ambBot = vec3(0.24, 0.28, 0.36);

    for (int i = 0; i < STEPS; i++) {
      float t = t0 + (float(i) + 0.5) * dt;
      vec3 pos = rd * t;
      // Krumming langs jordoverflaten gir flat horisontbue.
      float hAlt = length(pos + vec3(0.0, R_EARTH, 0.0)) - R_EARTH;
      vec3 sp = vec3(pos.x, hAlt, pos.z);
      float dens = cloudDensity(sp);
      if (dens > 0.002) {
        // 5-stegs lysmarsj mot solen for skygge på undersiden og lyse flanker.
        float optSun = 0.0;
        for (int j = 1; j <= 5; j++) {
          float lj = float(j) * 185.0;
          optSun += cloudDensity(sp + sunDir * lj) * 185.0;
        }
        float beer = exp(-optSun * 0.0028);
        float powder = 1.0 - exp(-optSun * 0.0055);
        float sunEnergy = mix(beer, beer * (0.45 + 0.9 * powder), 0.65) * phase;
        float hFrac = clamp((hAlt - H_BOT) / (H_TOP - H_BOT), 0.0, 1.0);
        vec3 amb = mix(ambBot, ambTop, hFrac);
        vec3 stepCol = sunCol * sunEnergy + amb * (0.55 + 0.45 * beer);

        float segExt = dens * dt * 0.00135;
        float stepTrans = exp(-segExt);
        lightAcc += trans * stepCol * (1.0 - stepTrans);
        trans *= stepTrans;
        if (trans < 0.02) break;
      }
    }

    // Demping helt nede ved horisonten så skylaget smelter mykt inn i disen.
    float horFade = smoothstep(0.015, 0.14, sin(el));
    lightAcc *= horFade;
    trans = mix(1.0, trans, horFade);
    // Kodes med 0.5-skala i RGBA8 for 2× HDR-spenn på sølvkanten uten halvfyt-krav.
    gl_FragColor = vec4(clamp(lightAcc * 0.5, 0.0, 1.0), clamp(trans, 0.0, 1.0));
  }`;

// Skyggeleggeren er tung (raymarching): ett felles materiale som aldri kastes, så programmet lever videre mellom verdenene
// (hvert Noclip-område med himmel har sin egen baker), og det kompileres i bakgrunnen før første stripe (compileAsync).
// Kompilert midt i et bilde første gang ga det et hakk på 0,5 s (scripts/measure-noclip-seams.mjs).
let shared = null; // { scene, camera, material, compiled: null | Promise | true }
function bakeScene() {
  if (shared) return shared;
  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    uniforms: { uSunDir: { value: new THREE.Vector3(0, 1, 0) } },
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  shared = { scene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), material, compiled: null };
  return shared;
}

/** Klar til å tegne uten å vente på kompileringen? Starter den i bakgrunnen første gang (mot target, som tegningen). */
function compiled(renderer, target) {
  const s = bakeScene();
  if (s.compiled === true || !renderer.compileAsync) return true;
  if (!s.compiled) {
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    s.compiled = renderer.compileAsync(s.scene, s.camera).catch(() => {}).then(() => (s.compiled = true));
    renderer.setRenderTarget(prev);
  }
  return false;
}

/**
 * Skaper en sky-baker som tegner et 1024 × 256 skylags-panorama over 4 ruter.
 * @param sunDir [x, y, z] enhetsvektor mot solen (world/daylight.js sunDirection)
 */
export function createCloudBaker(sunDir) {
  const target = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.UnsignedByteType,
    format: THREE.RGBAFormat,
    depthBuffer: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
  const sun = new THREE.Vector3(...sunDir).normalize();

  let strip = 0;
  let disposed = false;
  return {
    texture: target.texture,
    get ready() { return strip >= STRIPS; },
    /** Baker én horisontal stripe per kall til panoramaet er ferdig (4 ruter totalt); venter først på kompileringen. */
    step(renderer) {
      if (disposed || strip >= STRIPS) return true;
      if (!compiled(renderer, target)) return false;
      const { scene, camera, material } = bakeScene();
      material.uniforms.uSunDir.value.copy(sun); // materialet er felles: solen settes før hver stripe
      const stripH = H / STRIPS;
      const y0 = strip * stripH;
      const prevTarget = renderer.getRenderTarget();
      const prevScissorTest = renderer.getScissorTest();
      const prevScissor = renderer.getScissor(new THREE.Vector4());
      const prevViewport = renderer.getViewport(new THREE.Vector4());
      renderer.setRenderTarget(target);
      renderer.setViewport(0, 0, W, H);
      renderer.setScissorTest(true);
      renderer.setScissor(0, y0, W, stripH);
      renderer.render(scene, camera);
      renderer.setScissorTest(prevScissorTest);
      renderer.setScissor(prevScissor);
      renderer.setViewport(prevViewport);
      renderer.setRenderTarget(prevTarget);
      strip++;
      return strip >= STRIPS;
    },
    dispose() {
      disposed = true;
      target.dispose(); // materialet er felles og blir (bakeScene)
    },
  };
}
