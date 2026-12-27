// Windows of the concrete city (world/basement-city-surfaces.js): each opening is set into the concrete with a lit or shadowed reveal,
// the glass reflects the sky at grazing angles, and behind it is one of 44 distinct 3D rooms (+ rare Tall One room) read from the
// 22 × 45 DataTexture uRoomTex (world/city-rooms-tex.js) in a single tiny loop – fast GPU compile on ANGLE/D3D11.
// Needs CITY_SKY (the sky colour the glass reflects), CITY_TIME (seconds) and uniform sampler2D uRoomTex.
import { ROOM_TEX_W, ROOM_TEX_H } from './city-rooms-tex.js';

export const CITY_WINDOWS = /* glsl */ `
uniform sampler2D uRoomTex;
const float CITY_REVEAL = 0.3; // m from the wall face to the glass
const vec3 CITY_LAMP = vec3(1.0, 0.71, 0.4);

vec4 roomTex(float col, float row) {
  return texture2D(uRoomTex, vec2((col + 0.5) / ${ROOM_TEX_W}.0, (row + 0.5) / ${ROOM_TEX_H}.0));
}

// The room behind the glass. o: point on glass in room metres (x across cell, y up from floor, z = 0),
// d: view direction (z into room), C: cell, seed: room seed, lit: 0 or 1. Returns colour; emit gets lamp light.
vec3 cityRoom(vec3 o, vec3 d, vec2 C, float seed, float lit, inout vec3 emit) {
  float depth = 3.2 + 3.0 * hash(vec2(seed, 1.7));
  vec3 sd = vec3(abs(d.x) < 1e-5 ? 1e-5 : d.x, abs(d.y) < 1e-5 ? 1e-5 : d.y, d.z);
  vec3 t = vec3(
    sd.x > 0.0 ? (C.x - o.x) / sd.x : -o.x / sd.x,
    sd.y > 0.0 ? (C.y - 0.05 - o.y) / sd.y : -o.y / sd.y,
    depth / sd.z);
  float k = min(min(t.x, t.y), t.z);
  vec3 h = o + d * k;
  int hitWall = k == t.y ? (sd.y < 0.0 ? 0 : 1) : (k == t.x ? 2 : 3);
  vec3 n = hitWall == 0 ? vec3(0.0, 1.0, 0.0) : hitWall == 1 ? vec3(0.0, -1.0, 0.0)
    : hitWall == 2 ? vec3(sd.x > 0.0 ? -1.0 : 1.0, 0.0, 0.0) : vec3(0.0, 0.0, -1.0);

  float row = hash(vec2(seed, 41.7)) < 0.012 ? ${ROOM_TEX_H - 1}.0 : floor(hash(vec2(seed, 19.3)) * ${ROOM_TEX_H - 1}.0);
  vec4 m0 = roomTex(0.0, row), m1 = roomTex(1.0, row), m2 = roomTex(2.0, row), m3 = roomTex(3.0, row);
  float fp = floor(m0.a * 255.0 + 0.5), wp = floor(m1.a * 255.0 + 0.5);
  float fluor = m2.a * 255.0, boxCount = floor(m3.a * 255.0 + 0.5);
  vec3 lampCol = m3.rgb, surf = m1.rgb, objEmit = vec3(0.0);

  // Floor, ceiling and wall finishes from metadata.
  if (hitWall == 0) {
    surf = m0.rgb;
    if (fp > 4.5) {
      bool pool = h.x > 0.35 && h.x < C.x - 0.35 && h.z > 0.7 && h.z < depth - 0.45;
      float rip = 0.9 + 0.1 * sin(h.x * 9.0 + h.z * 7.0 + CITY_TIME * 1.6);
      if (pool) { surf = vec3(0.14, 0.46, 0.52) * rip; objEmit = vec3(0.07, 0.3, 0.38) * lit * rip; }
    } else if (fp > 3.5 && abs(h.x - C.x * 0.5) < 0.85 && abs(h.z - depth * 0.55) < 0.9) surf = vec3(0.46, 0.34, 0.3);
    else if (fp > 2.5) surf *= 0.9 + 0.1 * step(0.06, fract(h.x * 4.0)) * step(0.06, fract(h.z * 4.0));
    else if (fp > 1.5) surf *= mix(0.84, 1.12, mod(floor(h.x * 2.2) + floor(h.z * 2.2), 2.0));
    else if (fp > 0.5) surf *= 0.9 + 0.1 * step(0.5, fract(h.x * 5.0));
  } else if (hitWall == 1) {
    surf = m2.rgb;
  } else {
    if (wp > 0.5 && wp < 1.5) surf *= 0.88 + 0.12 * step(0.06, fract(h.x * 4.5)) * step(0.06, fract(h.y * 4.5));
    else if (wp > 1.5 && wp < 2.5 && h.y < 1.1) surf *= vec3(0.82, 0.88, 0.88);
    if (hitWall == 3) {
      float dx = abs(h.x - C.x * 0.5);
      if (wp > 6.5 && dx < 0.48 && h.y < 2.25) { surf = vec3(0.72, 0.68, 0.6); objEmit = vec3(0.76, 0.68, 0.54) * mix(0.28, 0.55, lit); }
      else if (wp > 5.5 && wp < 6.5 && dx < 0.56 && h.y < 2.15) surf = dx < 0.025 ? vec3(0.12) : vec3(0.46, 0.48, 0.5);
      else if (wp > 4.5 && wp < 5.5 && dx < 0.92 && h.y > 0.95 && h.y < 1.95) surf = vec3(0.16, 0.28, 0.21);
      else if (wp > 3.5 && wp < 4.5 && dx < 0.82 && h.y > 1.05 && h.y < 2.0) surf = vec3(0.82, 0.84, 0.86);
      else if (wp > 2.5 && wp < 3.5 && dx < 0.52 && abs(h.y - 1.6) < 0.32) surf = vec3(0.32, 0.38, 0.42);
    }
  }

  // Up to 6 3D furniture/architectural boxes from uRoomTex (1 unified ray-AABB loop).
  vec3 dim = vec3(C.x, 3.0, depth), inv = 1.0 / sd;
  for (int i = 0; i < 6; i++) {
    if (float(i) >= boxCount) break;
    float base = 4.0 + float(i) * 3.0;
    vec4 b0 = roomTex(base, row), b1 = roomTex(base + 1.0, row), b2 = roomTex(base + 2.0, row);
    vec3 a = (b0.rgb * dim - o) * inv, b = (b1.rgb * dim - o) * inv;
    vec3 near = min(a, b), far = max(a, b);
    float t0 = max(max(near.x, near.y), near.z), t1 = min(min(far.x, far.y), far.z);
    if (t1 < max(t0, 0.0) || t0 >= k) continue;
    k = max(t0, 0.0);
    h = o + d * k;
    n = -sign(sd) * step(near.yzx, near.xyz) * step(near.zxy, near.xyz);
    surf = b2.rgb;
    float emMode = floor(b0.a * 255.0 + 0.5), emAmt = b1.a * 2.0, pat = floor(b2.a * 255.0 + 0.5);
    objEmit = emMode > 2.5 ? b2.rgb * emAmt * mix(0.32, 1.0, lit)
      : emMode > 1.5 ? b2.rgb * emAmt * lit
      : emMode > 0.5 ? lampCol * emAmt * lit : vec3(0.0);
    if (pat > 0.5) {
      if (pat < 1.5 && n.z < -0.5) surf = fract(h.y * 2.8) < 0.14 ? b2.rgb : mix(vec3(0.42, 0.22, 0.18), vec3(0.22, 0.34, 0.4), hash(vec2(floor(h.x * 11.0), floor(h.y * 2.8) + seed)));
      else if (pat < 2.5) surf = fract(h.y * 2.5) < 0.15 ? vec3(0.38, 0.4, 0.4) : mix(vec3(0.66, 0.58, 0.44), b2.rgb, step(0.5, fract(h.z * 5.0 + seed)));
      else if (pat < 3.5 && n.z < -0.5) {
        float lr = step(0.76, fract(h.y * 7.0)) * step(0.82, fract(h.x * 13.0));
        float bl = step(0.45, sin(CITY_TIME * 4.0 + floor(h.y * 7.0) * 19.0 + seed * 31.0));
        objEmit = mix(vec3(0.15, 0.95, 0.35), vec3(1.0, 0.45, 0.12), step(0.75, hash(vec2(floor(h.y * 7.0), seed)))) * lr * (0.45 + 0.55 * bl);
      } else if (pat < 4.5 && n.z < -0.5) {
        float u = fract(h.x * 1.38) - 0.5;
        if (length(vec2(u * 0.72, h.y - 0.45)) < 0.2) surf = vec3(0.14, 0.18, 0.21);
      } else if (pat < 5.5 && n.z < -0.5 && (fract(h.x * 2.6) < 0.06 || (h.y > 1.65 && h.y < 1.88 && fract(h.y * 18.0) < 0.4))) surf = vec3(0.16, 0.22, 0.22);
      else if (pat < 6.5 && n.z < -0.5 && fract(h.x * 2.1) > 0.12 && fract(h.x * 2.1) < 0.88 && fract(h.y * 2.4) > 0.14 && fract(h.y * 2.4) < 0.86) {
        surf = vec3(0.32, 0.42, 0.46); objEmit = vec3(0.42, 0.68, 0.78) * mix(0.35, 0.95, lit);
      } else if (pat < 7.5) surf = mix(vec3(0.24, 0.26, 0.32), vec3(0.58, 0.52, 0.44), hash(vec2(floor(h.z * 9.0), seed + 3.0)));
      else if (pat < 8.5) {
        float yb = fract(h.y * 1.6);
        surf = yb < 0.18 ? vec3(0.45) : vec3(0.18, 0.42, 0.22);
        if (yb > 0.86) objEmit = vec3(0.88, 0.62, 0.96) * lit;
      } else if (pat < 9.5 && n.z < -0.5) {
        if (h.y > 0.18 && h.y < 0.3) surf = mix(vec3(0.86, 0.72, 0.12), vec3(0.14), step(0.5, fract((h.x + h.y) * 5.0)));
        else if (h.y > 1.72 && h.y < 1.8 && fract(h.x * 2.5) > 0.78) objEmit = vec3(1.0, 0.35, 0.12) * 0.85;
      } else if (pat >= 9.5) surf = fract(h.x * 9.0) < 0.35 ? b2.rgb : vec3(0.38, 0.4, 0.42);
    }
  }

  float ao = (0.78 + 0.22 * smoothstep(0.0, 0.35, min(h.y, C.y - h.y))) * (0.86 + 0.14 * smoothstep(0.0, 0.32, min(h.x, C.x - h.x)));
  float shade = 0.74 + 0.22 * max(n.y, 0.0) + 0.12 * max(-n.z, 0.0) - 0.1 * max(-n.y, 0.0);
  vec3 col = surf * shade * ao * (0.07 + 0.32 * exp(-h.z * 0.42)) * mix(vec3(1.0), uStone * 1.25, 0.3);
  emit += objEmit;
  if (lit > 0.5) {
    vec3 lamp = vec3(C.x * 0.5, C.y - 0.18, depth * 0.48);
    emit += surf * shade * ao * lampCol * (1.22 / (1.0 + 0.15 * dot(h - lamp, h - lamp)));
    if (hitWall == 1 && k == t.y && abs(h.x - C.x * 0.5) < (fluor > 0.5 ? 0.14 : 0.2) && abs(h.z - depth * 0.48) < (fluor > 0.5 ? 0.75 : 0.2)) {
      emit += lampCol * (fluor > 0.5 ? 1.55 : 1.15);
    }
  }
  return col;
}

vec3 cityWindow(vec2 q, vec2 S, vec2 off, vec2 C, vec3 v, vec3 sunF, vec3 T, vec3 N, vec3 stone, float seed, float lit) {
  float inward = max(-v.z, 0.03);
  vec2 slope = v.xy / inward;
  vec2 kk = vec2(100000.0);
  if (slope.x > 0.0) kk.x = (S.x - q.x) / slope.x; else if (slope.x < 0.0) kk.x = -q.x / slope.x;
  if (slope.y > 0.0) kk.y = (S.y - q.y) / slope.y; else if (slope.y < 0.0) kk.y = -q.y / slope.y;
  float side = min(kk.x, kk.y);
  vec3 outCol = vec3(0.0);
  if (side < CITY_REVEAL) {
    vec2 r = q + slope * side;
    vec3 nr = kk.x < kk.y ? vec3(-sign(slope.x), 0.0, 0.0) : vec3(0.0, -sign(slope.y), 0.0);
    vec3 nw = T * nr.x + vec3(0.0, nr.y, 0.0) + N * nr.z;
    vec2 out2 = r + sunF.xy / max(sunF.z, 0.001) * side;
    float sunny = step(0.001, sunF.z) * step(0.0, dot(nr, sunF)) * step(0.0, out2.x) * step(out2.x, S.x) * step(0.0, out2.y) * step(out2.y, S.y);
    float sun = max(0.0, dot(nw, uSun)) * sunny * citySun;
    outCol = stone * (CITY_AMB_W * cityAmb * cityAmbTint * 0.7 + CITY_SUN_W * sun * vec3(1.04, 1.0, 0.94)) * (0.75 + 0.25 * side / CITY_REVEAL);
  } else {
    vec2 g = q + slope * CITY_REVEAL;
    vec3 emit = vec3(0.0), room = vec3(0.0);
    bool covered = false;
    float kind = hash(vec2(seed, 11.0)), cover = 0.2 + 0.5 * hash(vec2(seed, 12.0));
    vec3 o = vec3(off + g, 0.0), d = vec3(v.xy, inward);
    if (kind < 0.15) {
      vec3 c = o + d * (0.14 / d.z);
      float x = (c.x - off.x) / S.x;
      if ((hash(vec2(seed, 13.0)) > 0.5 ? step(x, cover) : step(1.0 - cover, x)) > 0.5) {
        vec3 cloth = mix(vec3(0.78, 0.72, 0.6), vec3(0.66, 0.7, 0.72), hash(vec2(seed, 14.0))) * (0.86 + 0.14 * sin(c.x * 38.0));
        room = cloth * 0.36 * cityAmb * mix(vec3(1.0), uStone * 1.25, 0.3);
        covered = true;
        emit += cloth * CITY_LAMP * 0.75 * lit;
      }
    } else if (kind < 0.24) {
      vec3 c = o + d * (0.06 / d.z);
      float y = (c.y - off.y) / S.y;
      if (y > 1.0 - cover && fract(c.y / 0.055) > 0.25) {
        room = vec3(0.7, 0.69, 0.66) * (0.3 + 0.15 * fract(c.y / 0.055)) * cityAmb * mix(vec3(1.0), uStone * 1.25, 0.3);
        covered = true;
        emit += vec3(0.55) * CITY_LAMP * lit * 0.6;
      }
    }
    if (!covered) room = cityRoom(o, d, C, seed, lit, emit);
    float fresnel = 0.05 + 0.95 * pow(1.0 - inward, 5.0);
    vec3 sky = mix(stone * 0.32, CITY_SKY * 0.85, smoothstep(-0.3, 0.25, v.y));
    cityEmit += emit * (1.0 - fresnel) * 0.9;
    outCol = mix(room, sky, fresnel) * (0.92 + 0.08 * noise(g * 9.0 + seed));
  }
  return outCol;
}
`;
