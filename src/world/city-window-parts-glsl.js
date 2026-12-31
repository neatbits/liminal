// Parts of the windows of the concrete city (world/city-windows-glsl.js): the sun that falls in through the opening, what hangs on a
// plain back wall at eye height (a picture, a shelf, a door ajar), and the slim frame round the glass. No loops or texture reads, and
// each function is called from one place only: D3D inlines every call.
export const CITY_WINDOW_PARTS = /* glsl */ `
const float CITY_REVEAL = 0.3; // m from the wall face to the glass

// 1 inside the opening S, with an edge that is soft over e metres.
float cityInside(vec2 g, vec2 S, float e) {
  vec2 m = smoothstep(vec2(-e), vec2(e), g) * smoothstep(vec2(-e), vec2(e), S - g);
  return m.x * m.y;
}
// Where the glazing bar stands (m from the left edge of the opening); wide windows always have one.
float cityBar(vec2 S, float id) {
  return S.x > 1.5 ? S.x * 0.36 : hash(vec2(id, 61.0)) < 0.4 ? S.x * 0.5 : -9.0;
}
// Direct sun on the point h (normal n) in the room: followed back out through the glass and the wall face.
// sunF: the direction to the sun, z out of the wall.
float cityRoomSun(vec3 h, vec3 n, vec2 off, vec2 S, vec3 sunF, float bar) {
  if (sunF.z < 0.02) return 0.0;
  vec2 s = sunF.xy / sunF.z, g = h.xy + s * h.z - off;
  float e = 0.006 + 0.012 * h.z;
  float sun = cityInside(g, S, e) * cityInside(g + s * CITY_REVEAL, S, e);
  sun *= smoothstep(0.02 - e, 0.02 + e, abs(g.x - bar)); // the shadow of the glazing bar
  return sun * max(dot(n, vec3(sunF.xy, -sunF.z)), 0.0);
}
// A plain back wall: x along the wall, y over the floor.
void cityWallThing(vec2 p, vec2 C, float seed, float lit, inout vec3 surf, inout vec3 glow) {
  float kind = hash(vec2(seed, 91.3)), r = hash(vec2(seed, 92.7));
  float x = p.x - C.x * (0.34 + 0.32 * r);
  if (kind < 0.36) { // a framed picture: a horizon in faded colours
    vec2 half2 = vec2(0.24 + 0.2 * r, 0.2 + 0.14 * hash(vec2(seed, 93.1))), q = abs(vec2(x, p.y - 1.55));
    if (q.x < half2.x && q.y < half2.y) {
      vec3 low = mix(vec3(0.3, 0.36, 0.3), vec3(0.46, 0.3, 0.22), r), high = mix(vec3(0.74, 0.72, 0.62), vec3(0.5, 0.62, 0.68), fract(r * 7.0));
      surf = q.x > half2.x - 0.035 || q.y > half2.y - 0.035 ? vec3(0.16, 0.12, 0.09) : p.y < 1.5 + 0.05 * sin(x * 9.0 + seed) ? low : high;
    }
  } else if (kind < 0.6) { // two shelves with books and gaps
    float y = p.y - 1.2, level = floor(y / 0.42), up = y - level * 0.42;
    if (abs(x) < 0.55 && y > 0.0 && y < 0.84) {
      float book = floor(x * 17.0), tall = hash(vec2(book, level + seed));
      if (up < 0.035) surf = vec3(0.34, 0.25, 0.17);
      else if (tall > 0.3 && up < 0.12 + 0.2 * tall) surf = mix(vec3(0.5, 0.2, 0.16), vec3(0.2, 0.32, 0.4), fract(tall * 13.0)) * (0.7 + 0.6 * fract(tall * 29.0));
      else surf *= 0.8;
    }
  } else if (kind < 0.8 && abs(x) < 0.5 && p.y < 2.12) { // a door ajar: light from the corridor in the gap
    float gap = 0.05 + 0.09 * fract(r * 11.0);
    if (abs(x) > 0.45 || p.y > 2.07) surf = vec3(0.62, 0.6, 0.55);
    else if (x > 0.45 - gap) { surf = vec3(0.7, 0.64, 0.5); glow = vec3(0.62, 0.5, 0.32) * mix(0.55, 0.9, lit); }
    else surf = mix(vec3(0.48, 0.4, 0.32), vec3(0.6, 0.62, 0.58), step(0.5, fract(r * 5.0)));
  }
}
// How much of this pixel (px metres wide) the frame covers.
float cityFrame(vec2 g, vec2 S, float bar, float px) {
  vec2 e = min(g, S - g);
  float d = min(min(e.x, e.y) - 0.045, abs(g.x - bar) - 0.022);
  return (1.0 - smoothstep(-px * 0.7, px * 0.7, d)) * clamp(0.09 / px, 0.0, 1.0);
}
`;
