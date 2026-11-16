// Blankt metall i heisene (world/lifts.js): børstet stål og messing som speiler lyspanelet i taket og rommet rundt, uten ekstra
// tegnepass. Speilstrålen fra hver piksel følges opp til taket og treffer (eller bommer på) lyspanelene – utydelig, som i børstet
// metall, mer jo lenger unna – og ellers er speilbildet lyst der strålen går oppover mot det tente taket og mørkt mot gulvet.
// Panelene (uMetalLamps: x, y, z i nivåets egne koordinater som vPos, w = lysstyrke) oppdateres av world/lift-doors.js med
// blafringen og strømmen, så speilbildet slukner med lyset.
import * as THREE from 'three';
import { liftFrame, LAMP_PANEL } from './lifts.js';

export const METAL_LAMPS = 8; // så mange heiser i en etasje får speilbildet av taklyset
const LAMP_HALF = LAMP_PANEL.map((v) => v / 2); // halve lyspanelet, i x og z
const STRETCH = 2.5; // så mye lenger speilbildet blir langs børstingen

export const METAL_PARS = /* glsl */ `
uniform vec4 uMetalLamps[${METAL_LAMPS}];
uniform float uMetal;
vec3 metalSheen(vec3 albedo, vec3 n, vec3 light) {
  vec3 V = normalize(cameraPosition - vWorld); // verdenskoordinater: i Noclip er områdene flyttet (vPos er lokal)
  vec3 N = dot(n, V) < 0.0 ? -n : n;
  vec3 R = reflect(-V, N);
  vec3 env = light * mix(0.35, 1.0, smoothstep(-0.5, 0.6, R.y));
  vec3 glint = vec3(0.0);
  if (R.y > 0.02) {
    for (int i = 0; i < ${METAL_LAMPS}; i++) {
      vec4 L = uMetalLamps[i];
      if (L.w <= 0.0) continue;
      float t = (L.y - vPos.y) / R.y;
      if (t <= 0.0) continue;
      vec2 d = (vPos.xz + R.xz * t - L.xz) / vec2(${LAMP_HALF.map((v) => v.toFixed(2)).join(', ')});
      // Børstet loddrett: på veggene trekkes speilbildet ut opp og ned – langs normalen i grunnriss, der strålen treffer taket.
      vec2 across = length(N.xz) > 0.5 ? normalize(N.xz) : vec2(0.0);
      float along = dot(d, across);
      d -= across * along * (1.0 - 1.0 / ${STRETCH.toFixed(1)});
      float dist = max(abs(d.x), abs(d.y));
      float blur = 0.3 + t * 0.3;
      glint += L.w * ((1.0 - smoothstep(1.0 - blur, 1.0 + blur, dist)) * 1.4 + exp(-dist * 1.3) * 0.3);
    }
  }
  float fres = 0.6 + 0.4 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
  return albedo * (env + vec3(1.0, 0.95, 0.86) * glint * uTint) * fres * uMetal;
}`;

/** Lyspanelene i heisene i etasjen, i samme rekkefølge som level.lifts (world/lift-doors.js oppdaterer w). Delt av metallene. */
export function metalLamps(level) {
  const lamps = Array.from({ length: METAL_LAMPS }, () => new THREE.Vector4(0, 0, 0, 0));
  (level?.lifts ?? []).slice(0, METAL_LAMPS).forEach((lift, i) => {
    const [x, y, z] = liftFrame(lift).P(2, 2, lift.head - lift.floor - 0.015);
    lamps[i].set(x, y, z, 1);
  });
  return { value: lamps };
}
