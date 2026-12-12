// Det som lever i fjellutsikten i Pool Day (world/alpine-shader.js tar det inn; verdiene settes med setAlpineWonders i
// world/landscape-alpine.js, når og hvor i core/pool-wonders.js): nordlys og stjerneskudd på himmelen, lykta på bakken om natten, bjørnen
// og skiløperen (kort som furuene), stolheisen langt borte i lia og røyk fra pipene på hyttene. Alt er av når verdiene er 0, så de andre
// stedene med fjellutsikten (Noclip 40 og 85, rom) ser ut som før. Rommet er utsiktens: x langs glasset, y opp, z ut. Trenger groundAt,
// hash og noise fra shaderen.

export const ALPINE_LIFE = /* glsl */ `
uniform float uAurora; // nordlyset (0–1)
uniform vec4 uMeteor; // stjerneskuddet: retning, høyde, vinkel på himmelen, 0–1 (−1: ingen)
uniform vec4 uLantern; // lykta: x, z, 0–1
uniform sampler2D uBearTex; // bjørnen (world/alpine-bear.js): kortet, tegnet hver ramme mens den går
uniform vec4 uBear; // x, z, 1 når den er der, 1 når kortet skal speiles
uniform vec3 uBearCard; // bredde og høyde (m), andelen under føttene
uniform vec4 uSkier; // skiløperen: x, z, 0–1, retning (±1)
uniform vec2 uLift; // stolheisen: synlig (0–1), går (0–1)
uniform float uSmoke; // røyken fra pipene (0–1)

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

// Et loddrett kort som vender mot kameraet, med bunnen i base: punktet på det (u på tvers i m, y opp i m) og t, eller t < 0.
vec3 card(vec3 ro, vec3 rd, vec3 base) {
  vec2 dir = normalize(rd.xz);
  float t = dot(base.xz - ro.xz, dir) / dot(rd.xz, dir);
  vec3 p = ro + rd * t - base;
  return vec3(dot(p.xz, vec2(-dir.y, dir.x)), p.y, t);
}

// Bjørnen: kortet fra teksturen, bare der den har farge.
void bearHit(vec3 ro, vec3 rd, inout float hit, inout int surface, inout vec3 colour) {
  if (uBear.z < 0.5) return;
  vec3 c = card(ro, rd, vec3(uBear.x, groundAt(uBear.y) - uBearCard.z * uBearCard.y - 0.06, uBear.y));
  if (c.z <= 0.0 || c.z >= hit) return;
  vec2 uv = vec2(c.x / uBearCard.x + 0.5, c.y / uBearCard.y);
  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return;
  if (uBear.w > 0.5) uv.x = 1.0 - uv.x;
  vec4 tex = texture(uBearTex, uv);
  if (tex.a > 0.5) { hit = c.z; surface = 6; colour = tex.rgb; }
}

float segDist(vec2 q, vec2 a, vec2 b) {
  vec2 ba = b - a;
  return length(q - a - ba * clamp(dot(q - a, ba) / dot(ba, ba), 0.0, 1.0));
}

// Skiløperen: en enkel skikkelse i rød jakke, foroverbøyd, med ski og staver – liten der oppe i lia.
void skierHit(vec3 ro, vec3 rd, inout float hit, inout int surface, inout vec3 colour) {
  if (uSkier.z <= 0.0) return;
  vec3 c = card(ro, rd, vec3(uSkier.x, groundAt(uSkier.y), uSkier.y));
  if (c.z <= 0.0 || c.z >= hit) return;
  vec2 q = vec2(c.x * uSkier.w, c.y);
  float jacket = min(length((q - vec2(0.08, 1.0)) / vec2(0.2, 0.36)) - 1.0, length(q - vec2(0.2, 1.42)) / 0.11 - 1.0);
  float legs = min(segDist(q, vec2(0.0, 0.72), vec2(0.18, 0.42)), segDist(q, vec2(0.18, 0.42), vec2(0.02, 0.08))) - 0.07;
  float gear = min(segDist(q, vec2(-0.85, 0.03), vec2(0.95, 0.06)) - 0.03, segDist(q, vec2(0.3, 1.0), vec2(-0.35, 0.05)) - 0.015);
  if (jacket < 0.0) { hit = c.z; surface = 7; colour = vec3(0.72, 0.1, 0.08); }
  else if (min(legs, gear) < 0.0) { hit = c.z; surface = 7; colour = vec3(0.05, 0.05, 0.07); }
}

// Avstanden fra strålen til et linjestykke a–b, og hvor langt ut langs strålen: vec2(avstand, t).
vec2 raySeg(vec3 ro, vec3 rd, vec3 a, vec3 b) {
  vec3 ba = b - a, w = ro - a;
  float B = dot(rd, ba), C = dot(ba, ba), D = dot(rd, w), E = dot(ba, w);
  float den = max(C - B * B, 1e-6);
  float s = clamp((E - B * D) / den, 0.0, 1.0);
  vec3 q = a + ba * s;
  float t = dot(q - ro, rd);
  return vec2(length(ro + rd * max(t, 0.0) - q), t);
}

// Stolheisen langt borte: kabelen oppover lia, master og stoler som går sakte opp. vec4(farge, dekning); t i lineT.
vec4 chairLift(vec3 ro, vec3 rd, float hit, out float lineT) {
  lineT = 100000.0;
  if (uLift.x <= 0.0) return vec4(0.0);
  vec3 a = vec3(-58.0, groundAt(110.0) + 9.0, 110.0), b = vec3(-8.0, groundAt(300.0) + 9.0, 300.0);
  float cover = 0.0;
  vec2 cable = raySeg(ro, rd, a, b);
  if (cable.y > 0.0 && cable.y < hit) { cover = max(cover, smoothstep(0.0009, 0.0003, cable.x / cable.y) * 0.7); lineT = cable.y; }
  for (int k = 0; k <= 6; k++) {
    vec3 top = mix(a, b, float(k) / 6.0);
    vec2 mast = raySeg(ro, rd, vec3(top.x, groundAt(top.z), top.z), top + vec3(0.0, 0.8, 0.0));
    if (mast.y > 0.0 && mast.y < hit && mast.x < 0.25) { cover = 1.0; lineT = min(lineT, mast.y); }
  }
  for (int k = 0; k < 14; k++) {
    vec3 chair = mix(a, b, fract(float(k) / 14.0 + uTime * 0.0012 * uLift.y)) - vec3(0.0, 1.6, 0.0);
    vec2 d = raySeg(ro, rd, chair, chair + vec3(0.0, 0.7, 0.0));
    if (d.y > 0.0 && d.y < hit && d.x < 0.35) { cover = 1.0; lineT = min(lineT, d.y); }
  }
  return vec4(vec3(0.06, 0.06, 0.08) * uLight, cover * uLift.x);
}

// Røyken fra pipa på en hytte (sentrum og størrelse som i shaderen): en søyle som vider seg ut, driver med vinden og blekner oppover.
// Den tetteste foran det strålen treffer, tas vare på i smoke (dekning) og smokeT.
void chimneySmoke(vec3 ro, vec3 rd, vec3 centre, vec3 size, float id, inout float smoke, inout float smokeT) {
  if (uSmoke <= 0.0 || hash(vec2(id, 31.0)) > 0.7) return;
  vec3 c = card(ro, rd, vec3(centre.x + size.x * 0.45, centre.y + size.y + 2.4, centre.z));
  if (c.z <= 0.0 || c.y < 0.0 || c.y > 14.0) return;
  float drift = c.y * c.y * 0.025 * (1.0 + uWind);
  float width = 0.25 + c.y * 0.16;
  float puff = noise(vec2(c.x * 0.7 - uTime * 0.2, c.y * 0.6 - uTime * 0.5)) * 0.6 + 0.4;
  float a = smoothstep(width, width * 0.2, abs(c.x - drift)) * (1.0 - c.y / 14.0) * puff * uSmoke * 0.55;
  if (a > smoke) { smoke = a; smokeT = c.z; }
}
`;
