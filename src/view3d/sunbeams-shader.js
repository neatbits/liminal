// Volumetriske solstråler (grafikkplanens fase 4) i kvart oppløsning: raymarch mot skjermposisjonen til solen
// med interleaved gradient noise-jitter, foroverspredning (cos^6) og dybdebevisst 3×3 telt-oppskalering i sluttpasset.
export const SUNBEAMS_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export const SUNBEAMS_FRAG = /* glsl */ `
  uniform highp sampler2D tDepth;
  uniform vec2 uSunUv, uQuarter;
  uniform float uNear, uFar, uSunStr, uFrame;
  varying vec2 vUv;
  const int STEPS = 24;

  float linDist(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }
  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

  void main() {
    float d0 = texture2D(tDepth, vUv).x;
    float dist = linDist(d0);
    if (uSunStr <= 0.001) { gl_FragColor = vec4(0.0, dist, 0.0, 1.0); return; }
    vec2 delta = (uSunUv - vUv);
    float len = length(delta);
    // Begrens marsjelengden på skjermen så strålene holder seg jevne uten å hoppe over kanter.
    vec2 stepUv = delta / max(len, 1e-4) * min(len, 0.72) / float(STEPS);
    float j = ign(gl_FragCoord.xy + vec2(uFrame * 5.588238, uFrame * 7.13191));
    vec2 uv = vUv + stepUv * j;
    float acc = 0.0, decay = 1.0;
    for (int i = 0; i < STEPS; i++) {
      if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) break;
      float d = texture2D(tDepth, uv).x;
      if (linDist(d) >= 350.0) acc += decay;
      decay *= 0.935;
      uv += stepUv;
    }
    float beam = (acc / float(STEPS)) * uSunStr * smoothstep(1.35, 0.0, len);
    // Ingen stråler foran selve himmelen de kommer fra: demp når piksel selv er himmel.
    if (dist >= 350.0) beam *= 0.35;
    gl_FragColor = vec4(beam, dist, 0.0, 1.0);
  }`;

/** I sluttpasset (film-shader.js): bilateral 3×3 telt-oppskalering (går til 0 ved 1,5 texler) med varm solfarge. */
export const SUNBEAMS_PARS = /* glsl */ `
  uniform sampler2D tBeams;
  uniform vec2 uQuarter;
  uniform vec3 uBeamColor;
  vec3 sunbeamsAt(vec2 uv) {
    float dist = aoDistAt(uv);
    vec2 p = uv * uQuarter - 0.5;
    vec2 base = floor(p), f = p - base;
    float sum = 0.0, wsum = 0.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(float(x), float(y));
        vec2 s = texture2D(tBeams, (base + o + 0.5) / uQuarter).rg;
        vec2 d = abs(o - f);
        float tent = max(0.0, 1.5 - d.x) * max(0.0, 1.5 - d.y);
        float dw = 1.0 / (1e-2 + abs(s.g - dist) / max(dist, 0.5));
        float w = tent * dw;
        sum += s.r * w;
        wsum += w;
      }
    }
    return uBeamColor * (wsum > 0.0 ? sum / wsum : 0.0);
  }`;
