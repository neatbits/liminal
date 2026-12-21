// Variasjon i flatene (grafikkplanen, fase 3: «Delt materialshader»), i skyggeleggeren for flatene (world/surface-shader.js):
// - macroTone: et støyfelt i verdensrom i fire skalaer (ca. 4 m, 1,2 m, 0,4 m og 12 cm) endrer fargen svakt, og de
//   laveste delene av feltet er litt mørkere (håndtering, slitt gulv) – så lange vegger og store gulv ikke er like overalt.
//   Erstatter den gamle summen av noen få sinusbølger, som ga et eggekartong-mønster.
// - macroGloss: det samme feltet gjør glansen litt ujevn (blanke fliser).
// - hexTap: bryter gjentakelsen i teksturer helt uten fast struktur (STOCHASTIC: Level 0-teppet, puss, asfalt, maling, snø). Flaten deles i et trekantrutenett der hvert hjørne flytter teksturen et tilfeldig stykke, og de tre
//   nærmeste blandes (Heitz og Neyret 2018; bare forskyvning, ikke rotasjon, så striper i betongen står fortsatt loddrett).
//   Gradientene tas fra den uforskjøvne koordinaten (textureGrad), ellers får skjøtene feil mipmap-nivå og synlige linjer.
//   Høydekartet (relieffet) brytes opp på samme måte, så fuger og farge følger hverandre.
// - sheen: tekstiler (tepper) lyser litt opp i streifvinkel.
// - gridTap (grafikkplanen, fase 5: moiré-demping): i teksturer med rutenett (fliser, takplater: GRID) tones fugene til
//   flatens snittone når en celle blir mindre enn rundt 5 piksler, i stedet for å danne et grovere mønster som kryper.
// Tilfeldighetene er en heltallshash (pcg2d, Jarzynski og Olano 2020). Ren logikk (JS-delen).

/**
 * Teksturer (og variantene deres: samme navn med endelse) der gjentakelsen kan brytes: helt uten fast struktur. Ikke betongen
 * (forskalingsfuger og stagehull i et rutenett), kontorteppet (teppeflisene), sanden (ribbene) eller fliser og mønstre – der
 * ville forskyvningen kuttet fugene. Sjekk teksturen (textures/) før en ny legges til.
 */
export const STOCHASTIC = ['carpetDamp', 'plaster', 'asphalt', 'garagePaint', 'paintBeige', 'snow'];

/** Tekstiler med glans i streifvinkel: tepper. */
export const TEXTILE = /carpet/i;

/**
 * Teksturer med rutenett: hvor mange celler én gjentakelse har (langs den tetteste retningen). Blanke flater tar det fra
 * temaets gloss.grid når teksturen ikke står her.
 */
export const GRID = Object.freeze({
  ceilingTiles: 2, levelZeroCeiling: 2, mallCeiling: 2, arcadeCeiling: 4, airportCeiling: 16,
  poolTiles: 8, tileFloorGrey: 3, mallFloor: 8, schoolFloor: 8, marketFloor: 4,
});

const match = (list, key) => typeof key === 'string' && list.some((k) => key.startsWith(k));

export const isStochastic = (key) => match(STOCHASTIC, key);
/** Cellene i rutenettet til teksturen key (0 = uten rutenett); grid = temaets gloss.grid. */
export function gridOf(key, grid = 0) {
  const hit = typeof key === 'string' && Object.keys(GRID).find((k) => key.startsWith(k));
  return hit ? GRID[hit] : grid || 0;
}
export const isTextile = (key) => typeof key === 'string' && TEXTILE.test(key);

/** Legger til definene for en flate med teksturen key (world/materials.js surfaceMaterial). */
export function varyDefines(key, defines, grid = 0) {
  if (isStochastic(key)) defines.USE_HEX = '';
  else if (gridOf(key, grid) > 0) defines.GRID_CELLS = gridOf(key, grid).toFixed(1);
  if (isTextile(key)) defines.USE_SHEEN = '';
  return defines;
}

