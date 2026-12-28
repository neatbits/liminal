// Utebassenget (plaststrimmel-sluse, ekte åpen alpehimmel og fjellpanorama rundt en lav snødekt
// steinkant, 3D-snøfnugg rundt spilleren) og glass-badstua (damp og dugg på badstuglasset).
import * as THREE from 'three';
import panoUrl from '../assets/sky/alpine-view.webp?url';
import { createPoolSteam } from './pool-steam.js';
import { outdoorLight } from './landscape-alpine.js';
import { ALPINE } from './alpine-shader.js';
import { OUTDOOR } from '../gen/pool-sauna.js';
import { createChaletFacade } from './pool-facade.js';

const STRIP_COUNT = 14;
const FLAKE_COUNT = 260;
const hash = (k) => ((Math.sin(k * 93.71 + 4.2) * 43758.5453) % 1 + 1) % 1;

let outdoorPano = null;
function getPano() {
  if (outdoorPano) return outdoorPano;
  outdoorPano = new THREE.TextureLoader().load(panoUrl);
  outdoorPano.colorSpace = THREE.SRGBColorSpace;
  outdoorPano.wrapS = THREE.RepeatWrapping;
  outdoorPano.minFilter = THREE.LinearMipmapLinearFilter;
  outdoorPano.anisotropy = 4;
  return outdoorPano;
}

/**
 * Gjennomsiktige plaststrimler (alpebad-sluse) som henger fra bueåpningen ned i vannkanten
 * (x = 35,12, z = 6..8) og svinger til side når spilleren svømmer gjennom dem.
 */
export function createStripCurtain() {
  const group = new THREE.Group();
  group.name = 'swimCurtain';
  const topY = OUTDOOR.ARCH_CEILING - 0.02;
  const h = topY - (OUTDOOR.POOL.water - 0.06);
  const span = OUTDOOR.CURTAIN_Z[1] - OUTDOOR.CURTAIN_Z[0];
  const sw = span / STRIP_COUNT + 0.025;

  const railMat = new THREE.MeshBasicMaterial({ color: '#9ba4aa' });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, span + 0.06), railMat);
  rail.position.set(OUTDOOR.CURTAIN_X, topY, (OUTDOOR.CURTAIN_Z[0] + OUTDOOR.CURTAIN_Z[1]) / 2);
  group.add(rail);

  const stripGeo = new THREE.BoxGeometry(0.012, h, sw);
  stripGeo.translate(0, -h / 2, 0);
  const stripMat = new THREE.MeshBasicMaterial({
    color: '#d8eef4', transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false,
  });

  const strips = [];
  for (let i = 0; i < STRIP_COUNT; i++) {
    const z = OUTDOOR.CURTAIN_Z[0] + (i + 0.5) * (span / STRIP_COUNT);
    const mesh = new THREE.Mesh(stripGeo, stripMat);
    mesh.position.set(OUTDOOR.CURTAIN_X + (i % 2 ? 0.012 : -0.012), topY, z);
    mesh.renderOrder = 4;
    group.add(mesh);
    strips.push({ mesh, z, angle: 0, vel: 0, phase: i * 0.65 });
  }

  return {
    group,
    update(dt, time, px, pz, wind, light) {
      dt = Math.min(dt, 0.05);
      if (light) {
        const l = Math.min(1.1, 0.35 + (light[0] + light[1] + light[2]) * 0.25);
        stripMat.color.setRGB(0.84 * l, 0.93 * l, 0.96 * l);
        railMat.color.setRGB(0.62 * l, 0.65 * l, 0.68 * l);
      }
      let pushed = false;
      for (const s of strips) {
        const dx = px - OUTDOOR.CURTAIN_X;
        const dz = pz - s.z;
        let target = Math.sin(time * 1.4 + s.phase) * (0.03 + wind * 0.06);
        if (Math.abs(dx) < 0.72 && Math.abs(dz) < 0.52) {
          const push = (1 - Math.abs(dx) / 0.72) * (1 - Math.abs(dz) / 0.52);
          target = (dx >= 0 ? -1 : 1) * (0.65 + push * 0.55);
          pushed = true;
        }
        const acc = (target - s.angle) * 28 - s.vel * 5.2;
        s.vel += acc * dt;
        s.angle += s.vel * dt;
        s.mesh.rotation.z = s.angle;
      }
      return pushed;
    },
    dispose() {
      rail.geometry.dispose();
      stripGeo.dispose();
      railMat.dispose();
      stripMat.dispose();
      group.removeFromParent();
    },
  };
}

