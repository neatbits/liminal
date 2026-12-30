// Lysene i betongbyen under flyturen (world/flight-city-mesh.js): røde varsellys på toppen av de høyeste byggene og antennemastene
// (world/flight-city-roofs.js), som blinker sakte og i takt: punkter (én tegning) uten tåke, så de synes langt borte. Gatelyktene er
// slukket (byen er tom, world/city-streets.js). Takene man kan lande på (city.pads) får en malt ring og grønne lys rundt, som blinker
// sakte, så de synes fra lufta.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createCityMist } from './city-mist.js';
import { createCityDiscoveries } from './flight-city-discoveries.js';

const BLINK = 1.6; // s mellom blinkene

let cachedGlow = null;

/** En rund glød (canvas, bufret én gang for alle bynivåer). */
function glow() {
  if (cachedGlow) return cachedGlow;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.25)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return (cachedGlow = map);
}

function points(list, map, color, size, fog) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
  const m = new THREE.PointsMaterial({ map, color, size, sizeAttenuation: true, transparent: true, depthWrite: false, fog, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.userData.noClip = true;
  return p;
}

/** Ringene på takene man kan lande på: to sirkler malt på betongen, og lysene rundt. */
function padMarks(pads) {
  const rings = [];
  const lights = [];
  for (const [x0, z0, x1, z1, top] of pads) {
    const [x, z, r] = [(x0 + x1) / 2, (z0 + z1) / 2, Math.min(x1 - x0, z1 - z0) / 2 - 2.5];
    for (const [a, b] of [[r - 0.7, r], [r * 0.42 - 0.5, r * 0.42]]) rings.push(new THREE.RingGeometry(a, b, 48).rotateX(-Math.PI / 2).translate(x, top + 0.04, z));
    for (let k = 0; k < 12; k++) lights.push([x + Math.cos((k / 12) * Math.PI * 2) * (r + 1.2), top + 0.25, z + Math.sin((k / 12) * Math.PI * 2) * (r + 1.2)]);
  }
  const paint = new THREE.MeshBasicMaterial({ color: '#b9ad8a', fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(mergeGeometries(rings), paint);
  mesh.userData.noClip = true;
  return { mesh, lights };
}

/** { group, update(time), dispose() } for byen (cityLayout). */
export function createCityExtras(city, sky) {
  const group = new THREE.Group();
  group.name = 'cityLights';
  const map = glow();
  const warn = points(city.warn ?? [], map, '#ff2a12', 3.2, false);
  group.add(warn);
  const mist = createCityMist(city, sky);
  const discoveries = createCityDiscoveries(city, map);
  group.add(mist.mesh, discoveries.group);
  const pads = city.pads?.length ? padMarks(city.pads) : null;
  const padLights = pads ? points(pads.lights, map, '#7dff9a', 1.3, false) : null;
  if (pads) group.add(pads.mesh, padLights);
  return {
    group,
    update(time) {
      const t = (time % BLINK) / BLINK;
      warn.material.opacity = 0.12 + 0.88 * Math.exp(-((t - 0.15) ** 2) / 0.012);
      if (padLights) padLights.material.opacity = 0.55 + 0.45 * Math.cos(time * 2.2);
      mist.update(time);
      discoveries.update(time);
    },
    dispose() {
      if (pads) {
        pads.mesh.geometry.dispose();
        pads.mesh.material.dispose();
      }
      for (const p of [warn, padLights].filter(Boolean)) {
        p.geometry.dispose();
        p.material.dispose();
      }
      mist.dispose();
      discoveries.dispose();
    },
  };
}
