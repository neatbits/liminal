// Realistisk vann (Settings → Water: Realistic, core/water.js): én delt uniform for alle verdenene, så valget gjelder
// med en gang uten ombygging eller ny kompilering. Vannshaderen (shader.js) får da uregelmessige bølger av støy i
// stedet for bare sinusbølger, en bunn som forskyves mer jo dypere den ligger (som ekte lysbrytning), litt
// fargespredning, mykere og mer urolig speiling og gjenskinn fra lommelykten; kaustikkene på bunnen (caustics.js)
// blir skarpere og får fargekanter.

/** Delt av vannet og alle flatematerialene (createSharedUniforms). 1 = realistisk vann. */
export const REAL_WATER = { uRealWater: { value: 0 } };

export const REAL_WATER_PARS = /* glsl */ `
uniform float uRealWater;
vec2 waterHash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
}
// Gradientstøy med analytisk helning: xy = helningen, z = høyden.
vec3 waterNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 ga = waterHash(i), gb = waterHash(i + vec2(1.0, 0.0)), gc = waterHash(i + vec2(0.0, 1.0)), gd = waterHash(i + vec2(1.0, 1.0));
  float va = dot(ga, f), vb = dot(gb, f - vec2(1.0, 0.0)), vc = dot(gc, f - vec2(0.0, 1.0)), vd = dot(gd, f - vec2(1.0, 1.0));
  float v = va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * (va - vb - vc + vd);
  vec2 g = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd)
    + du * (u.yx * (va - vb - vc + vd) + vec2(vb, vc) - va);
  return vec3(g, v);
}
// Helningen av vannflaten: fire lag støy som driver i hver sin retning (m/m), aldri et mønster som gjentar seg.
vec2 realSlope(vec2 p, float t) {
  vec2 g = waterNoise(p * 0.9 + vec2(0.11, 0.07) * t).xy * 0.022 * 0.9;
  g += waterNoise(p * 1.9 - vec2(0.09, -0.13) * t + 7.3).xy * 0.013 * 1.9;
  g += waterNoise(p * 4.1 + vec2(-0.17, 0.12) * t + 2.1).xy * 0.0055 * 4.1;
  g += waterNoise(p * 9.0 + vec2(0.21, 0.19) * t + 5.7).xy * 0.0018 * 9.0;
  return g * 0.5;
}`;

/** Delene av hovedfunksjonen i shader.js som bare gjelder realistisk vann (krever speil- og brytningsbildet). */
export const REAL_WATER_RT = /* glsl */ `
uniform mat4 uReflectMatrix;
uniform mat4 uRefractMatrix;
vec2 refractAt(vec2 shift) {
  vec4 c = uRefractMatrix * vec4(vWorld.x + shift.x, -(vWorld.z + shift.y), 0.0, 1.0); // lokalt: (x, -z)
  return clamp(c.xy / c.w, vec2(0.0), vec2(1.0));
}
vec3 reflectAt(vec2 shift) {
  return texture2DProj(tReflection, uReflectMatrix * vec4(vWorld.x + shift.x, -(vWorld.z + shift.y), 0.0, 1.0)).rgb;
}
/** Bunnen gjennom vannet: forskjøvet med helningen ganger dybden (Snells lov), rødt litt mer enn blått. */
vec3 realRefraction(vec2 bend, float below) {
  vec2 shift = -bend * min(below, 3.0) * 1.1;
  return vec3(texture2D(tRefraction, refractAt(shift * 1.08)).r, texture2D(tRefraction, refractAt(shift)).g,
    texture2D(tRefraction, refractAt(shift * 0.92)).b);
}
/** Speilingen: tre prøver langs helningen gir et mykere, urolig speilbilde (som småkrusninger gjør). */
vec3 realReflection(vec2 bend) {
  return (reflectAt(bend * 0.25) + reflectAt(bend * 0.6) + reflectAt(bend * 1.1)) / 3.0;
}
/** Gjenskinnet fra lommelykten i vannflaten (den sitter ved øyet, så det er der man ser rett ned). */
vec3 flashGlint(vec3 N, vec3 V) {
  if (uFlashPos.w <= 0.0) return vec3(0.0);
  vec3 H = normalize(normalize(uFlashPos.xyz - vWorld) + V);
  return flashBeam(vWorld) * pow(max(dot(N, H), 0.0), 220.0) * 1.5;
}`;
