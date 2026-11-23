// Utsikten i Pool Day (world/landscape-alpine.js): som de andre utsiktene (landscape-shader.js) treffer kamerastrålen analytiske
// former i glasset – her en snøbakke som stiger jevnt bort fra glassveggen, granholt og hytter i lia – og over ryggen ligger panoramaet
// (Lago d'Isola, Poly Haven, CC0): fjellene, skogen og himmelen. Tiden på døgnet farger panoramaet (uPanoTint), legger skumrings- og
// natthimmelen over himmelen i det (uSkyMix, bare der bildet er himmel) og tenner vinduene i hyttene (uCabins). Rommet: x langs
// veggen, y opp, z ut fra glasset.
import { LANDSCAPE_SHAPES } from './landscape-shapes.js';

/** Bakken utenfor (m): ved veggen, hvor den begynner å stige, stigningen og hvor høyt ryggen ligger. */
/** Kortene med furuene (world/alpine-pines.js): bredde over høyde, som rutene i bildet. */
export const PINE_ASPECT = 0.5;

export const ALPINE = { GROUND: -1.2, RISE: 24, SLOPE: 0.075, RIDGE: 24, CROP: [0.12, 0.42], NORTH: 0.7 };

export const ALPINE_FRAGMENT = /* glsl */ `
uniform sampler2D uPano;
uniform vec3 uSkyTop, uSkyBottom, uLight, uSun, uPanoTint;
uniform float uGain, uSkyMix, uNight, uCabins;
uniform float uSnow, uWind, uSnowHaze, uTime; // snøværet (kontrollbordet i Pool Day): tetthet, vind, dis, tid
uniform sampler2D uPines; // furuene sett fra siden, tre ruter (world/alpine-pines.js)
uniform float uPinesOn; // 1 når bildet er klart: kort i stedet for kjegler
// Det sjeldne om natten i Pool Day (core/pool-wonders.js): nordlyset (0–1), stjerneskuddet (retning, høyde, vinkel, 0–1; −1: ingen)
// og lykta på bakken (x langs glasset, z ut, 1 når den er der).
uniform float uAurora;
uniform vec4 uMeteor, uLantern;
// Bjørnen om dagen (world/alpine-bear.js): kortet (tegnet hver ramme mens den går), uBear = x, z, 1 når den er der, 1 når den skal speiles;
// uBearCard = bredde og høyde (m) og andelen under føttene.
uniform sampler2D uBearTex;
uniform vec4 uBear;
uniform vec3 uBearCard;
varying vec3 vWorld;
${LANDSCAPE_SHAPES}
const float GROUND = ${ALPINE.GROUND.toFixed(2)}, RISE = ${ALPINE.RISE.toFixed(1)}, SLOPE = ${ALPINE.SLOPE.toFixed(3)}, RIDGE = ${ALPINE.RIDGE.toFixed(1)};
const float TOP = RISE + RIDGE / SLOPE; // ryggen

float groundAt(float z) { return GROUND + SLOPE * clamp(z - RISE, 0.0, RIDGE / SLOPE); }

// En loddrett kjegle med toppen i apex, høyde h og radius r nederst: avstanden langs strålen, eller 100000.
float coneHit(vec3 ro, vec3 rd, vec3 apex, float h, float r, out vec3 normal) {
  vec3 o = ro - apex;
  float k = r / h, k2 = k * k;
  float a = rd.x * rd.x + rd.z * rd.z - k2 * rd.y * rd.y;
  float b = 2.0 * (o.x * rd.x + o.z * rd.z - k2 * o.y * rd.y);
  float c = o.x * o.x + o.z * o.z - k2 * o.y * o.y;
  float det = b * b - 4.0 * a * c;
  normal = vec3(0.0, 1.0, 0.0);
  if (det < 0.0 || abs(a) < 1e-6) return 100000.0;
  float s = sqrt(det);
  for (int i = 0; i < 2; i++) {
    float t = (-b + (i == 0 ? -s : s)) / (2.0 * a);
    float y = o.y + rd.y * t;
    if (t > 0.0 && y <= 0.0 && y >= -h) {
      vec3 p = o + rd * t;
      float l = max(length(p.xz), 1e-4);
      normal = normalize(vec3(p.x / l, k, p.z / l));
      return t;
    }
  }
  return 100000.0;
}

float stars(vec3 V) {
  vec3 d = V * 260.0;
  float r = fract(sin(dot(floor(d), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  return step(0.9975, r) * smoothstep(0.05, 0.25, V.y) * smoothstep(0.42, 0.0, length(fract(d) - 0.5)) * (0.5 + 1.2 * fract(r * 97.0));
}

// Snøfnugg i fire lag (plan 3–40 m ut fra glasset): hvert lag er et rutenett der noen ruter (etter uSnow) har et fnugg som faller og
// driver med vinden. Nærmere lag har større og færre fnugg. Bare foran det strålen treffer (hit).
float flakes(vec3 ro, vec3 rd, float hit) {
  if (uSnow <= 0.0 || rd.z <= 0.0) return 0.0;
  float a = 0.0;
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float t = (3.0 + fk * fk * 2.6 + fk * 4.0 - ro.z) / rd.z;
    if (t <= 0.0 || t > hit) continue;
    vec3 p = ro + rd * t;
    float cell = 0.5 + fk * 0.45;
    vec2 q = vec2(p.x - uWind * uTime * (1.0 + 0.25 * fk) + sin(p.y * 0.8 + uTime * 0.7 + fk) * 0.25, p.y + uTime * (0.75 + 0.2 * fk + uWind * 0.15));
    vec2 c = floor(q / cell);
    if (hash(c + fk * 17.0) > uSnow) continue;
    vec2 o = vec2(hash(c + 3.1), hash(c + 7.7)) - 0.5;
    float r = length((fract(q / cell) - 0.5 - o * 0.6) * cell);
    float size = 0.045 + fk * 0.018;
    a += smoothstep(size, size * 0.25, r) * (1.0 - fk * 0.18);
  }
  return clamp(a, 0.0, 1.0);
}

// Panoramaet i verdensretningen V: midt i nordveggen (−z) står fjelltoppene (u = ${ALPINE.NORTH}).
vec3 pano(vec3 V) {
  float u = fract(${ALPINE.NORTH.toFixed(3)} + atan(V.x, -V.z) / 6.2831853);
  float v = 0.5 - asin(clamp(V.y, -1.0, 1.0)) / 3.1415927;
  vec2 uv = vec2(u, 1.0 - clamp((v - ${ALPINE.CROP[0].toFixed(3)}) / ${ALPINE.CROP[1].toFixed(3)}, 0.002, 0.998));
  float ub = fract(u + 0.5); // sømmen i u: derivertene fra den som er sammenhengende (som world/sky-dome.js)
  vec2 dx = vec2(abs(dFdx(u)) < abs(dFdx(ub)) ? dFdx(u) : dFdx(ub), dFdx(uv.y));
  vec2 dy = vec2(abs(dFdy(u)) < abs(dFdy(ub)) ? dFdy(u) : dFdy(ub), dFdy(uv.y));
  return textureGrad(uPano, uv, dx, dy).rgb;
}

// Nordlyset: grønne forheng med fiolett i toppen, en bølgende underkant og striper som driver sakte.
vec3 aurora(vec3 V) {
  if (uAurora <= 0.0 || V.y <= 0.0) return vec3(0.0);
  float az = atan(V.x, -V.z), el = asin(clamp(V.y, 0.0, 1.0));
  float edge = 0.3 + 0.07 * sin(az * 2.3 + uTime * 0.04) + 0.04 * sin(az * 6.1 - uTime * 0.07);
  float rays = 0.45 + 0.55 * noise(vec2(az * 38.0 + uTime * 0.05, uTime * 0.12));
  float body = smoothstep(edge - 0.015, edge + 0.03, el) * exp(-max(el - edge, 0.0) * 6.0);
  vec3 colour = mix(vec3(0.12, 0.9, 0.42), vec3(0.45, 0.18, 0.75), smoothstep(0.05, 0.35, el - edge));
  return colour * body * rays * uAurora * 0.38;
}

// Stjerneskuddet: et kort strøk med hale, i retning/høyde på himmelen.
float meteor(vec3 V) {
  if (uMeteor.w < 0.0) return 0.0;
  vec2 q = vec2(atan(V.x, -V.z), asin(clamp(V.y, -1.0, 1.0)));
  vec2 dir = vec2(cos(uMeteor.z), sin(uMeteor.z));
  vec2 d = q - (uMeteor.xy + dir * uMeteor.w * 0.3);
  float behind = dot(d, -dir), across = abs(dot(d, vec2(-dir.y, dir.x)));
  float tail = 0.01 + 0.09 * uMeteor.w;
  return step(0.0, behind) * (1.0 - smoothstep(0.0, tail, behind)) * smoothstep(0.003, 0.0, across) * sin(3.14159 * uMeteor.w);
}

// Tiden på døgnet: landet i bildet får lyset (uPanoTint); himmelen i bildet byttes mot skumringen og natten (uSkyMix).
vec3 graded(vec3 p, vec3 V) {
  float sky = smoothstep(0.04, 0.16, p.b - p.r) * smoothstep(0.22, 0.4, p.b);
  vec3 gradient = mix(uSkyBottom, uSkyTop, sqrt(clamp(V.y * 2.5, 0.0, 1.0))) + vec3(0.85, 0.9, 1.0) * stars(V) * uNight;
  gradient += aurora(V) + vec3(1.0, 0.97, 0.9) * meteor(V) * 1.6;
  return mix(p * uPanoTint, mix(p * uPanoTint, gradient, uSkyMix), sky);
}

void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 along = vec3(-n.z, 0.0, n.x), outside = -n;
  vec3 delta = vWorld - cameraPosition;
  vec3 V = normalize(delta);
  vec3 ro = vec3(dot(cameraPosition, along), cameraPosition.y, dot(cameraPosition - vWorld, outside));
  vec3 rd = normalize(vec3(dot(delta, along), delta.y, dot(delta, outside)));
  vec3 horizon = graded(pano(normalize(vec3(V.x, 0.03, V.z))), V); // disen: bildet rett over horisonten i samme retning
  float hit = 100000.0;
  int surface = 0; // 0 himmel/bildet, 1 snø, 2 hyttevegg, 3 hyttetak, 4 gran (kjegler), 5 furu (kort), 6 bjørnen
  vec3 sp = vec3(0.0), sn = vec3(0.0, 1.0, 0.0);
  float sid = 0.0;
  // Snøbakken: flat inn mot glasset, så jevnt opp til ryggen.
  if (rd.y < 0.0) {
    float t = (GROUND - ro.y) / rd.y;
    if (t > 0.0 && ro.z + rd.z * t < RISE) { hit = t; surface = 1; }
  }
  float den = rd.y - SLOPE * rd.z;
  if (den < 0.0) {
    float t = (GROUND + SLOPE * (ro.z - RISE) - ro.y) / den;
    float z = ro.z + rd.z * t;
    if (t > 0.0 && t < hit && z >= RISE && z <= TOP) { hit = t; surface = 1; }
  }
  // Granholt i lia, tettest i holtene (støyen): de snødekte furuene som loddrette kort som vender mot kameraet (en av tre, etter treet),
  // eller – til bildet er klart – smale trær av to kjegler (den øverste smalere).
  vec3 pine = vec3(0.0);
  for (int row = 0; row < 6; row++) {
    float z = 46.0 + float(row) * 23.0;
    float xAt = ro.x + rd.x * (z - ro.z) / max(rd.z, 0.0001);
    float cell = floor(xAt / 6.0);
    for (int c = -1; c <= 1; c++) {
      float id = cell + float(c), h = hash(vec2(id, float(row) + 3.0));
      if (h > 0.62 - 0.4 * noise(vec2(id * 0.35, float(row) * 3.0))) continue;
      float tall = 7.0 + h * 8.0, wide = tall * (0.2 + h * 0.05);
      vec3 base = vec3((id + 0.2 + h * 0.6) * 6.0, groundAt(z) - 0.3, z + (h - 0.5) * 8.0);
      if (uPinesOn > 0.5) {
        vec2 dir = normalize(rd.xz);
        float t = dot(base.xz - ro.xz, dir) / dot(rd.xz, dir);
        if (t <= 0.0 || t >= hit) continue;
        vec3 p = ro + rd * t - base;
        vec2 uv = vec2(dot(p.xz, vec2(-dir.y, dir.x)) / (tall * ${PINE_ASPECT.toFixed(2)}) + 0.5, p.y / tall);
        if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) continue;
        float kind = floor(fract(h * 7.31) * 3.0);
        vec4 tex = texture(uPines, vec2((kind + uv.x) / 3.0, uv.y));
        if (tex.a < 0.5) continue;
        hit = t; surface = 5; pine = tex.rgb;
        continue;
      }
      if (boxHit(ro, rd, base + vec3(0.0, tall * 0.5, 0.0), vec3(wide, tall * 0.5, wide)) >= hit) continue;
      vec3 nrm;
      float t = coneHit(ro, rd, base + vec3(0.0, tall * 0.62, 0.0), tall * 0.55, wide, nrm);
      if (t < hit) { hit = t; surface = 4; sp = ro + rd * t - base; sn = nrm; sid = id; }
      t = coneHit(ro, rd, base + vec3(0.0, tall, 0.0), tall * 0.5, wide * 0.68, nrm);
      if (t < hit) { hit = t; surface = 4; sp = ro + rd * t - base; sn = nrm; sid = id; }
    }
  }
  // Hyttene: lave tømmerhus med saltak i lia, noen med lys i vinduene når det mørkner.
  for (int row = 0; row < 3; row++) {
    float z = 64.0 + float(row) * 52.0;
    float spacing = 30.0 + float(row) * 8.0;
    float xAt = ro.x + rd.x * (z - ro.z) / max(rd.z, 0.0001);
    float cell = floor(xAt / spacing);
    for (int c = -1; c <= 1; c++) {
      float id = cell + float(c), h = hash(vec2(id, float(row) + 11.0));
      if (h > 0.55) continue;
      vec3 size = vec3(3.2 + h * 2.0, 1.5 + h * 0.4, 2.6 + h * 1.2);
      vec3 centre = vec3((id + 0.25 + h * 0.5) * spacing, groundAt(z) + size.y - 0.4, z);
      float t = boxHit(ro, rd, centre, size);
      if (t < hit) { hit = t; surface = 2; sp = ro + rd * t - centre; sn = boxNormal(sp / size); sid = id * 7.0 + float(row); }
      vec3 roof = centre + vec3(0.0, size.y, 0.0);
      float rise = 2.0 + h * 0.8;
      t = roofHit(ro, rd, roof, size.xz + vec2(0.45), rise);
      if (t < hit) {
        vec3 p = ro + rd * t - roof;
        hit = t; surface = 3; sp = p;
        sn = abs(p.z) > size.z + 0.4 ? vec3(0.0, 0.0, sign(p.z)) : normalize(vec3(sign(p.x) * rise / (size.x + 0.45), 1.0, 0.0));
      }
    }
  }
  // Bjørnen: et kort som furuene, bare utenfor glasset mot nord (ellers kom den også i vinduene mot øst).
  vec3 bear = vec3(0.0);
  if (uBear.z > 0.5 && n.z > 0.7) {
    vec3 base = vec3(uBear.x, groundAt(uBear.y) - uBearCard.z * uBearCard.y - 0.06, uBear.y);
    vec2 dir = normalize(rd.xz);
    float t = dot(base.xz - ro.xz, dir) / dot(rd.xz, dir);
    if (t > 0.0 && t < hit) {
      vec3 p = ro + rd * t - base;
      vec2 uv = vec2(dot(p.xz, vec2(-dir.y, dir.x)) / uBearCard.x + 0.5, p.y / uBearCard.y);
      if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
        if (uBear.w > 0.5) uv.x = 1.0 - uv.x;
        vec4 tex = texture(uBearTex, uv);
        if (tex.a > 0.5) { hit = t; surface = 6; bear = tex.rgb; }
      }
    }
  }
  vec3 col;
  float sun = max(0.0, dot(sn, uSun));
  if (surface == 0) col = graded(pano(V), V);
  else if (surface == 1) {
    vec3 p = ro + rd * hit;
    float drift = noise(p.xz * 0.06) * 0.6 + noise(p.xz * 0.21) * 0.4;
    vec3 snow = vec3(0.86, 0.9, 0.96) * (0.82 + drift * 0.18);
    col = snow * uLight * (0.72 + 0.35 * max(0.0, uSun.y));
    col = mix(col, horizon, smoothstep(0.45, 1.0, (p.z - RISE) / (TOP - RISE))); // lia går over i bildet ved ryggen
  } else if (surface == 2) {
    float grain = noise(vec2(sp.y * 9.0, sp.x * 0.8 + sp.z * 0.8)); // stokkene
    col = vec3(0.24, 0.15, 0.09) * (0.8 + grain * 0.3) * uLight * (0.55 + 0.45 * sun);
    // Vinduer: to per side, lyst om kvelden i noen av husene (hver tennes på sitt tidspunkt).
    vec3 q = sp / vec3(3.2, 1.5, 2.6);
    float across = abs(sn.z) > 0.5 ? q.x : q.z;
    float win = step(0.25, abs(across)) * step(abs(across), 0.68) * step(-0.25, q.y) * step(q.y, 0.42);
    float lit = step(hash(vec2(sid, 5.0)) * 0.85 + 0.1, uCabins) * step(hash(vec2(sid, 9.0)), 0.8);
    col = mix(col, mix(vec3(0.08, 0.09, 0.11) * uLight, vec3(1.0, 0.62, 0.3) * 2.6, lit), win * step(abs(sn.y), 0.5));
  } else if (surface == 3) col = vec3(0.9, 0.93, 0.98) * uLight * (0.6 + 0.45 * sun); // snø på taket
  else if (surface == 5) col = pine * uLight * (0.7 + 0.35 * max(0.0, uSun.y)); // furuene (bildet har skyggene)
  else if (surface == 6) col = bear * uLight; // bjørnen (lyset ovenfra er i kortet)
  else {
    float needles = noise(sp.xz * 3.0 + sp.y * 2.0);
    float snowy = smoothstep(0.62, 0.95, needles + fract(sp.y * 1.3) * 0.35); // snø i flekker oppå greinene
    col = mix(vec3(0.04, 0.075, 0.05) * (0.7 + needles * 0.5), vec3(0.8, 0.85, 0.92), snowy * 0.5) * uLight * (0.55 + 0.45 * sun);
  }
  // Lykta: en varm prikk med en glorie, og en lysflekk på snøen rundt den.
  if (uLantern.z > 0.0) {
    vec3 L = vec3(uLantern.x, groundAt(uLantern.y) + 1.1, uLantern.y);
    if (surface == 1) col += vec3(1.0, 0.7, 0.4) * 0.22 * exp(-dot((ro + rd * hit - L).xz, (ro + rd * hit - L).xz) / 9.0) * uLantern.z;
    float t = dot(L - ro, rd);
    if (t > 0.0 && t < hit + 2.0) {
      float ang = length(ro + rd * t - L) / t;
      col += vec3(1.0, 0.78, 0.45) * (smoothstep(0.0012, 0.0, ang) * 2.5 + exp(-ang * 260.0) * 0.35) * uLantern.z;
    }
  }
  if (surface != 0) col = mix(col, horizon, 1.0 - exp(-hit * 0.0035 * (1.0 + uSnowHaze * 6.0))); // disen, tettere i snøvær
  vec3 snowLight = vec3(0.92, 0.94, 0.97) * (uLight * 0.85 + 0.08);
  col = mix(col, snowLight * 0.9, uSnowHaze * (surface == 0 ? 0.55 : 0.25)); // i storm: grått, fjellene blir borte
  col = mix(col, snowLight, flakes(ro, rd, hit));
  gl_FragColor = vec4(col * uGain, 1.0);
}`;
