// Kaustikk: lysnettet på bassengbunnen (materials.js). Kantene mellom celler (Worley F2 − F1) med punkter som
// beveger seg, i to lag med ulik skala, vridd så nettet ikke blir regelmessig.
export const CAUSTIC = /* glsl */ `
vec2 causticHash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float causticCells(vec2 p, float t) {
  vec2 ip = floor(p);
  vec2 fp = fract(p);
  float f1 = 8.0;
  float f2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 h = causticHash(ip + o);
      vec2 d = o + 0.5 + 0.4 * sin(t * 0.8 + 6.2831 * h) - fp;
      float dd = dot(d, d);
      if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) { f2 = dd; }
    }
  }
  return sqrt(f2) - sqrt(f1);
}
float caustic(vec2 p, float t, float width) {
  vec2 w = p * 1.25 + 0.3 * vec2(sin(p.y * 1.3 + t * 0.5), sin(p.x * 1.1 - t * 0.4));
  float a = 1.0 - smoothstep(0.0, 0.11 * width, causticCells(w, t));
  float b = 1.0 - smoothstep(0.0, 0.14 * width, causticCells(w * 1.7 + 3.1, t * 1.25));
  return a * 0.8 + b * 0.35 + a * b * 0.6;
}
// Realistisk vann (world/water/realism.js): tettere nett med skarpere linjer, lyset brytes litt ulikt for rødt og blått,
// og på bassengveggene ligger nettet langs veggen (ikke som loddrette striper) og er svakere. n = flatens normal.
// Over vannflaten (innsiden av sklier, under: false) er det bare en svak glitring fra vannhinnen, uten fargekanter.
// Veggkoordinaten (x + z, y) er sammenhengende over fasettene på runde søyler, så nettet ikke brytes opp i ruter.
uniform float uRealWater;
vec3 causticLight(vec3 pos, vec3 n, float t, bool under) {
  vec3 c;
  if (under && uRealWater > 0.5) {
    bool wall = abs(n.y) < 0.5;
    vec2 q = (wall ? vec2(pos.x + pos.z, pos.y) : pos.xz) * 1.45;
    vec2 o = vec2(0.035, 0.02);
    c = vec3(caustic(q + o, t * 1.2, 0.65), caustic(q, t * 1.2, 0.65), caustic(q - o, t * 1.2, 0.65)) * (wall ? 0.7 : 1.3);
  } else {
    c = vec3(caustic(pos.xz, t, 1.0)) * (under ? 1.0 : 0.3);
  }
  return c; // én retur: ANGLE (D3D) advarer ellers om en uinitialisert variabel
}`;
