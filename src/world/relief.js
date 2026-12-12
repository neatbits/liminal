// Struktur i flatene (materials.js): høydekartet fra teksturen (textures/relief.js) vipper normalen, så fugene, teppeluven
// og takplatene får relieff. Flatene har bakt lys uten normaler, så relieffet lyses som fra lampene i taket og litt fra
// der man står (`reliefShade`); lommelykten bruker den vippede normalen direkte (`flashlightN`, world/flashlight.js).
// Avstanden mellom prøvene følger skjermen (fwidth), så strukturen glattes ut på avstand i stedet for å flimre.

export const RELIEF_DEPTH = 0.012; // m: hvor dype fugene ser ut ved styrke 1 (overdrevet: det bakte lyset er jevnt)
export const CAVITY = 0.24; // hvor mye mørkere det laveste i høydekartet er (fuger, luv) ved styrke 1

/** Delt av alle materialene (createSharedUniforms): uDetail = 0 slår strukturen av (Effects: Reduced). */
export const DETAIL = { uDetail: { value: 1 } };

export const RELIEF_PARS = /* glsl */ `
uniform float uDetail;
/** Flatens normal (alle flater er plane), vendt mot kameraet. */
vec3 faceNormal(vec3 p, vec3 world) {
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  return dot(n, cameraPosition - world) < 0.0 ? -n : n;
}
/** Normalen med strukturen: høydekartet h i teksturkoordinatene t (én gjentakelse = size meter), styrke k. */
vec3 reliefNormal(sampler2D h, vec2 t, vec2 size, vec3 n, vec3 p, float k) {
  vec2 dt1 = dFdx(t), dt2 = dFdy(t);
  vec3 dp1 = dFdx(p), dp2 = dFdy(p);
  vec3 p2 = cross(dp2, n), p1 = cross(n, dp1);
  vec3 T = p2 * dt1.x + p1 * dt2.x;
  vec3 B = p2 * dt1.y + p1 * dt2.y;
  if (dot(T, T) < 1e-20 || dot(B, B) < 1e-20) return n;
  T = normalize(T);
  B = normalize(B);
  vec2 e = max(vec2(1.0 / 1024.0), fwidth(t));
  float hx = texture2D(h, t + vec2(e.x, 0.0)).r - texture2D(h, t - vec2(e.x, 0.0)).r;
  float hy = texture2D(h, t + vec2(0.0, e.y)).r - texture2D(h, t - vec2(0.0, e.y)).r;
  vec2 g = vec2(hx / (2.0 * e.x), hy / (2.0 * e.y)) / size; // per meter
  return normalize(n - k * ${RELIEF_DEPTH.toFixed(4)} * (g.x * T + g.y * B));
}
/** Hvor mye lysere eller mørkere relieffet gjør punktet: lys ovenfra (lampene) og litt fra øyet. */
float reliefShade(vec3 nb, vec3 n, vec3 world) {
  vec3 l = normalize(vec3(0.0, 1.0, 0.0) + normalize(cameraPosition - world) * 0.7);
  return clamp(1.0 + 2.0 * (dot(nb, l) - dot(n, l)), 0.5, 1.5);
}
/** Mørkere i fordypningene (fuger, luv) og lysere på toppene, styrke k: synes også i jevnt lys. Rundt middelhøyden, så
 *  flaten i snitt er like lys som før. */
float reliefCavity(sampler2D h, vec2 t, float k) {
  return 1.0 + ${CAVITY.toFixed(3)} * k * (texture2D(h, t).r - 0.55);
}
/** 3D-profil på gulv- og brystningslister: lys overkant som fanger taklyset og mørkere underkant. t = 0 nede, 1 oppe. */
float trimProfile(float t) {
  float topBevel = smoothstep(0.68, 0.96, t) * 0.14;
  float botShadow = (1.0 - smoothstep(0.0, 0.22, t)) * 0.14;
  float groove = exp(-pow((t - 0.55) / 0.1, 2.0)) * 0.05;
  return 1.0 + topBevel - botShadow - groove;
}
/** Svak storskala variasjon i verdenskoordinater (bryter opp teksturgjentakelse på store gulv, vegger og tak). */
vec3 macroTone(vec3 p, vec3 n) {
  vec2 q = abs(n.y) > 0.5 ? p.xz : vec2(p.x + p.z, p.y);
  float w1 = sin(q.x * 0.55 + sin(q.y * 0.41)) * cos(q.y * 0.49 - cos(q.x * 0.37));
  float w2 = sin(q.x * 1.37 - q.y * 1.13 + 2.1) * cos(q.y * 1.29 + q.x * 0.91);
  float v = w1 * 0.024 + w2 * 0.014;
  return vec3(1.0 + v, 1.0 + v * 0.95, 1.0 + v * 0.85);
}`;

/** Brystning, brystningslist og gulvlist med 3D-profil og kasteskygge (world/materials.js). */
export const TRIM_GLSL = /* glsl */ `
  float trimShade = 1.0;
  bool onTrim = false;
  #ifdef USE_MAP2
  if (vUv.y < uSplit) albedo = texture2D(map2, vUv / uTex2Size).rgb;
  #ifdef USE_TRIM
  float trimLo = uSplit - uTrimH * 0.5;
  if (abs(vUv.y - uSplit) < uTrimH * 0.5) {
    albedo = uTrimColor;
    trimShade = mix(1.0, trimProfile((vUv.y - trimLo) / max(uTrimH, 0.001)), uDetail);
    onTrim = true;
  } else if (uDetail > 0.5 && vUv.y < trimLo && vUv.y > trimLo - 0.045) {
    trimShade *= mix(0.84, 1.0, (trimLo - vUv.y) / 0.045);
  }
  #endif
  #endif
  #ifdef USE_BASE
  if (vUv.y > -0.01 && vUv.y < uBaseH) {
    albedo = uBaseColor;
    trimShade = mix(1.0, trimProfile(clamp(vUv.y / max(uBaseH, 0.001), 0.0, 1.0)), uDetail);
    onTrim = true;
  } else if (uDetail > 0.5 && vUv.y >= uBaseH && vUv.y < uBaseH + 0.025) {
    trimShade *= mix(0.92, 1.0, (vUv.y - uBaseH) / 0.025);
  }
  #endif`;

/** Uniformene for strukturen i et materiale, eller null når teksturen ikke har høydekart. */
export function reliefUniforms(map, strength) {
  if (!map || !strength) return null;
  return { relief: { value: map }, uRelief: { value: strength } };
}
