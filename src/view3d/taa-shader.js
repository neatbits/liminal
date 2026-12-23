// Skyggeleggeren til den tidsbaserte kantutjevningen (view3d/taa-pass.js, grafikkplanens fase 5), i lineær HDR før
// bloom og tonekurve. Hvert bilde er forskjøvet en brøkdel av en piksel (core/taa.js), og blandes inn i historikken:
// - historikken hentes der punktet var forrige bilde (dybden og begge bildenes kameraer), med Catmull-Rom (5 oppslag),
//   så bildet ikke blir mykt av bilineær filtrering; bevegelsen tas fra det nærmeste punktet i 3 × 3, så kantene følger
//   forgrunnen;
// - historikken holdes innenfor en variansboks av de 3 × 3 naboene i YCoCg av en tonemappet verdi (Karis 2014, Salvi 2016),
//   så det som beveger seg av seg selv (dører, baller, vann) ikke får spor.

export const TAA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export const TAA_FRAG = /* glsl */ `
  uniform sampler2D tCurrent, tHistory;
  uniform highp sampler2D tDepth;
  uniform mat4 uCurInv, uPrevVP; // dette bildets (uten forskyvning) invers, og forrige bildes
  uniform vec2 uRes;
  uniform float uAlpha, uReset;
  varying vec2 vUv;

  // Tonemappet (reversibelt) og over i YCoCg: lyse lamper drar ikke boksen med seg.
  vec3 toY(vec3 c) {
    c /= 1.0 + max(c.r, max(c.g, c.b));
    return vec3(0.25 * c.r + 0.5 * c.g + 0.25 * c.b, 0.5 * c.r - 0.5 * c.b, -0.25 * c.r + 0.5 * c.g - 0.25 * c.b);
  }
  vec3 fromY(vec3 y) {
    float t = y.x - y.z;
    vec3 c = max(vec3(t + y.y, y.x + y.z, t - y.y), 0.0);
    return c / max(1e-4, 1.0 - max(c.r, max(c.g, c.b)));
  }

  vec3 catmullRom(vec2 uv) {
    vec2 sp = uv * uRes, tp = floor(sp - 0.5) + 0.5, f = sp - tp;
    vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
    vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
    vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
    vec2 w3 = f * f * (-0.5 + 0.5 * f);
    vec2 w12 = w1 + w2;
    vec2 t0 = (tp - 1.0) / uRes, t3 = (tp + 2.0) / uRes, t12 = (tp + w2 / w12) / uRes;
    vec3 r = texture2D(tHistory, vec2(t12.x, t0.y)).rgb * (w12.x * w0.y)
      + texture2D(tHistory, vec2(t0.x, t12.y)).rgb * (w0.x * w12.y)
      + texture2D(tHistory, t12).rgb * (w12.x * w12.y)
      + texture2D(tHistory, vec2(t3.x, t12.y)).rgb * (w3.x * w12.y)
      + texture2D(tHistory, vec2(t12.x, t3.y)).rgb * (w12.x * w3.y);
    float w = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
    return max(r / w, 0.0);
  }

  // Trekker historikken inn mot midten av boksen til den er innenfor (klipping, ikke klemming: fargen holder retningen).
  vec3 clipBox(vec3 h, vec3 mean, vec3 ext) {
    vec3 d = h - mean;
    vec3 u = abs(d / max(ext, vec3(1e-5)));
    float m = max(u.x, max(u.y, u.z));
    return m > 1.0 ? mean + d / m : h;
  }

  void main() {
    vec3 cur = texture2D(tCurrent, vUv).rgb;
    if (uReset > 0.5) { gl_FragColor = vec4(cur, 1.0); return; }
    vec3 m1 = vec3(0.0), m2 = vec3(0.0);
    float near = 1.0;
    vec2 at = vUv;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 o = vUv + vec2(float(x), float(y)) / uRes;
        vec3 s = toY(texture2D(tCurrent, o).rgb);
        m1 += s;
        m2 += s * s;
        float d = texture2D(tDepth, o).x;
        if (d < near) { near = d; at = o; }
      }
    }
    vec3 mean = m1 / 9.0;
    vec3 sigma = sqrt(max(m2 / 9.0 - mean * mean, 0.0));
    vec4 w = uCurInv * vec4(vec3(at, near) * 2.0 - 1.0, 1.0);
    vec4 pc = uPrevVP * vec4(w.xyz / w.w, 1.0);
    vec2 prev = vUv + (pc.xy / pc.w * 0.5 + 0.5 - at);
    if (pc.w <= 0.0 || any(lessThan(prev, vec2(0.0))) || any(greaterThan(prev, vec2(1.0)))) {
      gl_FragColor = vec4(cur, 1.0);
      return;
    }
    vec2 vel = (prev - vUv) * uRes;
    float motion = clamp(length(vel) * 0.12, 0.0, 1.0);
    vec3 rawHist = toY(catmullRom(prev));
    float lumaDiff = abs(rawHist.x - mean.x) / max(0.08, max(rawHist.x, mean.x));
    float reject = clamp(max(motion, smoothstep(0.22, 0.55, lumaDiff)), 0.0, 1.0);
    vec3 hist = clipBox(rawHist, mean, sigma * mix(1.35, 0.72, reject));
    float alpha = mix(uAlpha, min(0.32, uAlpha * 2.6), reject);
    gl_FragColor = vec4(fromY(mix(hist, toY(cur), alpha)), 1.0);
  }`;

// Kontrast-adaptiv skarphet (5-tap) etter TAA: gjenoppretter skarpheten i flisfuger og kanter uten å gi glorie.
export const COPY_FRAG = /* glsl */ `
  uniform sampler2D tSource;
  uniform vec2 uRes;
  varying vec2 vUv;
  void main() {
    vec2 px = 1.0 / max(uRes, vec2(1.0));
    vec3 c = texture2D(tSource, vUv).rgb;
    vec3 n = texture2D(tSource, vUv + vec2(0.0, px.y)).rgb;
    vec3 s = texture2D(tSource, vUv - vec2(0.0, px.y)).rgb;
    vec3 e = texture2D(tSource, vUv + vec2(px.x, 0.0)).rgb;
    vec3 w = texture2D(tSource, vUv - vec2(px.x, 0.0)).rgb;
    vec3 lo = min(c, min(min(n, s), min(e, w)));
    vec3 hi = max(c, max(max(n, s), max(e, w)));
    vec3 sharp = c + (c * 4.0 - (n + s + e + w)) * 0.14;
    gl_FragColor = vec4(clamp(sharp, lo, hi), 1.0);
  }`;
