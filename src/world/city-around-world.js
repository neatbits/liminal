// Betongbyen rundt et vanlig nivå i 3D (world/city-around.js sier når): bymeshet fra flyturen (world/flight-city-mesh.js) med sin
// egen dis – ikke rommets tåke, som er ulik fra tema til tema – og himmelen over (world/sky-dome.js), sett gjennom ekte glass.
// Fargene justeres etter temaets eksponering, så byen ser lik ut fra alle temaene (som fra betongsalene). Bare i gåmodus.
import * as THREE from 'three';
import { skyOf } from '../core/windows.js';
import { cityLayout, cityFog } from './flight-city.js';
import { createFlightCity } from './flight-city-mesh.js';
import { createSkyDome, SKY_TIMES } from './sky-dome.js';
import { CITY_AROUND } from './city-around.js';

const REFERENCE = 1.15; // betongsalenes eksponering (core/themes-more.js concrete): der ser byen riktig ut

/** spec: world/city-around.js cityAroundSpec. Returnerer { city, update(time), dispose() }. */
export function createCityAround(level, theme, spec, made = null) {
  const sky = skyOf(level);
  const gain = REFERENCE / theme.exposure;
  const haze = new THREE.Color(CITY_AROUND.HAZE_COLOR).multiply(new THREE.Color(...cityFog(sky))).multiplyScalar(gain);
  const own = spec.ring ? { color: haze, density: CITY_AROUND.RING_HAZE, follow: true } : { color: haze, density: CITY_AROUND.HAZE };
  const city = createFlightCity(made?.city ?? cityLayout(spec, [level.w, level.h]), sky, { haze: own, made });
  city.setLight(gain);
  // Landskapet har sin egen himmel (world/build.js); rundt et tårn får byen en.
  const dome = spec.ring ? null : createSkyDome(level, theme, { haze, gain });
  if (!dome) return { city, update: (t, c) => city.update(t, c), dispose: () => city.dispose() };
  const b = level.skyBlend; // Noclip: mellom to tider (gen/noclip-sky.js)
  const time = b ? (b.t < 0.5 ? b.from : b.to) : level.sky;
  if (SKY_TIMES[time]) dome.setTime(time);
  // Himmelen i byens gruppe ('groundFar'): vises og skjules med byen (bare i gåmodus, bare én by i Noclip) og klippes ikke.
  city.group.add(dome.mesh);
  return {
    city,
    update: (t, c) => city.update(t, c),
    dispose() {
      city.dispose();
      dome.dispose();
    },
  };
}

/**
 * Byen rundt i verdenen (world/build.js): { group ('groundFar'), city, update(time), set(spec), dispose() }. set bygger den på nytt
 * (made: laget i bakgrunnen, world/city-remote.js) – Noclip (view3d/zones.js) gjør det når en nabo kommer til, så huset der naboen står, blir borte og naboen kles inn.
 */
export function cityAroundPart(level, theme, spec, made = null) {
  const group = Object.assign(new THREE.Group(), { name: 'groundFar' });
  let around = null;
  const part = {
    group,
    get city() {
      return around?.city ?? null;
    },
    update: (t, c) => around?.update(t, c),
    set(next, ready = null) {
      part.dispose();
      around = next ? createCityAround(level, theme, next, ready) : null;
      if (!around) return;
      around.city.group.traverse((m) => (m.userData.noClip = true)); // klippes ikke ved skjøtene (world/clip.js)
      group.add(around.city.group);
    },
    dispose() {
      if (!around) return;
      group.remove(around.city.group);
      around.dispose();
      around = null;
    },
  };
  part.set(spec, made);
  return part;
}
