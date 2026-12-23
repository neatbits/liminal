// An original, analytic concrete city visible only through hand-painted Basement windows:
// massive concrete blocks and round towers of stacked drums with banded windows, in dusty haze.
// Like other window views, it needs no exterior scene, downloaded art or render pass.
import { LANDSCAPE_SHAPES } from './landscape-shapes.js';
import { LANDSCAPE_SURFACES } from './landscape-surfaces.js';
import { CITY_SURFACES } from './basement-city-surfaces.js';
import { WINDOW_GHOST } from './window-ghost-view.js';
import { WINDOW_REFL_PARS } from './window-glass.js';

export const BASEMENT_CITY_FRAGMENT = /* glsl */ `
uniform vec3 uSkyTop, uSkyBottom, uGround, uStone, uLeaf;
uniform vec3 uBuildSize, uBuildVary, uAtmosphere, uSun, uGreenery;
uniform vec4 uLayout;
uniform float uGain, uNight, uRoof, uSetback;
uniform int uGroundStyle;
uniform float uCityPeriod; // > 0: byggene gjentar seg hver uCityPeriod. kolonne (den uendelige glassbroen)
varying vec3 vLocal, vWorld;
varying vec2 vUv;
${WINDOW_REFL_PARS}
${LANDSCAPE_SHAPES}
${LANDSCAPE_SURFACES}
#define CITY_SKY uSkyBottom
#define CITY_TIME 0.0
${CITY_SURFACES}
${WINDOW_GHOST}
// Nøkkelen til tilfeldighetene for et bygg: kolonnen, eller kolonnen modulo perioden (plassen følger fortsatt kolonnen).
float cityKey(float id) { return uCityPeriod > 0.5 ? mod(id, uCityPeriod) : id; }
struct CityHit { float distance; vec3 point; vec3 normal; vec3 size; float id; float row; float part; };
void cityBuilding(float id, float row, out vec3 centre, out vec3 size) {
  float k = cityKey(id);
  vec3 h = vec3(hash(vec2(k + 11.0, row + 5.0)), hash(vec2(k, row + 7.0)), hash(vec2(k + 17.0, row + 3.0)));
  size = uBuildSize + h * uBuildVary;
  centre = vec3((id + 0.5) * uLayout.z + (h.x - 0.5) * 5.0, uLayout.w + size.y, uLayout.x + row * uLayout.y);
}
void cityBox(vec3 ro, vec3 rd, vec3 centre, vec3 size, float kind, float id, float row,
  inout CityHit hit) {
  float t = boxHit(ro, rd, centre, size);
  if(t >= hit.distance) return;
  hit.distance = t; hit.point = ro + rd * t - centre;
  hit.normal = boxNormal(hit.point / size); hit.size = size;
  hit.id = id; hit.row = row; hit.part = kind;
}
// A round tower: two or three stacked drums, each narrower, on the building's plot.
void cityTower(vec3 ro, vec3 rd, vec3 centre, vec3 size, float id, float row, inout CityHit hit) {
  float r = min(size.x, size.z) * 1.45 + 3.0, h = size.y * 2.0, y = uLayout.w;
  float top = y + h * (0.55 + 0.25 * hash(vec2(id + 3.0, row + 1.0)));
  float tiers = hash(vec2(id + 19.0, row + 4.0)) > 0.5 ? 3.0 : 2.0;
  vec3 foot = vec3(centre.x, uLayout.w, centre.z);
  for(int k = 0; k < 3; k++) {
    if(float(k) >= tiers) break;
    vec3 normal;
    float t = drumHit(ro, rd, foot, r, y, top, normal);
    if(t < hit.distance) {
      hit.distance = t; hit.point = ro + rd * t - foot; hit.normal = normal;
      hit.size = vec3(r, h, r); hit.id = id; hit.row = row; hit.part = 3.0;
    }
    y = top; top += h * 0.18; r *= 0.8;
  }
}
void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 along = vec3(-n.z, 0.0, n.x), outside = -n;
  vec3 delta = vWorld - cameraPosition;
  vec3 ro = vec3(dot(cameraPosition, along), cameraPosition.y, dot(cameraPosition - vWorld, outside));
  vec3 rd = normalize(vec3(dot(delta, along), delta.y, dot(delta, outside)));
  vec3 col = skyColor(rd);
  CityHit hit = CityHit(100000.0, vec3(0.0), vec3(0.0), vec3(1.0), 0.0, 0.0, -1.0);
  if(rd.y < -0.0001) {
    float ground = (uLayout.w - ro.y) / rd.y;
    if(ground > 0.0) {hit.distance = ground; col = cityGround(ro + rd * ground);}
  }
  for(int row = 0; row < 5; row++) {
    float r = float(row), z = uLayout.x + r * uLayout.y;
    float xAt = ro.x + rd.x * (z - ro.z) / max(rd.z, 0.0001);
    float cell = floor(xAt / uLayout.z);
    for(int column = -1; column <= 1; column++) {
      float id = cell + float(column), key = cityKey(id);
      vec3 centre, size; cityBuilding(id, r, centre, size);
      if(hash(vec2(key + 31.0, r + 9.0)) < 0.42) {cityTower(ro, rd, centre, size, key, r, hit); continue;}
      float stepped = step(0.5, hash(vec2(key + 8.0, r + 2.0)));
      float setback = stepped * 0.16;
      cityBox(ro, rd, centre - vec3(0.0, size.y * setback, 0.0), size * vec3(1.0, 1.0 - setback, 1.0),
        0.0, key, r, hit);
      if(stepped > 0.5) {
        cityBox(ro, rd, centre + vec3(0.0, size.y * 0.84, 0.0), size * vec3(0.64, 0.16, 0.72),
          0.0, key, r, hit);
      }
      // A small roof service room and a slender vent break up the flat rooflines.
      vec3 roof = centre + vec3(0.0, size.y, 0.0);
      cityBox(ro, rd, roof + vec3(-2.0, 1.5, 0.0), vec3(2.8, 1.5, 2.2), 1.0, key, r, hit);
      cityBox(ro, rd, roof + vec3(2.5, 2.6, 1.0), vec3(0.35, 2.6, 0.35), 1.0, key, r, hit);
      if(hash(vec2(key + 4.0, r + 1.0)) > 0.67) {
        vec3 next, nextSize; cityBuilding(id + 1.0, r, next, nextSize);
        float left = centre.x + size.x - 0.2, right = next.x - nextSize.x + 0.2;
        float y = uLayout.w + min(size.y, nextSize.y) * 1.4;
        cityBox(ro, rd, vec3((left + right) * 0.5, y, z), vec3((right - left) * 0.5, 1.1, 2.0),
          2.0, key, r, hit);
      }
    }
  }
  // Shade only the closest surface, regardless of how many candidate boxes were hit.
  if(hit.part >= 0.0) cityEmit = vec3(0.0); // the street behind a building gives no light
  if(hit.part > 2.5) col = cityDrum(hit.point, hit.size.x, hit.normal, hit.id, hit.row, rd);
  else if(hit.part >= 0.0) col = cityFacade(hit.point, hit.size, hit.normal, hit.id, hit.row, hit.part, rd);
  if(hit.part >= 0.0) col = cityGlazing(col, hit.normal, rd);
  col += cityEmit; // lamp-lit windows (world/city-windows-glsl.js)
  float hitDistance = hit.distance;
  ghostHit(ro, rd, n.xz, hitDistance, col, hitDistance);
  if(hitDistance < 99999.0) col = mix(col, uSkyBottom, 1.0 - exp(-hitDistance * uAtmosphere.x));
  vec4 glass = wgGlass(vLocal, vWorld, n, vUv, uSkyBottom, uNight);
  gl_FragColor = vec4(mix(col * uGain, glass.rgb, glass.a), 1.0);
}`;
