// GPU-animert foss for 'waterfall'-gjenstander (bl.a. nivå 26 badelandet): parabolsk, flerlags
// rennende vannslør med fBM-strenger, sekundær sidekaskade, kokende skum og ringer i kulpen,
// pluss ballistiske sprutdråper og svevende yr/dis drevet av shared.uTime.
import * as THREE from 'three';
import { poser } from '../core/objects.js';
import { objectSize } from '../core/object-scale.js';
import { tipOrigin, tipQuaternion } from '../core/object-tip.js';
import { WATERFALL_BASE, WATERFALL_LIP } from './props-waterfall.js';

const NOISE_GLSL = /* glsl */ `
float wfHash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}
float wfNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(wfHash(i), wfHash(i + vec2(1.0, 0.0)), f.x),
    mix(wfHash(i + vec2(0.0, 1.0)), wfHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float wfFbm(vec2 p) {
  return wfNoise(p) * 0.55 + wfNoise(p * 2.13 + vec2(3.7, 1.9)) * 0.30 + wfNoise(p * 4.37 + vec2(7.1, 5.3)) * 0.15;
}`;

const SHEET_VERT = /* glsl */ `
uniform float uTime, uSpeed;
varying vec2 vFlow;
varying vec3 vNormal, vEye;
#include <fog_pars_vertex>
void main() {
  vFlow = uv; // x: 0..1 på tvers, y: 0 øverst i renna -> 1 nede i kulpen
  vec3 p = position;
  // Myk 3D-bølging som øker nedover i fallet så vannsløret lever.
  float fall = smoothstep(0.05, 0.9, uv.y);
  float w = sin(uv.x * 13.0 + uv.y * 8.0 - uTime * (uSpeed * 2.4)) * 0.022
    + cos(uv.x * 23.0 - uv.y * 12.0 + uTime * (uSpeed * 1.7)) * 0.012;
  p.z += w * fall;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vEye = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const SHEET_FRAG = /* glsl */ `
