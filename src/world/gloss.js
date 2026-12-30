// Glans i blanke fliser: armaturene i taket speiler seg i gulv- og veggfliser. Billig – ingen
// ekstra tegnepass: speilstrålen fra hver piksel følges opp til armaturhøyden og slås opp i et
// lite kart over armaturene (world/lamp-map.js), med noen stikkprøver for vegger i veien. Fugene
// er matte, og hver flis ligger litt skjevt, så speilbildet brytes opp flis for flis.
// Spekulær kantutjevning (grafikkplanen, fase 5): når flisene blir mindre enn noen piksler, tones fugene til snittet og
// skjevheten per flis til en flat flate med bredere, svakere høylys (som Toksvig-mips: spredningen i normalene blir
// ruhet), i stedet for at speilbildet gnistrer flis for flis og fugene danner et krypende mønster.
import * as THREE from 'three';
import { lampData, LAMP_STEP } from './lamp-map.js';
import { FLOOR_REFLECTION_PARS } from './floor-reflection.js';
import { ZONE_ENV_PARS } from '../view3d/zone-probe.js';

/** Hvor skjevt hver blank flis ligger, som standard (temaets gloss.tilt overstyrer): speilbildet brytes opp flis for flis. */
export const TILT = 0.025;

export const GLOSS_PARS = /* glsl */ `
uniform sampler2D uLamps;
uniform vec2 uLampGrid;
uniform vec2 uLampHalf;
uniform float uLampRound;
uniform vec3 uLampColor;
uniform vec3 uTint;
#ifdef USE_FLOOR_MIRROR
${FLOOR_REFLECTION_PARS}
#endif
${ZONE_ENV_PARS}
vec4 lampAt(vec2 xz) { return textureLod(uLamps, (floor(xz) + 0.5) / uLampGrid, 0.0); }
float tileHash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
vec3 lampGlint(vec3 p, vec3 N, vec3 V, float rough) {
  vec3 R = reflect(-V, N);
  if (R.y < 0.02) return vec3(0.0);
  vec2 from = p.xz + N.xz * 0.2;
  float t = (lampAt(from).b * ${(255 * LAMP_STEP).toFixed(2)} - p.y) / R.y;
  if (t <= 0.0) return vec3(0.0);
  vec2 hit = p.xz + R.xz * t;
  if (any(lessThan(hit, vec2(0.0))) || any(greaterThanEqual(hit, uLampGrid))) return vec3(0.0);
  vec4 lamp = lampAt(hit);
  if (lamp.r < 0.5) return vec3(0.0);
  bool blocked = false;
  for (int k = 1; k < 4; k++) if (lampAt(mix(from, hit, float(k) * 0.25)).a < 0.5) blocked = true;
  if (blocked) return vec3(0.0);
  vec2 cell = floor(hit);
  t = (lamp.b * ${(255 * LAMP_STEP).toFixed(2)} - p.y) / R.y;
  vec2 d = abs(p.xz + R.xz * t - cell - 0.5) / uLampHalf;
  float dist = uLampRound > 0.5 ? length(d) : max(d.x, d.y);
  float blur = (0.01 + t * (0.012 + rough)) / min(uLampHalf.x, uLampHalf.y);
  float s = (1.0 - smoothstep(1.0 - blur, 1.0 + blur, dist)) / (1.0 + rough * 6.0);
  float g = floor(lamp.g * 255.0 + 0.5) - 1.0;
  if (g >= 0.0) s *= 0.04 + 0.96 * dot(uFlick, vec4(equal(vec4(g), vec4(0.0, 1.0, 2.0, 3.0))));
  return uLampColor * uTint * s;
}
// gUv: flisrutenettet (1 per flis), amount: hvor blank flaten er, tilt: hvor skjevt hver flis ligger (radianer, omtrent).
vec3 gloss(vec2 gUv, float amount, vec3 light, float tilt) {
  vec2 f = fract(gUv);
  float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
  vec2 fw = fwidth(gUv);
  float far = smoothstep(0.12, 0.35, max(fw.x, fw.y)); // fliser per piksel: 1 ved under 3 piksler per flis
  float mask = mix(smoothstep(0.03, 0.07, edge), 0.88, far) * amount; // fugene blir snittet (matte ~12 %)
  float rough = tilt * far * 0.6; // skjevheten som ikke lenger synes flis for flis, blir et bredere høylys
  if (mask <= 0.0) return vec3(0.0);
  vec3 N = normalize(cross(dFdx(vPos), dFdy(vPos)));
  vec3 V = normalize(cameraPosition - vWorld); // verdenskoordinater: i Noclip er områdene flyttet (vPos er lokal)
  if (dot(N, V) < 0.0) N = -N;
  vec2 c = floor(gUv);
  vec3 skew = (vec3(tileHash(c), tileHash(c + 17.0), tileHash(c + 41.0)) - 0.5) * tilt * (1.0 - far);
  N = normalize(N + skew - N * dot(N, skew));
  float fres = 0.05 + 0.95 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  // Myk kompresjon på lokalt lys så sterke nære lyskilder (som camp-lykta) ikke brenner ut blanke fliser i bloom.
  vec3 softLight = light / (1.0 + light * 0.85);
  vec3 shine = (lampGlint(vPos, N, V, rough) + softLight * 0.22) * fres * mask;
  #ifdef USE_FLOOR_MIRROR
  shine += floorReflection(vPos, vWorld, N, V, mask);
  #else
  if (uEnvOn > 0.5) {
    vec3 envR = sampleZoneEnv(vWorld, reflect(-V, N));
    shine += envR * fres * mask * 0.42 * (1.0 - far * 0.45);
  }
  #endif
  return shine;
}`;

/** Uniforms for glansen (legges i de delte uniformene), og kartet som må frigjøres. */
export function createGlossUniforms(level, lights, theme) {
  const f = theme.fixture;
  const below = (f.drop ?? 0) + f.size[1];
  const tex = new THREE.DataTexture(lampData(level, lights, below), level.w, level.h, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return {
    uniforms: {
      uLamps: { value: tex },
      uLampGrid: { value: new THREE.Vector2(level.w, level.h) },
      uLampHalf: { value: new THREE.Vector2(f.size[0] / 2, f.size[2] / 2) },
      uLampRound: { value: f.shape === 'disc' || f.shape === 'dome' ? 1 : 0 },
      uLampColor: { value: new THREE.Color(f.color).multiplyScalar(f.glow) },
    },
    dispose: () => tex.dispose(),
  };
}
