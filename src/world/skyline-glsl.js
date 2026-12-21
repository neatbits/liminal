// Betongbyen i horisonten i vindusutsikten (world/skyline.js regner ut omrisset, world/skyline-material.js setter uniformene).
// Retningen er i verden: wd = retningen fra kameraet (ikke vinduets egen ramme), så byen ligger samme sted i alle vinduene.
// Bruker hash() fra world/landscape-shapes.js.
export const SKYLINE_GLSL = /* glsl */ `
#if SKYLINE == 1
uniform sampler2D uSkyline; // BINS × SLICES: topp (rad), avstand (m), fasade (0–1), trommel
uniform vec4 uCityView; // fram mot byen (x, z i verden), retningen første og siste bin dekker (rad)
uniform vec4 uCityLook; // øyet over gatene (m), disen per m, andelen tente vinduer, tiden (s)
uniform vec3 uCityStone, uCityHaze;
uniform float uCityNight; // 0 dag – 1 natt (world/flight-city.js cityDaylight)
uniform vec4 uCityLights[SKYLINE_LIGHTS]; // retning, vinkel, avstand (0 = ingen), fase
float cityAzimuth(vec3 wd) {
  vec2 f = uCityView.xy;
  return atan(dot(wd.xz, vec2(-f.y, f.x)), dot(wd.xz, f));
}
// Skiva strålen treffer (y = avstand, < 0: ingen). edge: dekningen langs toppen av byen (myk kant mot himmelen).
vec4 citySlice(float u, float el, float fwE, out float edge) {
  edge = 1.0;
  vec4 hit = vec4(-1.0);
  if (u <= 0.0 || u >= 1.0) return hit;
  float last = -1.0;
  for (int k = 0; k < SKYLINE_SLICES; k++) {
    vec4 t = texture2D(uSkyline, vec2(u, (float(k) + 0.5) / float(SKYLINE_SLICES)));
    bool valid = t.x > -0.5;
    if (valid && hit.y < 0.0 && el < t.x) hit = t;
    if (valid) last = t.x;
  }
  if (hit.y > 0.0 && hit.x == last) edge = clamp((hit.x - el) / max(fwE, 1e-5) + 0.5, 0.0, 1.0);
  return hit;
}
vec3 cityFacade(vec4 s, float az, float el, float fwA, float fwE) {
  float d = s.y, eye = uCityLook.x;
  float h = d * tan(el) + eye, top = d * tan(s.x) + eye;
  // Hvert bygg litt lysere eller mørkere (trommene litt lysere enn blokkene).
  vec3 col = uCityStone * (0.7 + 0.42 * s.z) * (s.w > 0.5 ? 1.06 : 1.0);
  col *= mix(0.6, 1.0, smoothstep(0.0, max(top, 1.0), h)); // mørkere ned mot gatene
  // Vinduene: celler på minst et par piksler (langt borte blir flere vinduer én prikk).
  float fw = max(fwA, fwE) * d;
  float cell = 2.6 * exp2(max(0.0, ceil(log2(fw * 2.0 / 2.6))));
  vec2 g = vec2(az * d, h) / vec2(cell, cell * 1.08);
  vec2 f = fract(g);
  float pane = step(0.28, f.x) * step(f.x, 0.72) * step(0.34, f.y) * step(f.y, 0.78) * step(3.0, h) * step(h, top - 1.5);
  float lit = step(1.0 - uCityLook.z, hash(floor(g) + vec2(s.z * 113.0, s.w * 7.0)));
  col *= 1.0 - pane * 0.22 * (1.0 - uCityNight);
  col *= 1.0 - 0.78 * uCityNight;
  float haze = 1.0 - exp(-d * uCityLook.y);
  haze = 1.0 - (1.0 - haze) * (1.0 - 0.85 * (1.0 - smoothstep(0.0, 50.0, h))); // disen ligger tettest nede i gatene
  col = mix(col, uCityHaze, haze);
  return col + vec3(1.0, 0.7, 0.36) * pane * lit * uCityNight * 0.85 * exp(-d * uCityLook.y * 0.45);
}
// De røde varsellysene på takene og mastene: blinker sakte, ses bare om ikke noe nærmere står foran (limit).
vec3 cityLights(float az, float el, float limit, float fwA) {
  float glow = 0.0;
  for (int i = 0; i < SKYLINE_LIGHTS; i++) {
    vec4 l = uCityLights[i];
    if (l.z <= 0.0 || l.z > limit + 40.0) continue;
    float r = max(1.3 / l.z, 1.4 * fwA);
    vec2 p = vec2(az - l.x, el - l.y) / r;
    float on = step(0.4, fract(uCityLook.w * 0.55 + l.w));
    glow += exp(-dot(p, p)) * on * exp(-l.z * uCityLook.y * 0.5);
  }
  return vec3(1.0, 0.13, 0.07) * glow * (0.6 + 1.4 * uCityNight);
}
#endif
`;
