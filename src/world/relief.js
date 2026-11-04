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
}`;

/** Uniformene for strukturen i et materiale, eller null når teksturen ikke har høydekart. */
export function reliefUniforms(map, strength) {
  if (!map || !strength) return null;
  return { relief: { value: map }, uRelief: { value: strength } };
}
