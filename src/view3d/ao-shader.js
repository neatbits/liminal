// Kontaktskygge i skjermrommet (grafikkplanens fase 4), skyggeleggerne til view3d/ao-pass.js. Det bakte lyset har
// allerede skygge i kroker (world/edge-shade.js), men ikke der en gjenstand står på gulvet eller inntil veggen: det er
// den, en kort radius (en halv meter) og svak, så krokene ikke blir dobbelt mørke.
// Metoden: for hvert punkt (fra dybdebufferet, i halv oppløsning) ses det etter flater i en liten skive rundt det som
// stenger for himmelen over flaten – cosinus mellom normalen og retningen til flaten (horisontbasert, som HBAO),
// dempet med avstanden så forgrunnen ikke kaster glorie på det bak. Mønsteret roteres i et 4 × 4-gitter, og
// uskarpheten (BLUR_FRAG) tar nettopp de 16, så støyen går helt bort på jevne flater. Sluttpasset (film-shader.js)
// skalerer opp med dybden som vekt (AO_PARS), så kantene mot forgrunnen holder seg skarpe.

/** Felles: dybden fra bufferet → avstand fra kameraet (positiv, meter) og punktet i kamerarommet. */
export const DEPTH_PARS = /* glsl */ `
  uniform highp sampler2D tDepth;
  uniform float uNear, uFar;
  float aoDist(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }
  float aoDistAt(vec2 uv) { return aoDist(texture2D(tDepth, uv).x); }`;

export const AO_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Skyggen i halv oppløsning: r = hvor åpent (1 = helt), g = avstanden (til uskarpheten og oppskaleringen). */
export const AO_FRAG = /* glsl */ `
  ${DEPTH_PARS}
  uniform mat4 uProjInv;
  uniform vec2 uProjScale; // projeksjonsmatrisens [0][0] og [1][1]
  uniform vec2 uFull;      // full oppløsning (dybdebufferet)
  uniform float uRadius, uStrength, uFade, uFrame;
  varying vec2 vUv;
  const int N = 12;
  const float TAU = 6.2831853;

  vec3 viewAt(vec2 uv) {
    vec4 p = uProjInv * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }

  void main() {
    float d = texture2D(tDepth, vUv).x;
    if (d >= 0.99999) { gl_FragColor = vec4(1.0, uFar, 0.0, 1.0); return; } // himmel og ingenting (avstanden som aoDist(1))
    vec3 p = viewAt(vUv);
    float dist = -p.z;
    // Normalen fra naboene, fra den siden som ligger nærmest i dybden (så kanter mot forgrunnen ikke gir skrå normaler).
    vec2 px = 1.0 / uFull;
    vec3 r = viewAt(vUv + vec2(px.x, 0.0)) - p, l = p - viewAt(vUv - vec2(px.x, 0.0));
    vec3 u = viewAt(vUv + vec2(0.0, px.y)) - p, b = p - viewAt(vUv - vec2(0.0, px.y));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
    if (dot(n, p) > 0.0) n = -n;

    // Rotasjon og avstand per piksel (IGN + R2 per bilde, Jimenez 2016 / grafikkplanens fase 4).
    ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
    float k = float(cell.x * 4 + cell.y);
    float turn = fract(k * 0.618034 + uFrame * 0.75487766) * TAU;
    float jitter = fract(k * 0.4142136 + uFrame * 0.56984029 + 0.5);
    vec2 reach = uProjScale * (0.5 * uRadius / dist);
    float shrink = min(1.0, 0.12 / max(reach.x, reach.y)); // helt nær kameraet: ikke over hele skjermen
    reach *= shrink;
    float r2 = uRadius * uRadius * shrink * shrink;

    float occ = 0.0;
    for (int i = 0; i < N; i++) {
      float t = (float(i) + jitter) / float(N);
      float a = turn + float(i) * 2.3999632; // gyllen vinkel
      vec2 suv = vUv + vec2(cos(a), sin(a)) * reach * t;
      vec3 v = viewAt(suv) - p;
      float vv = dot(v, v);
      float cosH = dot(v, n) * inversesqrt(vv + 1e-6);
      occ += max(0.0, cosH - 0.12) * max(0.0, 1.0 - vv / r2);
    }
    float ao = 1.0 - uStrength * occ / float(N) / 0.88;
    ao = mix(clamp(ao, 0.0, 1.0), 1.0, smoothstep(uFade * 0.6, uFade, dist)); // borte i det fjerne
    gl_FragColor = vec4(ao, dist, 0.0, 1.0);
  }`;

