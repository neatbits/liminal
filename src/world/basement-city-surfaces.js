// Original weathered concrete for the hidden concrete city: dusty pink-beige blocks with few, small windows, and round towers ringed by
// deep window bands under pale parapets. Shared by the window view (world/basement-city.js) and the city under the flight
// (world/flight-city-mesh.js). The facades have precast panel joints, rain streaks under the sills, a damp darker base and a pale
// coping; the windows are set into the wall with rooms behind them (world/city-windows-glsl.js). Machine rooms, vents and masts on the
// roofs (kind 5) and water tanks have their own look. The light is split so the flight can shade it: citySun (the cast shadow),
// cityAmb (how much sky a point sees) and cityAmbTint; lamp-lit windows go to cityEmit (not shaded). Needs CITY_SKY and CITY_TIME.
import { CITY_WINDOWS } from './city-windows-glsl.js';
import { STREET, CORRIDOR } from './city-streets.js';

export const CITY_SURFACES = /* glsl */ `
#ifndef CITY_AMB_W
// Sky light and sun: the flight sets its own (a stronger sun, with cast shadows).
#define CITY_AMB_W 0.53
#define CITY_SUN_W 0.34
#endif
vec3 cityEmit = vec3(0.0);
float citySun = 1.0;
float cityAmb = 1.0;
vec3 cityAmbTint = vec3(1.0);
float cityStreet = 100000.0; // m over the streets for this point (the flight sets it; the window view has no ground storeys)
vec3 cityStone(vec2 uv, float id, float row) {
  float grain = noise(uv * 8.0), stains = noise(uv * vec2(0.75, 0.055));
  vec3 tint = mix(vec3(0.93, 0.89, 0.88), vec3(1.05, 0.98, 0.9), hash(vec2(id, row + 23.0)));
  return uStone * tint * (0.78 + grain * 0.2 + stains * 0.19);
}
vec3 cityLight(vec3 normal) {
  return CITY_AMB_W * cityAmb * cityAmbTint + CITY_SUN_W * max(0.0, dot(normal, uSun)) * citySun * vec3(1.04, 1.0, 0.94);
}
vec3 cityConcrete(vec2 uv, vec3 normal, float id, float row) {
  return cityStone(uv, id, row) * cityLight(normal);
}
${CITY_WINDOWS}
// The window in this point, if any. cityFacade and cityDrum only describe it (cityOpening), and the caller shades it once with
// cityGlazing afterwards: D3D inlines every call, and with cityWindow called from both (and cityFacade from two places) the
// shader took up to 18 s to compile – a frozen frame when the city came into view.
float cityPane = 0.0, cityPaneHash, cityPaneId, cityPanePhase, cityPanePx = 0.01; // Px: m per pixel
vec2 cityPaneQ, cityPaneS, cityPaneOff, cityPaneCell;
vec3 cityPaneT, cityPaneStone;
void cityOpening(float pane, vec2 q, vec2 S, vec2 off, vec2 cell, vec3 T, vec3 stone, float hl, float id, float phase) {
  cityPane = pane; cityPaneQ = q; cityPaneS = S; cityPaneOff = off; cityPaneCell = cell;
  cityPaneT = T; cityPaneStone = stone; cityPaneHash = hl; cityPaneId = id; cityPanePhase = phase;
}
vec3 cityGlazing(vec3 col, vec3 normal, vec3 rd) {
  if (cityPane <= 0.001) return col;
  vec3 T = cityPaneT;
  float hl = cityPaneHash;
  vec3 v = vec3(dot(rd, T), rd.y, dot(rd, normal));
  vec3 sunF = vec3(dot(uSun, T), uSun.y, dot(uSun, normal));
  float on = step(hl, mix(0.004, uAtmosphere.z, uNight));
  float blink = step(hl, 0.006) * step(0.35, sin(CITY_TIME * (0.05 + 0.06 * fract(hl * 97.0)) + hl * cityPanePhase));
  float litW = max(on, blink);
  vec4 ev = vec4(0.0);
  #ifdef CITY_EVENT_WIN
  if (uEventWin.w > 0.1 && length(vPos - uEventWin.xyz) < uEventWin.w) {
    ev = vec4(uEventData.xyz, 1.0);
    if (ev.x < 1.5) litW = ev.y < 0.08 ? 1.0 : 0.0; // off: lyser litt og klikker av
    else if (ev.x < 3.5) litW = 0.0; // tv & flashlight: mørkt rom
    else if (ev.x < 5.5) litW = 1.0; // shadow & blind: opplyst rom
    else litW = ev.z; // morse: blinker S-O-S
  }
  #endif
  vec3 before = cityEmit;
  vec3 glass = cityWindow(cityPaneQ, cityPaneS, cityPaneOff, cityPaneCell, v, sunF, T, normal, cityPaneStone, hl * 113.0 + cityPaneId, litW, ev, cityPaneId, cityPanePx);
  #ifdef CITY_EVENT_WIN
  if (ev.w > 0.5 && ev.x > 1.5 && ev.x < 2.5) cityEmit += vec3(0.55, 0.78, 1.15) * ev.z * 0.95;
  #endif
  cityEmit = mix(before, cityEmit, cityPane);
  return mix(col, glass, cityPane);
}
// The ground storey (brutalist): set back behind square concrete columns under a heavy beam; dark glass deep in the shade, empty.
// u runs along the wall, hs is the height above the street.
vec3 cityRecess(float u, float hs, vec3 normal, vec3 rd, vec3 concrete) {
  float bay = 5.0, fu = abs(fract(u / bay) - 0.5) * bay;
  float facing = max(-dot(rd, normal), 0.03), fresnel = 0.04 + 0.55 * pow(1.0 - facing, 4.0);
  vec3 glass = mix(concrete * 0.13, CITY_SKY * 0.3, fresnel) * mix(1.0, 0.55, smoothstep(0.0, 3.6, hs));
  glass *= 1.0 - 0.5 * lineAt(abs(fract(u / 1.25 + 0.5) - 0.5) * 1.25, 0.035);
  glass *= 1.0 - 0.5 * lineAt(abs(hs - 2.4), 0.03);
  vec3 column = concrete * (0.72 + 0.28 * smoothstep(0.0, 1.2, hs));
  vec3 col = mix(glass, column, step(bay * 0.5 - 0.4, fu));
  col = mix(col, concrete * 0.96, step(3.6, hs)); // the beam
  return mix(col, concrete * 0.42, lineAt(abs(hs - 3.62), 0.05)); // its shadow edge
}
// Roof machinery (kind 5): machine rooms with louvres and a door, low vents, and slender masts in faded red and white bands.
vec3 cityMachine(vec3 p, vec3 size, vec3 normal, vec2 uv, float id) {
  vec3 stone = cityStone(uv, id, 5.0) * vec3(0.9, 0.91, 0.95);
  if (size.x < 0.4 && size.z < 0.4) {
    float band = step(0.5, fract((p.y + size.y) / 2.2));
    stone = mix(vec3(0.72, 0.7, 0.66), vec3(0.62, 0.24, 0.18), band) * mix(vec3(1.0), uStone * 1.3, 0.25);
    return stone * cityLight(normal);
  }
  vec3 col = stone * cityLight(normal);
  if (normal.y > 0.5) return col * 0.8;
  if (normal.y < -0.5) return col * 0.5;
  float h = p.y + size.y;
  if (size.y > 1.0) {
    float louvre = step(0.55, fract(h / 0.13)) * step(0.35, h) * step(h, 1.6) * step(abs(uv.x) + 0.6, max(size.x, size.z) * 0.8);
    col *= 1.0 - 0.32 * louvre;
    float door = step(abs(uv.x - (hash(vec2(id, 3.0)) - 0.5) * max(size.x, size.z)), 0.5) * step(h, 2.1) * step(0.6, hash(vec2(id, normal.x + normal.z * 3.0)));
    col = mix(col, stone * 0.42 * cityLight(normal), door);
  }
  col *= 1.0 - 0.2 * (1.0 - smoothstep(0.0, 0.5, h)); // dark foot
  return col;
}
// A water tank on a roof: painted steel with vertical seams, rust running down from the top, and a lid.
vec3 cityTank(vec3 p, float r, float h, vec3 normal) {
  float around = atan(p.z, p.x) * r;
  vec3 paint = vec3(0.66, 0.64, 0.6) * mix(vec3(1.0), uStone * 1.3, 0.3);
  if (normal.y > 0.5) return paint * 0.9 * cityLight(normal);
  float seam = lineAt(abs(fract(around / 1.3) - 0.5), 0.03);
  float rust = noise(vec2(around * 1.5, 0.0)) * (0.3 + 0.7 * smoothstep(0.0, h, p.y)) * 0.5;
  vec3 col = mix(paint, vec3(0.45, 0.3, 0.22), rust * 0.7) * (1.0 - seam * 0.25);
  return col * cityLight(normal);
}
// Monolithic concrete cylinder (cooling towers, dishes): horizontal cast-in-place ribs, damp base, no windows.
vec3 cityConcreteDrum(vec3 p, float r, vec3 normal, float id) {
  float around = (atan(p.z, p.x) / 6.2832 + 0.5) * 6.2832 * r;
  vec3 outCol = vec3(0.0);
  if (normal.y > 0.5) {
    outCol = cityConcrete(p.xz, normal, id, 2.0) * 0.66;
  } else {
    vec3 col = cityConcrete(vec2(around, p.y), normal, id, 2.0) * 0.9;
    float rib = lineAt(abs(fract(p.y / 3.2) - 0.5), 0.025);
    outCol = col * (1.0 - 0.14 * rib) * (1.0 - 0.18 * (1.0 - smoothstep(0.0, 5.0, p.y)));
  }
  return outCol;
}
vec3 cityFacade(vec3 p, vec3 size, vec3 normal, float id, float row, float part, vec3 rd) {
  vec2 uv = vec2(abs(normal.x) > 0.5 ? p.z : p.x, p.y + size.y);
  vec3 outCol = vec3(0.0);
  if (part > 4.5) {
    outCol = cityMachine(p, size, normal, uv, id);
  } else {
    vec3 stone = cityStone(uv, id, row);
    vec3 col = stone * cityLight(normal), concrete = col;
    if (normal.y > 0.5) { // the roof: gravel, slab seams, a pale coping round the edge, stains where water stands
      float seam = max(lineAt(abs(mod(p.x, 3.5) - 1.75), 0.025), lineAt(abs(mod(p.z, 3.5) - 1.75), 0.025));
      float edge = max(abs(p.x) - size.x, abs(p.z) - size.z);
      float coping = step(-0.45, edge);
      float puddle = smoothstep(0.62, 0.75, noise(p.xz * 0.11 + id)) * (1.0 - coping);
      col *= (0.68 - seam * 0.12) * (0.9 + 0.1 * noise(p.xz * 3.0)) * (1.0 - 0.18 * puddle);
      outCol = mix(col, concrete * 0.86, coping);
    } else if (normal.y < -0.5) {
      outCol = col * 0.48;
    } else {
      vec3 T = abs(normal.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
      float h = uv.y, top = size.y * 2.0;
      // Massive walls: precast panels, only some small, square, deep windows; every fifth column has wide ones.
      vec2 cell = vec2(2.7, 3.15), grid = uv / cell, f = fract(grid), aa = max(fwidth(grid), vec2(0.002));
      float wide = step(hash(vec2(floor(grid.x) + 0.5, id + 17.0)), 0.2) * 0.17;
      vec2 a = vec2(0.33 - wide, 0.19), b = vec2(0.67 + wide, 0.66);
      vec2 lo = smoothstep(a - aa, a + aa, f), hi = 1.0 - smoothstep(b - aa, b + aa, f);
      float blank = step(0.55, hash(floor(grid) + vec2(id * 7.0, row * 13.0)));
      float pane = lo.x * lo.y * hi.x * hi.y * blank;
      if (part > 1.5) pane = 0.0; // slabs and bridges: no windows
      // Weathering: rain streaks under the sills, the damp base, streaks from the coping, panel joints.
      float underSill = blank * step(a.x + 0.02, f.x) * step(f.x, b.x - 0.02) * smoothstep(0.02, a.y, f.y) * step(f.y, a.y);
      col *= 1.0 - underSill * 0.22 * (0.4 + 0.6 * noise(uv * vec2(13.0, 0.7)));
      col *= 1.0 - 0.2 * (1.0 - smoothstep(1.0, 3.5 + 2.5 * noise(uv * vec2(0.4, 1.0)), h));
      col *= 1.0 - 0.14 * smoothstep(top - 7.0, top - 0.7, h) * noise(vec2(uv.x * 2.2, 0.5));
      col = mix(col, concrete * 0.8, max(lineAt(abs(f.y - 0.98), 0.008), lineAt(min(f.x, 1.0 - f.x), 0.006)) * step(h, top - 0.8));
      col = mix(col, concrete * 1.08, blank * lineAt(abs(f.y - a.y + 0.012), 0.012) * step(a.x - 0.03, f.x) * step(f.x, b.x + 0.03)); // sill
      col = mix(col, concrete * 1.1, step(top - 0.6, h)); // coping
      col = mix(col, concrete * 0.55, lineAt(abs(h - (top - 0.62)), 0.03)); // its shadow
      cityPanePx = max(aa.x * cell.x, aa.y * cell.y);
      cityOpening(pane, (f - a) * cell, (b - a) * cell, a * cell, cell, T, stone, hash(floor(grid) + vec2(id, row + 37.0)), id, 731.0);
      if (cityStreet < 4.4 && part < 1.5) {
        cityPane = 0.0;
        col = cityRecess(uv.x, cityStreet, normal, rd, concrete);
      }
      if (part > 1.5) col *= 0.83;
      outCol = col;
    }
  }
  return outCol;
}
// Vertical cylinder around (c.x, c.z) with radius r from y0 to y1, flat roof: distance or 1e5.
float drumHit(vec3 ro, vec3 rd, vec3 c, float r, float y0, float y1, out vec3 normal) {
  vec2 o = ro.xz - c.xz, d = rd.xz;
  float a = dot(d, d), b = dot(o, d), k = dot(o, o) - r * r, best = 100000.0;
  normal = vec3(0.0, 1.0, 0.0);
  float disc = b * b - a * k;
  if (a > 1e-8 && disc >= 0.0) {
    float t = (-b - sqrt(disc)) / a, y = ro.y + rd.y * t;
    vec2 q = (o + d * t) / r;
    if (t > 0.0 && y >= y0 && y <= y1) { best = t; normal = vec3(q.x, 0.0, q.y); }
  }
  if (abs(rd.y) > 1e-6) {
    float t = (y1 - ro.y) / rd.y;
    vec2 q = o + d * t;
    if (t > 0.0 && t < best && dot(q, q) <= r * r) { best = t; normal = vec3(0.0, 1.0, 0.0); }
  }
  return best;
}
// p relative to the tower's foot; a whole number of window bays around, so the seam never shows.
vec3 cityDrum(vec3 p, float r, vec3 normal, float id, float row, vec3 rd) {
  float circ = 6.2832 * r, around = atan(p.z, p.x) / 6.2832 + 0.5, bays = max(6.0, floor(circ / 2.5));
  vec3 outCol = vec3(0.0);
  if (normal.y > 0.5) {
    vec3 roof = cityConcrete(p.xz, normal, id, row);
    outCol = mix(roof * 0.7, roof * 0.88, step(r - 0.45, length(p.xz))); // flat roof with pale coping
  } else {
    vec2 uv = vec2(around * circ, p.y), cell = vec2(circ / bays, 3.15);
    vec3 stone = cityStone(uv, id, row), col = stone * cityLight(normal), concrete = col;
    vec2 grid = uv / cell, f = fract(grid);
    vec2 aa = max(vec2(length(fwidth(p.xz)) / cell.x, fwidth(grid.y)), vec2(0.002));
    vec2 a = vec2(0.24, 0.2), b = vec2(0.76, 0.66);
    vec2 lo = smoothstep(a - aa, a + aa, f), hi = 1.0 - smoothstep(b - aa, b + aa, f);
    float blank = step(0.18, hash(floor(grid) + vec2(id * 3.0, row)));
    float pane = lo.x * lo.y * hi.x * hi.y * blank;
    // Weathering, sills, horizontal spandrel shadow and pale parapet ring between storeys.
    float underSill = blank * step(a.x + 0.02, f.x) * step(f.x, b.x - 0.02) * smoothstep(0.02, a.y, f.y) * step(f.y, a.y);
    col *= 1.0 - underSill * 0.2 * (0.4 + 0.6 * noise(uv * vec2(11.0, 0.7)));
    col = mix(col, concrete * 1.08, blank * lineAt(abs(f.y - a.y + 0.012), 0.012) * step(a.x - 0.03, f.x) * step(f.x, b.x + 0.03));
    col = mix(col, concrete * 0.5, lineAt(abs(f.y - (b.y + 0.012)), 0.016)); // shadow under the spandrel lip
    col = mix(col, concrete * 1.08, lineAt(abs(f.y - 0.97), 0.014)); // pale parapet edge
    col *= 1.0 - 0.2 * (1.0 - smoothstep(1.0, 4.0, p.y)); // damp base
    vec3 T = normalize(vec3(-normal.z, 0.0, normal.x));
    cityPanePx = max(aa.x * cell.x, aa.y * cell.y);
    cityOpening(pane, (f - a) * cell, (b - a) * cell, a * cell, cell, T, stone, hash(floor(grid) + vec2(id, row + 53.0)), id, 517.0);
    if (cityStreet < 4.4) {
      cityPane = 0.0;
      col = cityRecess(around * circ, cityStreet, normal, rd, concrete);
    }
    outCol = col;
  }
  return outCol;
}
// The streets (world/city-streets.js gives the same measures): asphalt with a dashed centre line, a stop line and a zebra crossing
// before each junction, a pale kerb, pavements of large precast slabs, and the forecourts between the buildings in big concrete
// paving with the odd patch of worn grass. The street lamps are off: the city is empty.
vec3 cityGround(vec3 p) {
  vec2 g = vec2(uLayout.z, uLayout.y);
  vec2 rel = mod(p.xz + g * 0.5, g) - g * 0.5, road = abs(rel);
  float d = min(road.x, road.y);
  bool alongZ = road.x < road.y;
  float along = alongZ ? p.z : p.x, cross = alongZ ? road.y : road.x, across = alongZ ? rel.x : rel.y;
  float R = ${STREET.ROAD.toFixed(2)}, W = ${CORRIDOR.toFixed(2)};
  float grain = noise(p.xz * 2.0), wear = noise(p.xz * 0.05);
  float asphalt = 1.0 - smoothstep(R - 0.04, R + 0.04, d);
  float walk = (1.0 - asphalt) * (1.0 - smoothstep(W - 0.04, W + 0.04, d));
  // Forecourts: big slabs (3 m), stained, with grass where nobody walks.
  vec2 slab = abs(fract(p.xz / 3.0) - 0.5) * 3.0;
  vec3 col = uGround * (0.86 + grain * 0.1 + wear * 0.12);
  col *= 1.0 - 0.18 * lineAt(1.5 - max(slab.x, slab.y), 0.035);
  float grass = smoothstep(0.62, 0.7, noise(p.xz * 0.021 + 3.0)) * step(W + 1.5, d);
  col = mix(col, vec3(0.3, 0.31, 0.2) * (0.75 + 0.4 * grain), grass * 0.85);
  // Pavement: 1.25 m precast slabs, paler.
  vec2 tile = abs(fract(p.xz / 1.25) - 0.5) * 1.25;
  vec3 pave = uGround * (1.02 + grain * 0.08) * (1.0 - 0.16 * lineAt(0.625 - max(tile.x, tile.y), 0.02));
  col = mix(col, pave, walk);
  // Asphalt, darker and smoother; patched here and there.
  vec3 tar = uGround * (0.42 + grain * 0.06 + 0.05 * smoothstep(0.55, 0.7, noise(p.xz * 0.3)));
  col = mix(col, tar, asphalt);
  col = mix(col, uGround * 1.18, lineAt(abs(d - R), 0.09)); // kerb
  col = mix(col, uGround * 0.95, asphalt * lineAt(abs(across), 0.06) * step(0.45, fract(along / 6.0)) * step(W + 6.0, cross)); // centre line
  float zebra = step(W + 0.8, cross) * step(cross, W + 3.6) * step(0.5, fract(across / 1.0)) * step(abs(across), R - 0.4);
  col = mix(col, uGround * 1.05, asphalt * zebra * (0.7 + 0.3 * grain));
  col = mix(col, uGround * 1.0, asphalt * lineAt(abs(cross - (W + 4.6)), 0.15) * step(0.0, across * (alongZ ? 1.0 : -1.0))); // stop line
  return col * cityLight(vec3(0.0, 1.0, 0.0)) / (CITY_AMB_W + CITY_SUN_W * max(uSun.y, 0.0)); // as before when nothing shades it
}
`;
