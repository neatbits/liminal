// Slitasje og skitt på flatene (materials.js), etter stemningen (gen/moods.js, `grime`): bare i Uncanny og litt mer i
// Nightmare – ellers er flatene som de alltid har vært – og i noen nivåer dypt inne i Noclip. Alt er prosedyrelt i skyggeleggeren, på flatens egne koordinater
// (vPos, så det står stille når Noclip flytter områdene): vannskjolder med mørk kant i taket, renner nedover veggene,
// skitt og skrubbmerker nederst på veggene, fuktflekker, flekker og ujevnt skitt på gulvet, og falmede, gulnede farger.
// Bare teksturerte flater (vegger, gulv, tak), ikke små ensfargede deler som dørvridere og rekkverk.

/**
 * Delt av alle materialene i alle verdenene (createSharedUniforms); settes av view3d/look.js. uGrime: stemningens
 * skitt, uWearOn: grafikkvalget (og gåmodus). I tillegg har hver verden sin egen uGrimeZone (Noclip, gen/noclip.js),
 * så et område er like skittent når man krysser skjøten.
 */
export const GRIME = { uGrime: { value: 0 }, uWearOn: { value: 0 } };

export const GRIME_PARS = /* glsl */ `
uniform float uGrime;
uniform float uWearOn;
uniform float uGrimeZone;
float grimeHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grimeNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(grimeHash(i), grimeHash(i + vec2(1.0, 0.0)), u.x), mix(grimeHash(i + vec2(0.0, 1.0)), grimeHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float grimeFbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * grimeNoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s / 0.9375;
}
/** Fargen med slitasje: p = posisjonen i nivået, n = flatens normal, uv = teksturkoordinatene (vegg: v = høyde over gulvet). */
vec3 grime(vec3 albedo, vec3 p, vec3 n, vec2 uv) {
  float g = max(uGrime, uGrimeZone) * uWearOn;
  if (g <= 0.0) return albedo;
  float strength = min(1.0, g * 1.5); // hvor mørkt skittet er; g sier også hvor mye av flaten som er skitten
  float lum = dot(albedo, vec3(0.299, 0.587, 0.114));
  vec3 col = mix(albedo, vec3(lum) * vec3(1.05, 1.0, 0.86), 0.32 * g); // falmet og gulnet
  float dirt = 0.0;
  vec3 stain = vec3(1.0);
  if (n.y > 0.5) {
    // Gulvet: ujevnt skitt i store flak og flekker her og der.
    float m = grimeFbm(p.xz * 0.45);
    dirt = smoothstep(0.62 - 0.22 * g, 0.95, m) * 0.7;
    float s = grimeFbm(p.xz * 1.7 + 23.0);
    dirt = max(dirt, smoothstep(0.68 - 0.1 * g, 0.84 - 0.1 * g, s) * 0.45); // flekker med myke kanter
  } else if (n.y < -0.5) {
    // Taket: vannskjolder, gulbrune inni og med en mørkere kant.
    float b = grimeFbm(p.xz * 0.32 + 41.0);
    float t = 0.74 - 0.2 * g;
    float inside = smoothstep(t, t + 0.015, b);
    stain = mix(vec3(1.0), vec3(0.84, 0.72, 0.5), inside * 0.85 * strength);
    dirt = inside * (1.0 - smoothstep(t + 0.015, t + 0.06, b)) * 0.7;
  } else {
    // Veggene: skitt og skrubbmerker nederst, renner nedover fra oven, og store fuktflekker.
    float along = p.x + p.z;
    float h = uv.y;
    float foot = (1.0 - smoothstep(0.0, 0.3 + 0.5 * g, h)) * (0.4 + 0.6 * grimeFbm(vec2(along * 1.7, 3.0)));
    float scuff = smoothstep(0.66, 0.76, grimeFbm(vec2(along * 2.4, h * 16.0))) * (1.0 - smoothstep(0.12, 0.6, h));
    float column = grimeNoise(vec2(along * 9.0, 7.0)); // smale renner, brutt opp nedover
    float drip = smoothstep(0.8 - 0.12 * g, 0.94, column) * smoothstep(0.4, 2.0, h) * smoothstep(0.35, 0.7, grimeFbm(vec2(along * 9.0, h * 2.2)));
    float damp = smoothstep(0.66 - 0.12 * g, 0.8 - 0.12 * g, grimeFbm(vec2(along, h) * 0.45 + 9.0));
    stain = mix(vec3(1.0), vec3(0.86, 0.78, 0.6), damp * 0.7 * strength);
    dirt = max(max(foot, scuff * 0.7), drip * 0.8);
  }
  return col * stain * mix(vec3(1.0), vec3(0.5, 0.43, 0.32), clamp(dirt * strength, 0.0, 1.0));
}`;