uniform float uTime, uBoost, uSpeed, uOpacity;
uniform vec3 uLight, uTint;
varying vec2 vFlow;
varying vec3 vNormal, vEye;
#include <fog_pars_fragment>
${NOISE_GLSL}
void main() {
  float u = vFlow.x, v = vFlow.y;
  // Vannet akselererer i fallet (v^1.2) med to skrollende lag som river seg opp i skumstrenger.
  float accel = mix(v * 0.7, v * 1.35, v);
  float warp = wfNoise(vec2(u * 6.0, accel * 3.5 - uTime * uSpeed * 0.85)) - 0.5;
  float s1 = wfFbm(vec2(u * 10.5 + warp * 0.75, accel * 4.4 - uTime * uSpeed * 1.35));
  float s2 = wfFbm(vec2(u * 21.0 - warp * 0.9, accel * 7.8 - uTime * uSpeed * 2.05));
  float streaks = smoothstep(0.28, 0.78, s1 * 0.62 + s2 * 0.55);
  float wisps = smoothstep(0.56, 0.86, s2);
  // Myke, bølgete ytterkanter (aldri stiv rektangelkant).
  float side = min(u, 1.0 - u);
  float edge = smoothstep(0.0, 0.14 + warp * 0.06 + (1.0 - s1) * 0.06, side);
  float topFade = smoothstep(0.0, 0.08, v);
  // Skum over brekk-kanten øverst og i sprutsonen nederst.
  float crest = exp(-pow((v - 0.13) * 9.5, 2.0)) * (0.45 + 0.55 * s2);
  float plunge = smoothstep(0.72, 0.98, v) * (0.55 + 0.45 * s1);
  float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vEye))), 2.2);
  float foam = clamp(streaks * 0.52 + wisps * 0.48 + crest * 0.55 + plunge * 0.65 + fres * 0.28, 0.0, 1.0);
  vec3 aqua = vec3(0.30, 0.74, 0.79);
  vec3 white = vec3(0.94, 0.99, 1.0);
  vec3 lit = (uLight * 0.78 + vec3(0.22, 0.25, 0.26)) * uTint * uBoost;
  vec3 col = lit * mix(aqua, white, foam);
  float alpha = edge * topFade * uOpacity * clamp(0.36 + streaks * 0.46 + crest * 0.28 + plunge * 0.34, 0.0, 0.95);
  if (alpha < 0.015) discard;
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const FOAM_FRAG = /* glsl */ `
uniform float uTime, uBoost;
uniform vec3 uLight, uTint;
varying vec2 vUv;
#include <fog_pars_fragment>
${NOISE_GLSL}
void main() {
  // Kart over nedslagssonen (hovedfoss i sentrum-venstre + sidekaskade til høyre).
  vec2 p = (vUv - 0.5) * vec2(3.6, 2.2);
  float dMain = length((p - vec2(-0.08, -0.02)) / vec2(0.85, 0.44));
  float dSide = length((p - vec2(0.84, -0.16)) / vec2(0.42, 0.28));
  float d = min(dMain, dSide);
  if (d > 1.85) discard;
  float ang = atan(p.y, p.x);
  float radial = wfFbm(vec2(ang * 2.5, d * 3.8 - uTime * 1.45));
  float boil = wfFbm(p * 3.6 + vec2(0.0, -uTime * 1.9));
  float lace = smoothstep(0.36, 0.74, boil * 0.65 + radial * 0.5);
  // Kokende skumkjerne + utovergående bølgeringer som fader helt til 0 mot kanten.
  float core = (1.0 - smoothstep(0.25, 1.15, d + (radial - 0.5) * 0.32)) * (0.45 + 0.55 * lace);
  float ripple = pow(max(0.0, cos(d * 18.0 - uTime * 5.8 + radial * 2.4)), 10.0)
    * smoothstep(0.35, 0.75, d) * (1.0 - smoothstep(0.85, 1.82, d));
  float alpha = clamp(core * 0.88 + ripple * 0.26, 0.0, 0.9);
  if (alpha < 0.01) discard;
  vec3 lit = (uLight * 0.78 + vec3(0.22, 0.25, 0.26)) * uTint * uBoost;
  vec3 col = lit * mix(vec3(0.54, 0.88, 0.90), vec3(0.96, 0.99, 1.0), clamp(core * 1.15, 0.0, 1.0));
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const SPRAY_VERT = /* glsl */ `
attribute vec4 aArc;
attribute float aKind; // 0 = sprutdråpe, 1 = myk yr/dis
uniform float uTime, uBoost;
uniform vec3 uLight, uTint;
varying vec3 vCol;
varying float vAlpha, vKind;
#include <fog_pars_vertex>
void main() {
  float life = aKind > 0.5 ? 2.4 : 0.95;
  float t = fract(aArc.w + uTime / life);
  vec3 p = position;
  if (aKind > 0.5) {
    // Dis/yr som stiger og driver rolig utover fra foten av fossen.
    p += vec3(aArc.x * t, aArc.z * (0.35 + t * 0.85), aArc.y * t);
  } else {
    // Ballistiske sprutdråper som spretter opp og lander tilbake i bassenget.
    p += vec3(aArc.x * t, 4.0 * aArc.z * t * (1.0 - t), aArc.y * t);
  }
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float size = aKind > 0.5 ? mix(70.0, 185.0, t) : mix(18.0, 32.0, 1.0 - t);
  gl_PointSize = clamp(size / max(-mvPosition.z, 0.5), 1.5, aKind > 0.5 ? 64.0 : 5.5);
  vCol = (uLight * 0.75 + vec3(0.24, 0.27, 0.28)) * uTint * uBoost * mix(vec3(0.84, 0.97, 1.0), vec3(0.74, 0.92, 0.95), aKind);
  vAlpha = aKind > 0.5 ? sin(t * 3.14159) * 0.17 : sin(t * 3.14159) * 0.72;
  vKind = aKind;
  #include <fog_vertex>
}`;

const SPRAY_FRAG = /* glsl */ `
varying vec3 vCol;
varying float vAlpha, vKind;
#include <fog_pars_fragment>
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r > 1.0) discard;
  float soft = vKind > 0.5 ? pow(1.0 - r, 2.2) : 1.0 - smoothstep(0.3, 1.0, r);
  gl_FragColor = vec4(vCol, vAlpha * soft);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Parabolsk buet vannslør fra utløpsrenna øverst og ned i kulpen. */
function cascadeGeometry(cx, width, topY, botY, zStart, zLip, zFall) {
  const segX = 14, segY = 24;
  const g = new THREE.PlaneGeometry(1, 1, segX, segY);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5; // 0..1 på tvers
    const v = 0.5 - p.getY(i); // 0 øverst -> 1 nederst
    let y, z;
    if (v < 0.14) {
      // Flat innstrømning i steinrenna som bøyer mykt ut mot leppa.
      const k = v / 0.14;
      y = topY - k * k * 0.07;
      z = zStart + (zLip - zStart) * k;
    } else {
      // Fritt fall langs parabel ut fra steinleppa.
      const s = (v - 0.14) / 0.86;
      y = (topY - 0.07) - (topY - 0.07 - botY) * Math.pow(s, 1.55);
      z = zLip + zFall * Math.pow(s, 0.72);
    }
    const spread = 1 + Math.pow(v, 1.2) * 0.24;
    const x = cx + (u - 0.5) * width * spread;
    // Svak konveks bue på tvers så strålen ser fyldig ut også fra siden.
    z += Math.sin(u * Math.PI) * 0.08 * (0.3 + 0.7 * v);
    p.setXYZ(i, x, y, z);
    uv.setXY(i, u, v);
  }
  g.computeVertexNormals();
  return g;
}

