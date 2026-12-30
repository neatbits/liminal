// Utseendet i visningen: tåke, eksponering og etterbehandling for oversikt og gåmodus. I gåmodus
// gjør stemningen (gen/moods.js) tåka tettere og bildet mørkere jo nærmere Nightmare.
import * as THREE from 'three';
import { getMood } from '../gen/moods.js';
import { gradeFor, NEUTRAL } from '../core/grades.js';
import { graphicsOptions } from '../core/graphics.js';
import { GRIME } from '../world/grime.js';
import { DETAIL } from '../world/relief.js';
import { SHAFTS } from '../world/shaft-mesh.js';
import { REAL_WATER } from '../world/water/realism.js';
import { CLOUDS } from '../world/cloud-baker.js';
import { WET_FOG } from '../world/wet-fog.js';
import { LAMP_HALOS } from '../world/lamp-halos.js';
import { PROP_BOUNCE } from '../world/object-shader.js';
import { sunDirection } from '../world/daylight.js';
import { CITY_HAZE } from '../world/flight-city.js';
import { HEAD_BOB } from './walker.js';

const SUN_DIR = new THREE.Vector3(...sunDirection()).normalize();
const SUN_STR = { golden: [0.46, [1.0, 0.72, 0.42]], dusk: [0.34, [0.95, 0.56, 0.44]], night: [0, null], overcast: [0, null] };
const TMP_COL = new THREE.Color();

export const OVERVIEW_BG = new THREE.Color('#d8d6cf');

/** Synkroniserer kontroller, sikteprikk og lydvolum fra innstillingene (viewer.js). */
export function syncControls(viewer) {
  const s = viewer.settings;
  viewer.walk.walker.sensitivity = s.sensitivity;
  viewer.walk.walker.headBob = HEAD_BOB[s.headBob] ?? 1;
  viewer.walk.walker.invertY = !!s.invertY;
  viewer.walk.input.setToggleRun(!!s.toggleRun);
  viewer.hud.setCrosshair(s.crosshair ?? 'auto');
  viewer.audio.setVolume(s.volume);
  viewer.music.setVolume(s.musicVolume ?? s.volume);
}