export const VARY_PARS = /* glsl */ `
uvec2 varyPcg2(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return v;
}
vec2 varyHash2(vec2 cell) { return vec2(varyPcg2(uvec2(ivec2(cell) + 65536))) * (1.0 / 4294967295.0); }
float varyNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = varyHash2(i).x, b = varyHash2(i + vec2(1.0, 0.0)).x, c = varyHash2(i + vec2(0.0, 1.0)).x, d = varyHash2(i + vec2(1.0, 1.0)).x;
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
/** Koordinatene i flatens plan: gulv og tak xz, vegger langs veggen og høyden. */
vec2 varyPlane(vec3 p, vec3 n) { return abs(n.y) > 0.5 ? p.xz : vec2(p.x + p.z, p.y); }
/** Svak variasjon i fargen i fire skalaer, og litt mørkere der feltet er lavest. Snittet er 1. */
vec3 macroTone(vec3 p, vec3 n) {
  vec2 q = varyPlane(p, n);
  float a = varyNoise(q * 0.25) - 0.5;
  float b = varyNoise(q * 0.83 + 13.7) - 0.5;
  float c = varyNoise(q * 2.6 + 41.3) - 0.5;
  float d = varyNoise(q * 8.3 + 7.1) - 0.5;
  float v = a * 0.07 + b * 0.045 + c * 0.03 + d * 0.02;
  float worn = smoothstep(-0.12, -0.42, a + b * 0.6) * 0.05; // håndtering: de laveste delene, litt mørkere og varmere
  return vec3(1.0 + v - worn * 0.9, 1.0 + v * 0.97 - worn, 1.0 + v * 0.92 - worn * 1.2);
}
/** Glansen litt ujevn over flaten (0,75–1,25). */
float macroGloss(vec3 p, vec3 n) {
  vec2 q = varyPlane(p, n);
  return 1.0 + (varyNoise(q * 0.6 + 71.0) - 0.5) * 0.5;
}
/** Trekantrutenettet for t (teksturgjentakelser): forskyvningene for de tre nærmeste hjørnene og vektene deres. */
void hexGrid(vec2 t, out vec2 o0, out vec2 o1, out vec2 o2, out vec3 w) {
  vec2 s = mat2(1.0, 0.0, -0.57735027, 1.15470054) * (t * 2.0);
  vec2 b = floor(s);
  vec3 f = vec3(fract(s), 0.0);
  f.z = 1.0 - f.x - f.y;
  vec2 v0, v1, v2;
  if (f.z > 0.0) { w = f.zyx; v0 = b; v1 = b + vec2(0.0, 1.0); v2 = b + vec2(1.0, 0.0); }
  else { w = vec3(-f.z, 1.0 - f.y, 1.0 - f.x); v0 = b + vec2(1.0); v1 = b + vec2(1.0, 0.0); v2 = b + vec2(0.0, 1.0); }
  o0 = varyHash2(v0); o1 = varyHash2(v1); o2 = varyHash2(v2);
  w = w * w * w * w; // skarpere overganger: mindre av flaten er en blanding (som ellers blir flatere)
  w /= dot(w, vec3(1.0));
}
/** Teksturen i t uten synlig gjentakelse. */
vec4 hexTap(sampler2D tex, vec2 t) {
  vec2 o0, o1, o2; vec3 w;
  hexGrid(t, o0, o1, o2, w);
  vec2 gx = dFdx(t), gy = dFdy(t);
  return textureGrad(tex, t + o0, gx, gy) * w.x + textureGrad(tex, t + o1, gx, gy) * w.y + textureGrad(tex, t + o2, gx, gy) * w.z;
}
#ifdef GRID_CELLS
/** Moiré-demping: under rundt 5 piksler per celle hentes teksturen fra en grovere mip (fullt ved 3), så fugene blir
 *  flatens jevne tone. Fotavtrykket er snittet av de to retningene, så det som er skarpt i streifvinkel får beholde noe. */
vec4 gridTap(sampler2D tex, vec2 t) {
  vec2 gx = dFdx(t), gy = dFdy(t);
  float cells = sqrt(length(gx) * length(gy)) * GRID_CELLS; // celler per piksel
  float s = 1.0 + 1.5 * smoothstep(0.2, 0.34, cells);
  return textureGrad(tex, t, gx * s, gy * s);
}
#endif
/** Lys i streifvinkel på tekstiler: luven fanger lyset når man ser langs flaten. */
vec3 sheen(vec3 albedo, vec3 lit, vec3 n, vec3 world) {
  float facing = abs(dot(n, normalize(cameraPosition - world)));
  float rim = pow(1.0 - facing, 4.0);
  return mix(albedo, vec3(dot(albedo, vec3(0.333))), 0.5) * lit * rim * 0.35;
}
/** 10 cm mikrodetalj (fase 3): fin kornstruktur som vises på nært hold (< 5 m) og tones ut før den kan flimre. */
float microDetail(vec3 p, vec3 n, float dist) {
  float near = 1.0 - smoothstep(1.5, 5.5, dist);
  if (near <= 0.001) return 1.0;
  vec2 q = varyPlane(p, n);
  float g = (varyNoise(q * 10.0 + 3.1) - 0.5) * 0.055 + (varyNoise(q * 27.0 + 19.4) - 0.5) * 0.03;
  return 1.0 + g * near;
}
/** Støv på oversider og svak kantslitasje langs konvekse/skarpe kanter (fase 3). */
vec3 dustAndEdgeWear(vec3 albedo, vec3 p, vec3 n, vec3 nb) {
  float up = smoothstep(0.65, 0.95, n.y);
  float dust = up * smoothstep(0.35, 0.85, varyNoise(p.xz * 0.42 + 5.7)) * 0.07;
  vec3 col = mix(albedo, mix(albedo, vec3(0.72, 0.71, 0.68), 0.55), dust);
  float curv = clamp((length(dFdx(nb)) + length(dFdy(nb))) * 0.45, 0.0, 1.0);
  float edge = smoothstep(0.28, 0.85, curv) * 0.065;
  return col * (1.0 + edge);
}`;
