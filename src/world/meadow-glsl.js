// Felles GLSL for gresstråene og blomstene i landskapet (world/meadow-grass.js, world/meadow-flowers.js). Hver instans har en
// fast plass (aOffset) i en rute på uTile meter som gjentar seg rundt kameraet: den står alltid samme sted i verden, men bare
// innenfor uTile / 2 fra kameraet, og krymper bort mot kanten (uReach). Høyden, gresset og lyset hentes fra kartene i
// world/meadow-cover.js. Alt i lokale meter (verdenens gruppe flyttes i Noclip); uCam er kameraet i de samme koordinatene.
import { MEADOW_PATCH } from './meadow-patches.js';
import { FLASH_PARS } from './flashlight.js';

export const COVER_VERT = /* glsl */ `
attribute vec2 aOffset;
attribute vec4 aRand;
uniform vec2 uCam;
uniform float uTile;
uniform vec2 uReach;
uniform vec2 uMapSize;
uniform sampler2D uGround;
uniform sampler2D uLightMap;
uniform float uTime;
uniform vec3 uTint;
varying vec3 vLight;
varying vec3 vWorld;
${MEADOW_PATCH}
/** Plassen nær kameraet (xz), og hvor mye av instansen som vises (0 = borte). */
vec2 coverPlace(out float keep) {
  vec2 p = aOffset + uTile * floor((uCam - aOffset) / uTile + 0.5);
  float d = distance(p, uCam);
  keep = 1.0 - smoothstep(uReach.x, uReach.y, d);
  keep *= step(0.0, p.x) * step(p.x, uMapSize.x) * step(0.0, p.y) * step(p.y, uMapSize.y);
  return p;
}
/** Bakken i p: (høyde, gress 0–1). */
vec2 coverGround(vec2 p) {
  return texture2D(uGround, p / uMapSize).rg;
}
vec3 coverLight(vec2 p) {
  return texture2D(uLightMap, p / uMapSize).rgb * uTint;
}
/** Vinden: et sakte drag og raskere kast som går over engen. Gir forskyvningen i toppen (m per m høyde). */
vec2 coverWind(vec2 p) {
  float slow = sin(uTime * 0.9 + dot(p, vec2(0.13, 0.09)));
  float gust = sin(uTime * 2.3 + dot(p, vec2(-0.41, 0.27))) * 0.5 + sin(uTime * 3.7 + dot(p, vec2(0.7, 0.55))) * 0.2;
  return vec2(0.8, 0.6) * (0.1 + 0.07 * slow + 0.05 * gust);
}`;

export const COVER_FRAG_PARS = /* glsl */ `
uniform float uBoost;
varying vec3 vLight;
varying vec3 vWorld;
${FLASH_PARS}
#include <fog_pars_fragment>`;
