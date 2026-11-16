// Flekkene i engen (landskapet, core/themes-outdoor.js): hvor blomstene står tett, hvor det er tørrere gress. Ett lite, sømløst
// støybilde som både bakken (world/materials.js, USE_MEADOW: flekker av blomster langt unna og variasjon i gresset), gresstråene
// og blomstene (world/meadow-grass.js, world/meadow-flowers.js) slår opp i de samme koordinatene (lokale meter, vPos), så det
// som står nær, og det man ser langt unna, er de samme flekkene. Ren logikk: dataene og GLSL-en.
import { mulberry32 } from '../core/rng.js';

export const PATCH_SIZE = 64; // piksler; bildet gjentar seg (RepeatWrapping)
const LATTICE = 8; // støypunkter per side og kanal

/**
 * RGBA-bytes (PATCH_SIZE²): fire uavhengige, myke og sømløse støykanaler. R: hvite og lilla tepper, G: gule, B: rosa og blå,
 * A: tørt (1) eller frodig (0) gress.
 */
export function patchNoise(seed = 7) {
  const rand = mulberry32(seed);
  const grid = Array.from({ length: 4 }, () => Float32Array.from({ length: LATTICE * LATTICE }, () => rand()));
  const fade = (t) => t * t * (3 - 2 * t);
  const data = new Uint8Array(PATCH_SIZE * PATCH_SIZE * 4);
  const scale = LATTICE / PATCH_SIZE;
  for (let y = 0; y < PATCH_SIZE; y++) {
    for (let x = 0; x < PATCH_SIZE; x++) {
      const [gx, gy] = [x * scale, y * scale];
      const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
      const [fx, fy] = [fade(gx - ix), fade(gy - iy)];
      const at = (c, i, j) => grid[c][((j + LATTICE) % LATTICE) * LATTICE + ((i + LATTICE) % LATTICE)];
      for (let c = 0; c < 4; c++) {
        const top = at(c, ix, iy) + (at(c, ix + 1, iy) - at(c, ix, iy)) * fx;
        const bottom = at(c, ix, iy + 1) + (at(c, ix + 1, iy + 1) - at(c, ix, iy + 1)) * fx;
        data[(y * PATCH_SIZE + x) * 4 + c] = Math.round((top + (bottom - top) * fy) * 255);
      }
    }
  }
  return data;
}

/**
 * meadowPatch(p): tettheten av blomster og hvor tørt det er i punktet p (lokale meter, xz). x: hvite og lilla tepper (0–1),
 * y: gule (litt overalt), z: rosa og blå (sjeldne flekker), w: tørt (0–1). meadowSpeck(p): småflekker på 10–20 cm.
 */
export const MEADOW_PATCH = /* glsl */ `
uniform sampler2D uMeadowPatch;
vec4 meadowNoise(vec2 p) {
  return texture2D(uMeadowPatch, p / 61.0) * 0.65 + texture2D(uMeadowPatch, p / 23.0 + vec2(0.37, 0.71)) * 0.35;
}
vec4 meadowPatch(vec2 p) {
  vec4 n = meadowNoise(p);
  return vec4(smoothstep(0.46, 0.66, n.r), 0.2 + 0.8 * smoothstep(0.45, 0.72, n.g), smoothstep(0.56, 0.74, n.b), n.a);
}
vec2 meadowSpeck(vec2 p) {
  return vec2(texture2D(uMeadowPatch, p / 1.3).r, texture2D(uMeadowPatch, p / 1.1 + vec2(0.5)).g);
}`;

/**
 * Bakken i engen (materials.js, USE_MEADOW): teksturen blandes med seg selv dreid og skalert (så den ikke gjentar seg synlig),
 * frodigere og tørrere partier, og blomsterflekkene – svake nær, der de ekte blomstene står, tydelige langt unna. Lineære farger.
 */
export const MEADOW_GROUND = /* glsl */ `
${MEADOW_PATCH}
vec3 meadowGround(sampler2D map, vec2 uv, vec3 albedo, vec2 p, float dist) {
  vec4 m = meadowPatch(p);
  vec3 turned = texture2D(map, mat2(0.8, -0.6, 0.6, 0.8) * uv * 0.73 + vec2(0.31, 0.17)).rgb;
  albedo = mix(albedo, turned, smoothstep(0.3, 0.7, meadowNoise(p * 2.7).a));
  albedo *= mix(vec3(0.95, 1.04, 0.9), vec3(1.12, 1.03, 0.72), smoothstep(0.35, 0.8, m.w));
  vec2 s = meadowSpeck(p);
  float far = mix(0.06, 0.72, smoothstep(10.0, 40.0, dist)); // nær står de ekte blomstene
  vec3 white = mix(vec3(0.86, 0.85, 0.8), vec3(0.7, 0.62, 0.84), smoothstep(0.4, 0.7, s.y));
  albedo = mix(albedo, white, m.x * far * smoothstep(0.5, 0.68, s.x));
  albedo = mix(albedo, vec3(0.9, 0.58, 0.02), m.y * far * 0.4 * smoothstep(0.66, 0.82, s.y));
  albedo = mix(albedo, vec3(0.62, 0.24, 0.38), m.z * far * 0.5 * smoothstep(0.7, 0.85, s.x));
  return albedo;
}`;
