// Himmelen i utendørs temaer (core/terrain.js): en kuppel rundt kameraet med øvre del av et HDRI-panorama (Kloofendal 48d
// Partly Cloudy av Greg Zaal, Poly Haven, CC0) – skyer, sol og trær, hus og åser i horisonten. Bildet er senket litt (SKY.shift)
// så horisonten står over vår bakke (world/outdoor-ground.js); under bildet er det disen i horisonten, i tåkens farge. Solen i
// dagslyset (world/daylight.js) kommer fra samme retning. Bare i gåmodus: oversikten har sin egne bakgrunn.
import * as THREE from 'three';
import skyUrl from '../assets/sky/meadow-sky.webp?url';
import { SKY } from './daylight.js';
import { isOutdoor } from '../core/terrain.js';

const RADIUS = 420; // innenfor kameraets far (500)

export function createSkyDome(level, theme) {
  if (!isOutdoor(level)) return null;
  const texture = new THREE.TextureLoader().load(skyUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uSky: { value: texture },
      uHaze: { value: new THREE.Color(theme.fog.color) },
      uGain: { value: (theme.daylight.dome ?? 1) / theme.exposure },
      uYaw: { value: SKY.yaw },
      uShift: { value: SKY.shift },
      uCrop: { value: SKY.crop },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uSky;
      uniform vec3 uHaze;
      uniform float uGain, uYaw, uShift, uCrop;
      varying vec3 vDir;
      void main() {
        vec3 V = normalize(vDir);
        float u = fract(0.5 + (atan(V.x, -V.z) - uYaw) / 6.2831853);
        float v = 0.5 - asin(clamp(V.y, -1.0, 1.0)) / 3.1415927 + uShift;
        vec2 uv = vec2(u, 1.0 - min(v, uCrop) / uCrop);
        // Der u hopper fra 1 til 0 ville mipmappingen valgt det minste nivået (en strek i himmelen): ta deriverte fra den
        // av u og u + ½ som er sammenhengende her.
        float ub = fract(u + 0.5);
        vec2 dx = vec2(abs(dFdx(u)) < abs(dFdx(ub)) ? dFdx(u) : dFdx(ub), dFdx(uv.y));
        vec2 dy = vec2(abs(dFdy(u)) < abs(dFdy(ub)) ? dFdy(u) : dFdy(ub), dFdy(uv.y));
        vec3 sky = textureGrad(uSky, uv, dx, dy).rgb;
        // Mot bunnen av bildet (forgrunnen i panoramaet) glir det over i disen.
        sky = mix(sky, uHaze, smoothstep(uCrop - 0.03, uCrop, v));
        gl_FragColor = vec4(sky * uGain, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 64, 32), material);
  mesh.name = 'skyDome';
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  // Følger kameraet, så himmelen alltid er like langt unna.
  mesh.onBeforeRender = (renderer, scene, camera) => {
    mesh.position.copy(camera.position);
    mesh.updateMatrixWorld();
  };
  return {
    mesh,
    setVisible(on) {
      mesh.visible = on;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