export function applyLook(viewer) {
  viewer.storeys?.setWalking(viewer.mode === 'walk'); // først: kan bytte viewer.world (view3d/storeys.js)
  const { world, scene, renderer, camera, settings } = viewer;
  const theme = world?.theme;
  if (!theme) return;
  const walking = viewer.mode === 'walk';
  const fog = scene.fog;
  let exposure = theme.exposure, fogDensity = 0;
  if (walking) {
    const mood = getMood(settings.mood);
    fogDensity = theme.fog.density * (viewer.level.fog ?? 1) * mood.fog;
    exposure = theme.exposure * mood.exposure;
    viewer.fogLight.setBase(fog.color.set(world.fogSky ? CITY_HAZE : theme.fog.color)); // mørkere der det er mørkt rundt deg (view3d/fog-light.js)
    camera.fov = settings.fov;
    world.setBoost(1);
  } else {
    fogDensity = 0;
    scene.background.copy(OVERVIEW_BG);
    camera.fov = 45;
    world.setBoost(1.15);
  }
  // Slitasjen følger stemningen i gåmodus (world/grime.js); editoren og Normal er rene. Av/på i grafikkmenyen
  // (core/graphics.js), som strukturen (av med Effects: Reduced) og lysstrålene (bare i gåmodus).
  const g = graphicsOptions(settings);
  GRIME.uWearOn.value = walking && g.wear ? 1 : 0;
  // Noclip bruker ikke stemningens skitt: der har områdene sin egen (view3d/zones.js, noclipGrime).
  GRIME.uGrime.value = viewer.explorer?.noclip?.active ? 0 : getMood(settings.mood).grime ?? 0;
  DETAIL.uDetail.value = g.detail ? 1 : 0;
  SHAFTS.uShafts.value = walking && g.shafts ? 1 : 0;
  REAL_WATER.uRealWater.value = g.realWater ? 1 : 0; // vannet og kaustikkene (world/water/realism.js)
  CLOUDS.uCloudsOn.value = g.clouds ? 1 : 0; // bakte volumetriske skyer (world/cloud-baker.js)
  const hasSky = walking && (world.hasSky || world.fogSky);
  const [sunStr, sunCol] = SUN_STR[viewer.level?.sky] ?? [0.28, [1.0, 0.93, 0.8]];
  viewer.postfx.setSun(hasSky && g.sunbeams && sunStr > 0 ? SUN_DIR : null, hasSky && g.sunbeams ? sunStr : 0, sunCol);
  // Våte vannlinjer, vanndammer og høydetåke med solspredning (world/wet-fog.js).
  const isWet = walking && g.detail && (!!world.water || theme.id === 'pool' || /wet|rain|damp|underpass|cistern/i.test(viewer.level?.name ?? ''));
  WET_FOG.uHasWater.value = walking && world.water ? 1 : 0;
  WET_FOG.uWetLevel.value = isWet ? (world.water ? 0.65 : 0.85) : 0;
  WET_FOG.uHeightFog.value = walking && (world.hasSky || world.fogSky || world.water) ? 1 : 0;
  WET_FOG.uFogBaseY.value = world.water ? -0.25 : 0;
  WET_FOG.uFogSunDir.value.copy(SUN_DIR);
  WET_FOG.uFogSunStr.value = hasSky && sunStr > 0 ? sunStr * 1.45 : 0;
  if (sunCol) WET_FOG.uFogSunCol.value.set(...sunCol);
  // Myke lyskjegler rundt innendørs taklamper (world/lamp-halos.js) og gulv-/tak-sprett på 3D-gjenstander.
  LAMP_HALOS.uHaloOn.value = walking && g.lampHalos ? 1 : 0;
  LAMP_HALOS.uHaloFog.value = Math.min(1, fogDensity * 24);
  TMP_COL.set(theme.fog.color);
  PROP_BOUNCE.uBounceFloor.value.set(0.35 + TMP_COL.r * 0.45, 0.35 + TMP_COL.g * 0.45, 0.35 + TMP_COL.b * 0.45);
  TMP_COL.set(theme.fixture?.color ?? '#ffffff');
  PROP_BOUNCE.uBounceCeil.value.set(0.55 + TMP_COL.r * 0.45, 0.55 + TMP_COL.g * 0.45, 0.55 + TMP_COL.b * 0.45);
  viewer.lookEase.autoExp.setEnabled(walking && g.autoExposure);
  viewer.zoneProbe?.setEnabled(walking && g.probes);
  camera.updateProjectionMatrix();
  world.setOutdoorView?.(walking); // landskapet: himmel, bakken utenfor og takene bare i gåmodus (world/build.js)
  world.water?.setMirror(walking);
  world.floorReflection?.setEnabled(walking && settings.effects !== 'reduced');
  world.mirrors?.setEnabled(walking && settings.effects !== 'reduced'); // speilene over vaskene (world/mirrors.js)
  viewer.postfx.setPortalRender(walking ? (r, s, c, target) => {
    const z = viewer.explorer?.noclip?.zones;
    return !!z?.active && z.portals.render(r, s, c, target, z);
  } : null);
  viewer.postfx.setBeforeRender(() => {
    const sights = walking ? viewer.explorer?.noclip?.zones?.sights : null; // Noclip: naboene bak veggene tegnes ikke (view3d/zone-sight.js)
    sights?.hide();
    world.floorReflection?.render(renderer, scene, camera);
    sights?.show(); // speilene og proben ser andre veier
    world.mirrors?.render(renderer, scene, camera);
    if (viewer.zoneProbe?.enabled) {
      const p = camera.position;
      const y0 = Math.floor(p.y / 4) * 4;
      const z = viewer.explorer?.noclip?.zones;
      const hide = [viewer.body?.group];
      if (z?.active) for (const [i, zone] of z.list.entries()) if (i !== z.c && zone?.world?.group) hide.push(zone.world.group);
      viewer.zoneProbe.capture(renderer, scene, { x0: p.x - 18, x1: p.x + 18, y0, y1: y0 + 6, z0: p.z - 18, z1: p.z + 18 }, hide);
    }
    sights?.hide();
  }, () => viewer.explorer?.noclip?.zones?.sights?.show());
  // Eksponeringen og sluttpasset: glir over når man krysser en skjøt i Noclip (view3d/look-ease.js).
  viewer.lookEase.setOverride(walking ? settings.visualLook ?? null : null);
  viewer.lookEase.set({
    exposure,
    fog: fogDensity,
    bloom: walking ? theme.bloom : theme.bloom * 0.5,
    bloomRadius: theme.bloomRadius,
    grain: walking ? g.grain : 0, // filmkornet: Off … Strong (core/graphics.js)
    vignette: walking ? 0.65 : 0.1,
    aberration: walking ? 0.0025 : 0,
    vhs: walking && settings.vhs,
    grade: g.grading ? gradeFor(theme.id, walking ? settings.mood : null) : NEUTRAL, // oversikten: bare temaets tone
  });
  viewer.hud.setVhs(walking && settings.vhs);
  viewer.audio.eerieScale = walking ? getMood(settings.mood).eerie : 1;
  viewer.audio.eerieExtra = (walking && getMood(settings.mood).sounds) || [];
}
