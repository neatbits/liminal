// Blanke rør (rekkverkene): glatte normaler per hjørne (MeshData.smooth → attributtet normal) og et speilbilde av rommet og
// armaturene i taket, uten ekstra tegnepass. Armaturene slås opp i det samme kartet som glansen i flisene (world/gloss.js,
// lampGlint), så speilbildet følger blafringen og strømmen. Stål og messing farger speilbildet (metall), lakk og lakkert tre
// gir et hvitt, svakere gjenskinn. Brukes av surfaceMaterial (world/materials.js) med def.shine og def.smooth.
import * as THREE from 'three';

/** Overflatene: amount = hvor blank, metal = 1 når speilbildet får metallets farge, rough = hvor bredt glansen sprer seg. */
export const FINISHES = {
  steel: { amount: 0.75, metal: 1, rough: 0.35 },
  brass: { amount: 0.8, metal: 1, rough: 0.3 },
  paint: { amount: 0.28, metal: 0, rough: 0.6 },
  wood: { amount: 0.16, metal: 0, rough: 0.85 },
};

export const SMOOTH_VERT_PARS = /* glsl */ `
#ifdef USE_SMOOTH
varying vec3 vSmooth;
#endif`;

export const SMOOTH_VERT = /* glsl */ `
#ifdef USE_SMOOTH
vSmooth = normal;
#endif`;

/** Etter at n og nb er regnet ut fra flaten: den glatte normalen i stedet. Flater uten normaler (MeshData uten smooth) beholder
 *  flatens egen: en nullvektor kan ikke normaliseres, og NaN derfra gjør hele bildet svart i etterbehandlingen. */
export const SMOOTH_FRAG = /* glsl */ `
#ifdef USE_SMOOTH
if (dot(vSmooth, vSmooth) > 0.0001) {
  n = normalize(vSmooth);
  nb = n;
}
#endif`;

export const SHINE_PARS = /* glsl */ `
#ifdef USE_SMOOTH
varying vec3 vSmooth;
#endif
#ifdef USE_SHINE
uniform vec3 uShine; // blankhet, metall (0–1), ruhet
vec3 shine(vec3 col, vec3 albedo, vec3 n, vec3 light) {
  vec3 V = normalize(cameraPosition - vWorld); // verdenskoordinater: i Noclip er områdene flyttet (vPos er lokal)
  vec3 N = dot(n, V) < 0.0 ? -n : n;
  vec3 R = reflect(-V, N);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
  float f = mix(0.04 + 0.96 * fres, 0.62 + 0.38 * fres, uShine.y); // metall speiler mye også rett forfra
  // Rommet rundt: boksprojisert sone-refleksjon (view3d/zone-probe.js) når den er på, ellers myk tak/gulv-gradient.
  vec3 env = light * mix(0.16, 1.1, smoothstep(-0.45, 0.8, R.y));
  if (uEnvOn > 0.5) {
    vec3 probed = sampleZoneEnv(vWorld, R);
    env = mix(probed, env, uShine.z * 0.55);
  }
  // Spekulær kantutjevning (grafikkplanen, fase 5; Kaplanyan 2016, Tokuyoshi og Kaplanyan 2021): hvor mye normalen
  // endrer seg over pikselen legges til ruheten (alpha²), så et rør tynnere enn en piksel får et bredere, svakere høylys
  // i stedet for å gnistre. Eksponentene regnes om via alpha² ≈ 2 / (n + 2), og høyden følger så lyset blir det samme.
  vec3 dx = dFdx(N), dy = dFdy(N);
  float spread = min(0.25, 0.5 * (dot(dx, dx) + dot(dy, dy)));
  float nSoft = mix(28.0, 5.0, uShine.z), nSharp = 90.0;
  float nSoft2 = 2.0 / (2.0 / (nSoft + 2.0) + spread) - 2.0, nSharp2 = 2.0 / (2.0 / (nSharp + 2.0) + spread) - 2.0;
  // Skarpe speilbilder av armaturene og en myk glans ovenfra (lampene samlet), smalere jo blankere.
  float soft = pow(max(R.y, 0.0), nSoft2) * (nSoft2 + 1.0) / (nSoft + 1.0);
  float sharp = pow(max(R.y, 0.0), nSharp2) * (nSharp2 + 1.0) / (nSharp + 1.0) * uShine.y; // den skarpe lysstripen langs et blankt metallrør
  vec3 glint = lampGlint(vPos, N, V, spread * 0.5) * mix(2.2, 0.8, uShine.z) + light * (soft * 0.8 + sharp * 1.6);
  vec3 tint = mix(vec3(1.0), albedo * 1.5 + 0.06, uShine.y);
  vec3 refl = mix(env * 0.35, env, uShine.y) + glint;
  return col * (1.0 - uShine.x * uShine.y * 0.6) + refl * tint * f * uShine.x * uBoost;
}
#endif`;

export const SHINE_APPLY = /* glsl */ `
#ifdef USE_SHINE
col = shine(col, albedo, nb, lit);
#endif`;

/** Legger glansen og de glatte normalene i materialet (krever lampekartet i shared: world/gloss.js createGlossUniforms). */
export function applyShine(def, shared, defines, uniforms) {
  if (def.smooth) defines.USE_SMOOTH = '';
  const f = typeof def.shine === 'string' ? FINISHES[def.shine] : def.shine;
  if (!f || !shared.uLamps) return;
  defines.USE_SHINE = '';
  uniforms.uShine = { value: new THREE.Vector3(f.amount, f.metal, f.rough) };
}