/** 4 × 4 uskarphet + temporal akkumulering i halv oppløsning med dybdereprojeksjon (avviser bevegelse/disokklusjon). */
export const BLUR_FRAG = /* glsl */ `
  ${DEPTH_PARS}
  uniform sampler2D tAO, tPrevAO;
  uniform mat4 uCurInv, uPrevVP;
  uniform vec2 uHalf;
  uniform float uReset;
  varying vec2 vUv;
  void main() {
    vec2 c = texture2D(tAO, vUv).rg;
    float sum = 0.0, weight = 0.0;
    for (int y = -2; y < 2; y++) {
      for (int x = -2; x < 2; x++) {
        vec2 s = texture2D(tAO, vUv + vec2(float(x), float(y)) / uHalf).rg;
        float w = max(0.0, 1.0 - abs(s.g - c.g) / (0.05 * c.g + 0.02));
        sum += s.r * w;
        weight += w;
      }
    }
    float ao = weight > 0.0 ? sum / weight : c.r;
    if (uReset < 0.5 && c.g < uFar * 0.99) {
      float d = texture2D(tDepth, vUv).x;
      vec4 wp = uCurInv * vec4(vec3(vUv, d) * 2.0 - 1.0, 1.0);
      vec4 pp = uPrevVP * vec4(wp.xyz / wp.w, 1.0);
      vec2 puv = pp.xy / pp.w * 0.5 + 0.5;
      if (pp.w > 0.0 && all(greaterThanEqual(puv, vec2(0.0))) && all(lessThanEqual(puv, vec2(1.0)))) {
        vec2 prev = texture2D(tPrevAO, puv).rg;
        float ok = 1.0 - smoothstep(0.02, 0.07, abs(prev.g - c.g) / max(c.g, 0.2));
        ao = mix(ao, prev.r, 0.72 * ok);
      }
    }
    gl_FragColor = vec4(ao, c.g, 0.0, 1.0);
  }`;

/** I sluttpasset: skyggen for en piksel i full oppløsning, fra de fire nærmeste i halv, vektet med dybden,
 * pluss flersprett-AO (Jimenez et al. 2016) som gir fargede kroker i stedet for flat grå skygge. */
export const AO_PARS = /* glsl */ `
  uniform sampler2D tAO;
  uniform vec2 uHalf;
  float aoAt(vec2 uv) {
    float dist = aoDistAt(uv);
    vec2 t = uv * uHalf - 0.5;
    vec2 base = floor(t), f = t - base;
    float sum = 0.0, weight = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 o = vec2(float(i & 1), float(i >> 1));
      vec2 s = texture2D(tAO, (base + o + 0.5) / uHalf).rg;
      vec2 bw = mix(1.0 - f, f, o);
      float w = bw.x * bw.y * (1.0 / (1e-3 + abs(s.g - dist) / dist)) + 1e-5;
      sum += s.r * w;
      weight += w;
    }
    return sum / weight;
  }
  vec3 multiBounceAO(float vis, vec3 col) {
    vec3 a = clamp(col / (col + 0.5), 0.0, 1.0);
    vec3 k1 = 2.0404 * a - 0.3324;
    vec3 k2 = -4.7951 * a + 0.6417;
    vec3 k3 = 2.7552 * a + 0.6903;
    return max(vec3(vis), ((vis * k1 + k2) * vis + k3) * vis);
  }`;