/**
 * Ekte åpent uteområde øst for glassveggen: 360° alpefjell-panorama + åpen himmel (døgn, stjerner,
 * nordlys, snødis) over en lav snødekt steinkant, pluss 3D-snøfnugg, damp og utvendig hyttefasade bakover mot hallen.
 */
export function createOutdoorAtmosphere() {
  const group = new THREE.Group();
  group.name = 'outdoorAtmosphere';
  const { DECK, POOL } = OUTDOOR;
  const cx = (DECK.x0 + DECK.x1 + 1) / 2;
  const cz = (DECK.z0 + DECK.z1 + 1) / 2;

  // Uendelig fjell- og himmelomgivelse som ligger strengt øst for hallveggen (x ≥ 36,02), så den aldri klipper inn i hallen.
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uPano: { value: getPano() },
      uTop: { value: new THREE.Color('#8ec0e8') },
      uBot: { value: new THREE.Color('#e4eef4') },
      uTint: { value: new THREE.Color('#ffffff') },
      uSkyMix: { value: 0 },
      uNight: { value: 0 },
      uAurora: { value: 0 },
      uHaze: { value: 0 },
      uTime: { value: 0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPano;
      uniform vec3 uTop, uBot, uTint;
      uniform float uSkyMix, uNight, uAurora, uHaze, uTime;
      varying vec3 vWorld;
      float star(vec3 d) {
        vec3 p = d * 210.0;
        float r = fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        return step(0.9965, r) * smoothstep(0.42, 0.0, length(fract(p) - 0.5));
      }
      void main() {
        vec3 V = normalize(vWorld - cameraPosition);
        float h = clamp(V.y, 0.0, 1.0);
        // Fjellpanorama langs horisonten (samme alpeutsikt som nordvinduet) som glir over i åpen himmel oppover.
        float u = fract(${ALPINE.NORTH.toFixed(3)} + atan(V.x, -V.z) / 6.2831853);
        float v = 0.5 - asin(clamp(V.y, -1.0, 1.0)) / 3.1415927;
        vec2 uv = vec2(u, 1.0 - clamp((v - ${ALPINE.CROP[0].toFixed(3)}) / ${ALPINE.CROP[1].toFixed(3)}, 0.002, 0.998));
        vec3 p = texture2D(uPano, uv).rgb;
        float isSky = smoothstep(0.04, 0.16, p.b - p.r) * smoothstep(0.22, 0.4, p.b);
        vec3 grad = mix(uBot, uTop, pow(h, 0.6));
        grad += vec3(0.92, 0.95, 1.0) * star(V) * uNight * smoothstep(0.08, 0.45, h);
        if (uAurora > 0.01) {
          float band = sin(V.x * 5.0 + uTime * 0.25 + sin(V.z * 4.0) * 1.2) * 0.5 + 0.5;
          float glow = pow(band, 3.0) * smoothstep(0.15, 0.65, h) * uAurora;
          grad += mix(vec3(0.12, 0.85, 0.55), vec3(0.45, 0.25, 0.85), V.z * 0.5 + 0.5) * glow * 0.7;
        }
        vec3 col = mix(p * uTint, mix(p * uTint, grad, uSkyMix), isSky);
        // Over panoramaets øvre kant (h > 0,32) vises ren åpen himmel/stjerner/nordlys.
        col = mix(col, grad, smoothstep(0.26, 0.42, h));
        // Snøbakke nedover mot horisonten under V.y < 0.
        vec3 snowCol = vec3(0.86, 0.9, 0.96) * max(uTint, vec3(0.07, 0.085, 0.13));
        col = mix(col, snowCol, smoothstep(0.02, -0.06, V.y));
        col = mix(col, snowCol * 0.95, uHaze * 0.55);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const [sw, sh, sd] = [22, 20, 32];
  const dome = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), skyMat);
  dome.position.set(DECK.x0 + 0.04 + sw / 2, 1.5 + sh / 2, cz);
  dome.renderOrder = -2;
  group.add(dome);

  // Utvendig nordisk trefasade på hallen + takskjegg og snøkanter rundt utebassenget.
  const facade = createChaletFacade();
  group.add(facade.group);

  // 3D-snøfnugg som daler ned i uteområdet rundt hodet på spilleren.
  const pos = new Float32Array(FLAKE_COUNT * 3);
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.6, 'rgba(240,248,255,0.55)');
  gr.addColorStop(1, 'rgba(240,248,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const flakeTex = new THREE.CanvasTexture(c);
  const snowMat = new THREE.PointsMaterial({ map: flakeTex, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false, color: '#f4f8ff' });
  const flakes = new THREE.Points(snowGeo, snowMat);
  flakes.frustumCulled = false;
  flakes.renderOrder = 5;
  group.add(flakes);

  const steam = createPoolSteam({ x0: POOL.x0, z0: POOL.z0, x1: POOL.x1, z1: POOL.z1, water: POOL.water });
  group.add(steam.group);

  const [x0, x1, z0, z1] = [DECK.x0 + 0.08, DECK.x1 + 0.92, DECK.z0 + 0.08, DECK.z1 + 0.92];
  const tintTmp = new THREE.Color();
  return {
    group,
    update(time, day, snow, aurora, light) {
      skyMat.uniforms.uTop.value.set(day.sky.sky[0]);
      skyMat.uniforms.uBot.value.set(day.sky.sky[1]);
      outdoorLight(day.sky, tintTmp);
      skyMat.uniforms.uTint.value.copy(tintTmp);
      skyMat.uniforms.uSkyMix.value = day.skyMix ?? 0;
      skyMat.uniforms.uNight.value = day.night;
      skyMat.uniforms.uAurora.value = aurora;
      skyMat.uniforms.uHaze.value = snow.haze ?? 0;
      skyMat.uniforms.uTime.value = time;

      facade.update(day.daylight);

      const density = Math.max(0.16, snow.density);
      const active = Math.round(FLAKE_COUNT * Math.min(1, density));
      snowGeo.setDrawRange(0, active);
      snowMat.opacity = 0.45 + density * 0.45;
      const b = 0.35 + day.daylight * 0.65;
      snowMat.color.setRGB(b, b * 1.02, Math.min(1, b * 1.06));
      for (let i = 0; i < active; i++) {
        const speed = 0.65 + hash(i * 2.1) * 0.65 + snow.wind * 0.25;
        const fall = 6.2;
        const y = POOL.water + fall - ((time * speed + hash(i * 4.3) * fall) % fall);
        const x = x0 + ((hash(i * 1.7) * (x1 - x0) + time * snow.wind * 0.45 + Math.sin(time * 1.1 + i) * 0.28) % (x1 - x0) + (x1 - x0)) % (x1 - x0);
        const z = z0 + ((hash(i * 3.3) * (z1 - z0) + Math.cos(time * 0.9 + i * 1.4) * 0.28) % (z1 - z0) + (z1 - z0)) % (z1 - z0);
        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;
      }
      snowGeo.attributes.position.needsUpdate = true;

      const steamAmt = Math.min(1, 0.55 + (1 - day.daylight) * 0.3 + snow.density * 0.25);
      steam.update(time, steamAmt, light);
    },
    dispose() {
      dome.geometry.dispose();
      skyMat.dispose();
      facade.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      flakeTex.dispose();
      steam.dispose();
      group.removeFromParent();
    },
  };
}
