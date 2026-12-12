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
import { HEAD_BOB } from './walker.js';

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
    viewer.fogLight.setBase(fog.color.set(theme.fog.color)); // mørkere der det er mørkt rundt deg (view3d/fog-light.js)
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
  camera.updateProjectionMatrix();
  world.setOutdoorView?.(walking); // landskapet: himmel, bakken utenfor og takene bare i gåmodus (world/build.js)
  world.water?.setMirror(walking);
  world.floorReflection?.setEnabled(walking && settings.effects !== 'reduced');
  world.mirrors?.setEnabled(walking && settings.effects !== 'reduced'); // speilene over vaskene (world/mirrors.js)
  viewer.postfx.setBeforeRender(() => {
    world.floorReflection?.render(renderer, scene, camera);
    world.mirrors?.render(renderer, scene, camera);
  });
  // Eksponeringen og sluttpasset: glir over når man krysser en skjøt i Noclip (view3d/look-ease.js).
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
