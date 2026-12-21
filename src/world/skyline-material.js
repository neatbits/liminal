// Uniformene til byen i horisonten (world/skyline-glsl.js) for vindusutsikten (world/window-landscape.js): omrisset som tekstur,
// retningen, fargene etter himmelen og de røde lysene. Omrisset regnes ut én gang per utsikt (world/skyline.js) og huskes.
import * as THREE from 'three';
import { SKYLINE, skylineProfile } from './skyline.js';
import { cityDaylight } from './flight-city.js';

const STONE = '#c3a89c'; // den rosa betongen (core/window-views.js concrete)
const HAZE = '#c6b2a8';
const FOG = 0.0003; // disen per meter ved clarity 1: byen 2,3 km unna er halvveis borte i disen
const profiles = new Map(); // nøkkel → omriss (få: et par utsikter per tur)

function profileFor(spec, eye) {
  const key = `${spec.dist}|${spec.side.toFixed(4)}|${spec.seed}|${eye.toFixed(1)}`;
  if (!profiles.has(key)) {
    if (profiles.size > 6) profiles.delete(profiles.keys().next().value);
    profiles.set(key, skylineProfile({ dist: spec.dist, side: spec.side, seed: spec.seed, eye }));
  }
  return profiles.get(key);
}

/**
 * spec: world/skyline.js skylineFor; view: utsikten (groundY gir øyehøyden); tint: fargen i dagslyset; skyBottom: himmelen nederst.
 * @returns {{ defines, uniforms, texture, tick() }} tick: tiden for blinkingen (kalles før hver tegning).
 */
export function skylineUniforms(spec, view, sky, tint, skyBottom) {
  const eye = Math.max(2, -view.groundY + 1.7);
  const profile = profileFor(spec, eye);
  const texture = new THREE.DataTexture(profile.slices, SKYLINE.BINS, SKYLINE.SLICES, THREE.RGBAFormat, THREE.FloatType);
  texture.magFilter = texture.minFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  const day = cityDaylight(sky);
  const lights = Array.from({ length: SKYLINE.LIGHTS }, (_, i) => {
    const l = profile.lights[i];
    return l ? new THREE.Vector4(...l) : new THREE.Vector4(0, 0, 0, 0);
  });
  const len = Math.hypot(...spec.dir) || 1;
  const uniforms = {
    uSkyline: { value: texture },
    uCityView: { value: new THREE.Vector4(spec.dir[0] / len, spec.dir[1] / len, profile.az[0], profile.az[1]) },
    uCityLook: { value: new THREE.Vector4(eye, FOG / spec.clarity, day.lit, 0) },
    uCityStone: { value: tint(STONE).multiplyScalar(Math.max(0.35, day.light)) },
    uCityHaze: { value: skyBottom.clone().lerp(tint(HAZE), 0.35) },
    uCityNight: { value: day.night },
    uCityLights: { value: lights },
  };
  const defines = { SKYLINE: 1, SKYLINE_SLICES: SKYLINE.SLICES, SKYLINE_LIGHTS: SKYLINE.LIGHTS };
  return { defines, uniforms, texture, tick: () => { uniforms.uCityLook.value.w = performance.now() / 1000; } };
}