/** Ballistiske sprutdråper + myk stigende dis rundt nedslaget. */
function sprayPoints(light, shared) {
  const pos = [], arc = [], kind = [];
  let s = 41;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // 160 sprutdråper langs hoved- og sidefallet
  for (let i = 0; i < 160; i++) {
    const side = i >= 128;
    const ox = side ? 0.88 + (rand() - 0.5) * 0.42 : (rand() - 0.5) * 1.45;
    const oz = side ? 0.80 + (rand() - 0.5) * 0.16 : 0.92 + (rand() - 0.5) * 0.22;
    pos.push(ox, WATERFALL_BASE + 0.02, oz);
    arc.push((rand() - 0.5) * 0.95, 0.18 + rand() * 0.82, 0.22 + rand() * 0.55, rand());
    kind.push(0);
  }
  // 42 myke dis-/yrskyer ved foten av fossen
  for (let i = 0; i < 42; i++) {
    pos.push((rand() - 0.5) * 1.7 + 0.15, WATERFALL_BASE + 0.08, 0.88 + (rand() - 0.5) * 0.35);
    arc.push((rand() - 0.5) * 0.7, 0.25 + rand() * 0.85, 0.55 + rand() * 0.85, rand());
    kind.push(1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aArc', new THREE.Float32BufferAttribute(arc, 4));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-2, WATERFALL_BASE, 0), new THREE.Vector3(2.2, WATERFALL_BASE + 2.2, 2.4));
  g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), shared, { uLight: { value: light } }),
    transparent: true, depthWrite: false, vertexShader: SPRAY_VERT, fragmentShader: SPRAY_FRAG,
  });
  const pts = new THREE.Points(g, m);
  pts.name = 'waterfallSpray';
  pts.renderOrder = 4;
  return { pts, g, m };
}

/** Bygger animerte fosseffekter for alle 'waterfall'-gjenstander i nivået. */
export function createWaterfallFx(level, field, shared) {
  const group = new THREE.Group();
  group.name = 'waterfallFx';
  const falls = (level.objects ?? []).filter((o) => o.id === 'waterfall');
  if (!falls.length) return { group, vertices: 0, dispose() {} };
  const poseOf = poser(level), owned = [];
  let vertices = 0;
  for (const o of falls) {
    const pose = poseOf(o), size = objectSize(o), holder = new THREE.Group();
    holder.position.set(...tipOrigin(pose, size));
    holder.quaternion.set(...tipQuaternion(pose, size));
    holder.scale.setScalar(o.scale ?? 1);
    const sample = field ? field.sample(pose.x, WATERFALL_BASE + 1.4, pose.z + 0.8, 0, 1, 0) : [1, 1, 1];
    const light = new THREE.Vector3(sample[0], sample[1], sample[2]);
    const sheetMat = (speed, opacity) => {
      const m = new THREE.ShaderMaterial({
        uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), shared, {
          uLight: { value: light }, uSpeed: { value: speed }, uOpacity: { value: opacity },
        }),
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: SHEET_VERT, fragmentShader: SHEET_FRAG,
      });
      owned.push(m);
      return m;
    };

    // 1. Ytre hovedslør + indre dybdeslør + sekundær sidekaskade over høyre avsats.
    const layers = [
      [cascadeGeometry(0.0, 1.32, WATERFALL_LIP, WATERFALL_BASE - 0.08, -0.14, 0.34, 0.62), sheetMat(1.25, 0.92), 3],
      [cascadeGeometry(0.0, 1.18, WATERFALL_LIP - 0.06, WATERFALL_BASE - 0.08, -0.18, 0.24, 0.56), sheetMat(0.95, 0.62), 2],
      [cascadeGeometry(0.90, 0.44, 2.66, WATERFALL_BASE - 0.08, 0.16, 0.42, 0.42), sheetMat(1.15, 0.84), 3],
    ];
    for (const [g, m, order] of layers) {
      owned.push(g);
      vertices += g.attributes.position.count;
      const mesh = new THREE.Mesh(g, m);
      mesh.renderOrder = order;
      holder.add(mesh);
    }

    // 2. Kokende skum og bølgeringer på vannflaten ved foten av fossen.
    const foamGeo = new THREE.PlaneGeometry(3.6, 2.2);
    foamGeo.rotateX(-Math.PI / 2);
    foamGeo.translate(0.08, WATERFALL_BASE + 0.015, 0.96);
    const foamMat = new THREE.ShaderMaterial({
      uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), shared, { uLight: { value: light } }),
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv;\n#include <fog_pars_vertex>\nvoid main(){ vUv=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: FOAM_FRAG,
    });
    owned.push(foamGeo, foamMat);
    vertices += foamGeo.attributes.position.count;
    const foamMesh = new THREE.Mesh(foamGeo, foamMat);
    foamMesh.renderOrder = 3;
    holder.add(foamMesh);

    // 3. Ballistiske sprutdråper og svevende yr/dis.
    const { pts, g, m } = sprayPoints(light, shared);
    owned.push(g, m);
    vertices += g.attributes.position.count;
    holder.add(pts);

    group.add(holder);
  }
  return { group, vertices, dispose() { for (const d of owned) d.dispose(); } };
}
