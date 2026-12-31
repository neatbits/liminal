// Windows of the concrete city (world/basement-city-surfaces.js): each opening is set into the concrete with a lit or shadowed reveal,
// the glass reflects the sky at grazing angles, and behind it is one of 84 distinct 3D rooms + 8 rare story/liminal rooms read from the
// 22 × 92 DataTexture uRoomTex (world/city-rooms-tex.js) in a single tiny loop – plus animated window events (flashlight sweep,
// passing shadow, dropping blind, TV flicker, S-O-S morse), spinning ceiling fans, fluttering curtains and sticky notes.
import { CITY_WINDOW_PARTS } from './city-window-parts-glsl.js';
import { ROOM_TEX_W, ROOM_TEX_H, COMMON_ROOM_COUNT, RARE_ROOM_COUNT } from './city-rooms-tex.js';

export const CITY_WINDOWS = /* glsl */ `
uniform sampler2D uRoomTex;
${CITY_WINDOW_PARTS}const vec3 CITY_LAMP = vec3(1.0, 0.71, 0.4);

vec4 roomTex(float col, float row) {
  return texture2D(uRoomTex, vec2((col + 0.5) / ${ROOM_TEX_W}.0, (row + 0.5) / ${ROOM_TEX_H}.0));
}

// The room behind the glass. ev: x = mode (1..6), y = phase (0..1), z = aux, w = active (0|1).
// off, S: the opening in the cell; sunF: the direction to the sun, z out of the wall; bar: the glazing bar.
vec3 cityRoom(vec3 o, vec3 d, vec2 C, vec2 off, vec2 S, vec3 sunF, float bar, float seed, float lit, vec4 ev, inout vec3 emit) {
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

  // 84 common rooms + 8 rare story/liminal rooms (~4.8% combined chance).
  float row = hash(vec2(seed, 41.7)) < 0.048
    ? ${COMMON_ROOM_COUNT}.0 + floor(hash(vec2(seed, 47.3)) * ${RARE_ROOM_COUNT}.0)
    : floor(hash(vec2(seed, 19.3)) * ${COMMON_ROOM_COUNT}.0);
  vec4 m0 = roomTex(0.0, row), m1 = roomTex(1.0, row), m2 = roomTex(2.0, row), m3 = roomTex(3.0, row);
  float fp = floor(m0.a * 255.0 + 0.5), wp = floor(m1.a * 255.0 + 0.5);
  float fluor = m2.a * 255.0, boxCount = floor(m3.a * 255.0 + 0.5);
  vec3 lampCol = m3.rgb, surf = m1.rgb, objEmit = vec3(0.0);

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
    if (wp > 8.5) surf *= 0.88 + 0.12 * step(0.05, fract(h.x * 1.6)) * step(0.05, fract(h.z * 1.6)); // Level 0 takrutenett
  } else {
    if (wp > 0.5 && wp < 1.5) surf *= 0.88 + 0.12 * step(0.06, fract(h.x * 4.5)) * step(0.06, fract(h.y * 4.5));
    else if (wp > 1.5 && wp < 2.5 && h.y < 1.1) surf *= vec3(0.82, 0.88, 0.88);
    if (hitWall == 3) {
      float dx = abs(h.x - C.x * 0.5);
      if (wp > 8.5) {
        // Endeløs gul Level 0-korridor: perspektiv-korridor rett innover bakveggen.
        vec2 p = vec2((h.x - C.x * 0.5) / (C.x * 0.42), (h.y - C.y * 0.5) / (C.y * 0.46));
        float r = max(abs(p.x), abs(p.y));
        float persp = 0.25 + 0.75 * smoothstep(0.08, 0.95, r);
        surf = abs(p.y) > abs(p.x) ? (p.y > 0.0 ? vec3(0.86, 0.84, 0.7) : vec3(0.58, 0.52, 0.32)) : vec3(0.84, 0.76, 0.4);
        surf *= persp;
        if (p.y > abs(p.x) && abs(p.x) < 0.24 * r && fract(0.6 / max(r, 0.08)) > 0.55) objEmit = vec3(1.0, 0.96, 0.78) * (0.4 + 0.7 * persp);
      } else if (wp > 7.5) {
        // Den svarte firkanten (noclipmark) tegnet på bakveggen med skrå streker.
        float ux = (h.x - C.x * 0.5) / 0.52, uy = h.y / 2.1;
        if (abs(ux) < 1.0 && uy > 0.02 && uy < 1.0) {
          float border = step(0.9, abs(ux)) + step(uy, 0.06) + step(0.95, uy);
          float diag = step(abs(fract((ux * 0.45 - uy * 1.45) * 2.2) - 0.5), 0.08) * step(uy, 0.88);
          if (border + diag > 0.5) surf = vec3(0.08, 0.075, 0.07);
        }
      } else if (wp > 6.5 && dx < 0.48 && h.y < 2.25) { surf = vec3(0.72, 0.68, 0.6); objEmit = vec3(0.76, 0.68, 0.54) * mix(0.28, 0.55, lit); }
      else if (wp > 5.5 && wp < 6.5 && dx < 0.56 && h.y < 2.15) surf = dx < 0.025 ? vec3(0.12) : vec3(0.46, 0.48, 0.5);
      else if (wp > 4.5 && wp < 5.5 && dx < 0.92 && h.y > 0.95 && h.y < 1.95) surf = vec3(0.16, 0.28, 0.21);
      else if (wp > 3.5 && wp < 4.5 && dx < 0.82 && h.y > 1.05 && h.y < 2.0) surf = vec3(0.82, 0.84, 0.86);
      else if (wp > 2.5 && wp < 3.5 && dx < 0.52 && abs(h.y - 1.6) < 0.32) surf = vec3(0.32, 0.38, 0.42);
      else if (wp < 0.5) cityWallThing(h.xy, C, seed, lit, surf, objEmit);
    }
  }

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
      } else if (pat < 10.5) surf = fract(h.x * 9.0) < 0.35 ? b2.rgb : vec3(0.38, 0.4, 0.42);
      else if (pat < 11.5) {
        // Ballbinge-baller som presser tett mot glasset.
        vec2 bc = floor(h.xy * 7.5), bf = fract(h.xy * 7.5) - 0.5;
        float id = floor(hash(bc + seed) * 4.0);
        vec3 ball = id < 0.5 ? vec3(0.86, 0.24, 0.2) : id < 1.5 ? vec3(0.2, 0.64, 0.32) : id < 2.5 ? vec3(0.94, 0.76, 0.14) : vec3(0.18, 0.46, 0.84);
        surf = ball * (0.45 + 0.65 * smoothstep(0.5, 0.08, length(bf)));
      } else if (pat < 12.5 && n.z < -0.5) {
        // Rød nødutgangsdør med blank metall-panikkstang.
        if (abs(h.y - 1.02) < 0.045) surf = vec3(0.84, 0.86, 0.88);
      } else if (pat >= 12.5) {
        // Varm, blafrende campinglykt (Ellis' leir).
        float flk = 0.84 + 0.16 * sin(CITY_TIME * 9.5 + seed) * cos(CITY_TIME * 17.3);
        objEmit = vec3(1.0, 0.72, 0.28) * 1.35 * flk;
      }
    }
  }

  // Pendel midt i de fleste rom uten lysrør: en rund skjerm er lik fra alle kanter, så en flate mot vinduet holder.
  float tp = depth * 0.48 / d.z;
  if (tp < k && fluor < 0.5 && hash(vec2(seed, 95.9)) < 0.65) {
    vec3 p = o + d * tp;
    float px = abs(p.x - C.x * 0.5), py = p.y - 1.78;
    if (py > 0.0 && px < (py < 0.2 ? 0.2 - 0.7 * py : 0.009)) {
      k = tp; h = p; n = vec3(0.0, 0.0, -1.0);
      surf = py < 0.2 ? mix(vec3(0.7, 0.66, 0.56), vec3(0.2, 0.26, 0.24), step(0.5, hash(vec2(seed, 96.4)))) : vec3(0.1);
      objEmit = lampCol * lit * step(py, 0.2) * (1.1 - 2.5 * py);
    }
  }

  // Event mode 4: en mørk, menneskelig skygge som glir sakte tvers over rommet.
  if (ev.w > 0.5 && ev.x > 3.5 && ev.x < 4.5) {
    float sx = C.x * mix(0.05, 0.95, ev.y);
    float body = smoothstep(0.24, 0.16, abs(h.x - sx)) * step(0.02, h.y) * step(h.y, 1.48);
    float head = smoothstep(0.13, 0.07, length(vec2(h.x - sx, (h.y - 1.62) * 0.85)));
    float sil = clamp(body + head, 0.0, 1.0) * smoothstep(0.0, 0.12, ev.y) * smoothstep(1.0, 0.88, ev.y);
    surf *= 1.0 - sil * 0.88;
    objEmit *= 1.0 - sil * 0.85;
  }

  float ao = (0.78 + 0.22 * smoothstep(0.0, 0.35, min(h.y, C.y - h.y))) * (0.86 + 0.14 * smoothstep(0.0, 0.32, min(h.x, C.x - h.x)));
  float shade = 0.74 + 0.22 * max(n.y, 0.0) + 0.12 * max(-n.z, 0.0) - 0.1 * max(-n.y, 0.0);
  // Sakte roterende takvifte-skygge på tak og øvre vegg i ~10 % av de varme opplyste rommene.
  float fan = 1.0;
  if (lit > 0.5 && fluor < 0.5 && hash(vec2(seed, 71.1)) < 0.11 && h.y > 1.75) {
    vec2 fc = vec2(h.x - C.x * 0.5, h.z - depth * 0.48);
    float ang = atan(fc.y, fc.x) + CITY_TIME * (2.2 + 0.8 * hash(vec2(seed, 72.3)));
    float blades = smoothstep(0.55, 0.85, abs(sin(ang * 2.0))) * smoothstep(1.35, 0.25, length(fc));
    fan = 1.0 - 0.24 * blades;
  }
  vec3 col = surf * shade * ao * (0.1 + 0.4 * exp(-h.z * 0.36)) * mix(vec3(1.0), uStone * 1.25, 0.3);
  // Sola inn gjennom vinduet: en skarp flekk, og litt lys som kastes videre rundt i rommet.
  float sunW = CITY_SUN_W * citySun;
  col += surf * vec3(1.12, 0.98, 0.8) * sunW * (1.7 * cityRoomSun(h, n, off, S, sunF, bar) + 0.2 * ao * S.x * S.y * max(sunF.z, 0.0));
  emit += objEmit;
  if (lit > 0.5) {
    // Svakt defekt/blafrende lysrør i noen få kontor-/sykehusvinduer.
    float tubeFlick = fluor > 0.5 && hash(vec2(seed, 83.2)) < 0.09
      ? 0.55 + 0.45 * step(-0.2, sin(CITY_TIME * 23.0 + seed * 7.0) * sin(CITY_TIME * 7.3)) : 1.0;
    vec3 lamp = vec3(C.x * 0.5, C.y - 0.18, depth * 0.48);
    emit += surf * shade * ao * fan * lampCol * tubeFlick * (1.22 / (1.0 + 0.15 * dot(h - lamp, h - lamp)));
    if (hitWall == 1 && k == t.y && abs(h.x - C.x * 0.5) < (fluor > 0.5 ? 0.14 : 0.2) && abs(h.z - depth * 0.48) < (fluor > 0.5 ? 0.75 : 0.2)) {
      emit += lampCol * tubeFlick * (fluor > 0.5 ? 1.55 : 1.15);
    }
  }
  // Event mode 3: en lommelykt-kjegle som sveiper rolig rundt i det mørke rommet.
  if (ev.w > 0.5 && ev.x > 2.5 && ev.x < 3.5) {
    float p = ev.y * 6.2832;
    vec3 target = vec3(C.x * (0.5 + 0.36 * sin(p)), 1.2 + 0.52 * sin(p * 1.7 + 0.9), depth * 0.85);
    float beam = exp(-dot(h - target, h - target) * 2.4) * smoothstep(0.0, 0.08, ev.y) * smoothstep(1.0, 0.9, ev.y);
    emit += surf * vec3(0.88, 0.96, 1.0) * beam * 2.4;
  }
  return col;
}

vec3 cityWindow(vec2 q, vec2 S, vec2 off, vec2 C, vec3 v, vec3 sunF, vec3 T, vec3 N, vec3 stone, float seed, float lit, vec4 ev, float id, float px) {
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
    float bar = cityBar(S, id);
    vec3 emit = vec3(0.0), room = vec3(0.0);
    bool covered = false;
    bool openWin = false;
    float kind = hash(vec2(seed, 11.0)), cover = 0.2 + 0.5 * hash(vec2(seed, 12.0));
    vec3 o = vec3(off + g, 0.0), d = vec3(v.xy, inward);
    // Event mode 5: persienne som trekkes brått ned mens du ser inn i vinduet.
    if (ev.w > 0.5 && ev.x > 4.5 && ev.x < 5.5) {
      float drop = smoothstep(0.14, 0.34, ev.y);
      vec3 c = o + d * (0.06 / d.z);
      float y = (c.y - off.y) / S.y;
      if (y > 1.0 - drop * 0.94 && fract(c.y / 0.055) > 0.22) {
        room = vec3(0.72, 0.71, 0.67) * (0.32 + 0.14 * fract(c.y / 0.055)) * cityAmb;
        covered = true;
        emit += vec3(0.55) * CITY_LAMP * lit * 0.55;
      }
    } else if (kind < 0.14) {
      vec3 c = o + d * (0.14 / d.z);
      float x = (c.x - off.x) / S.x;
      if ((hash(vec2(seed, 13.0)) > 0.5 ? step(x, cover) : step(1.0 - cover, x)) > 0.5) {
        vec3 cloth = mix(vec3(0.78, 0.72, 0.6), vec3(0.66, 0.7, 0.72), hash(vec2(seed, 14.0))) * (0.86 + 0.14 * sin(c.x * 38.0));
        // Event mode 4 på gardinvindu: skygge glir bak forhenget.
        float shad = ev.w > 0.5 && ev.x > 3.5 && ev.x < 4.5
          ? smoothstep(0.24, 0.08, abs(x - ev.y)) * smoothstep(0.0, 0.15, ev.y) * smoothstep(1.0, 0.85, ev.y) : 0.0;
        room = cloth * 0.36 * cityAmb * mix(vec3(1.0), uStone * 1.25, 0.3) * (1.0 - shad * 0.72);
        covered = true;
        emit += cloth * CITY_LAMP * 0.75 * lit * (1.0 - shad * 0.78);
      }
    } else if (kind < 0.22) {
      vec3 c = o + d * (0.06 / d.z);
      float y = (c.y - off.y) / S.y;
      if (y > 1.0 - cover && fract(c.y / 0.055) > 0.25) {
        room = vec3(0.7, 0.69, 0.66) * (0.3 + 0.15 * fract(c.y / 0.055)) * cityAmb * mix(vec3(1.0), uStone * 1.25, 0.3);
        covered = true;
        emit += vec3(0.55) * CITY_LAMP * lit * 0.6;
      }
    } else if (kind < 0.248 && ev.w < 0.5) {
      // Åpent vindu uten glassrefleksjon med lys gardin som blafrer rolig i vinden.
      openWin = true;
      vec2 uv = g / S;
      float sway = 0.08 * sin(CITY_TIME * 2.1 + uv.y * 4.5 + seed * 3.0) * (1.0 - uv.y * 0.7);
      if (uv.x < 0.34 + sway) {
        vec3 cloth = vec3(0.84, 0.81, 0.74) * (0.86 + 0.14 * sin((uv.x - sway) * 28.0));
        room = cloth * 0.42 * cityAmb;
        covered = true;
        emit += cloth * CITY_LAMP * 0.45 * lit;
      }
    }
    if (!covered) room = cityRoom(o, d, C, off, S, sunF, bar, seed, lit, ev, emit);
    // Gule lapper (sticky notes) på glasset (~2 %) eller krittkryss (~1 %) synlig i kikkerten.
    if (!openWin && kind >= 0.248 && kind < 0.278) {
      vec2 uv = g / S;
      if (kind < 0.268) {
        vec2 nc = floor(uv * 7.0), nf = fract(uv * 7.0);
        if (hash(nc + seed * 1.7) < 0.34 && nf.x > 0.16 && nf.x < 0.84 && nf.y > 0.16 && nf.y < 0.84) {
          room = mix(vec3(0.92, 0.86, 0.44), vec3(0.95, 0.78, 0.46), hash(nc + 9.0)) * (0.42 + 0.35 * cityAmb);
          emit += vec3(0.45, 0.42, 0.18) * lit * 0.5;
        }
      } else if (abs(uv.x - uv.y) < 0.03 || abs(uv.x + uv.y - 1.0) < 0.03) {
        room = mix(room, vec3(0.86, 0.84, 0.78) * 0.55, 0.75);
      }
    }
    float fresnel = openWin ? 0.0 : 0.05 + 0.95 * pow(1.0 - inward, 5.0);
    vec3 sky = mix(stone * 0.32, CITY_SKY * 0.85, smoothstep(-0.3, 0.25, v.y));
    float frame = cityFrame(g, S, bar, px);
    cityEmit += emit * (1.0 - fresnel) * 0.9 * (1.0 - frame);
    outCol = mix(room, sky, fresnel) * (0.92 + 0.08 * noise(g * 9.0 + seed));
    // Karmen: samme farge i hele bygget (hvit, mørkt metall eller tre), med sol der veggen ikke skygger for den.
    float paint = hash(vec2(id, 62.0));
    vec3 frameCol = paint < 0.45 ? vec3(0.66, 0.64, 0.6) : paint < 0.75 ? vec3(0.17, 0.17, 0.18) : vec3(0.4, 0.27, 0.18);
    float frameSun = max(sunF.z, 0.0) * cityInside(g + sunF.xy / max(sunF.z, 0.02) * CITY_REVEAL, S, 0.01) * citySun;
    outCol = mix(outCol, frameCol * (CITY_AMB_W * cityAmb * cityAmbTint * 0.8 + CITY_SUN_W * frameSun * vec3(1.04, 1.0, 0.94)), frame);
  }
  return outCol;
}
`;
