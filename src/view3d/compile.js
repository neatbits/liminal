// Skyggeleggere som kompileres før de trengs. D3D bruker fra et par tideler til flere sekunder på hver, og tegnes noe før
// programmet er ferdig, står hele spillet og venter på det. Alt her kompileres i bakgrunnen (compileAsync).
import * as THREE from 'three';
import { uploadTextures, uploadImage } from '../world/texture-strips.js';
import { loadedSky } from '../world/sky-dome.js';
import { withFlash } from '../world/flashlight.js';
import { warmCoreShaders } from './shader-warm.js';

let keptChalk = null; // holder krittavle-shaderen i live så første krittmerke aldri kompileres midt i et nivåbytte

/**
 * Kompilerer mot bufferet etterbehandlingen tegner scenen i (view3d/postfx.js): mot skjermen velger three.js andre
 * varianter (tonemapping og fargerom), og da ble de riktige kompilert likevel – midt i et bilde.
 */
export function compileFor(viewer, object) {
  const { renderer, camera, scene, postfx } = viewer;
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(postfx.composer.readBuffer);
  try {
    return renderer.compileAsync(object, camera, scene).then(() => firstUse(renderer, object));
  } finally {
    renderer.setRenderTarget(before);
  }
}

/** Første bruk av et ferdig program slår opp uniformene (2–15 ms hver): noen få om gangen, ikke alle i det første bildet. */
async function firstUse(renderer, object) {
  const programs = new Set();
  object.traverse((o) => {
    for (const m of [o.material ?? []].flat()) programs.add(renderer.properties.get(m).currentProgram);
  });
  let from = performance.now();
  for (const program of programs) {
    if (!program?.isReady?.() || !program.program) continue; // kastet imens
    program.getUniforms();
    program.getAttributes();
    if (performance.now() - from < 3) continue;
    await new Promise((next) => requestAnimationFrame(next));
    from = performance.now();
  }
}

/** Kroppen man går i (view3d/player-body.js) synes først i et speil: 14 programmer og teksturene midt i det bildet. */
export function warmBody(viewer, body) {
  setTimeout(() => warmCoreShaders(viewer).catch(() => {}), 700); // varmer DoF (kikkert) og klippede shadere i bakgrunnen på startmenyen
  body.whenLoaded = () => compileFor(viewer, body.group).then(() => uploadTextures(viewer.renderer, body.group)).catch(() => {});
}

/** Når en tur i Noclip begynner: alt i det første området (også det bak en), kritt-shaderen og himmelen over byen. */
export function warmStart(viewer, world) {
  compileFor(viewer, world.group).catch(() => {});
  if (!keptChalk) {
    const map = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
    keptChalk = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), withFlash(new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.04, depthWrite: false }), [0.92, 0.9, 0.84]));
  }
  compileFor(viewer, keptChalk).catch(() => {});
  loadedSky().then((texture) => uploadImage(viewer.renderer, texture)).catch(() => {});
}

/** Vannet i et område som ikke er tatt i bruk, er uten speiling; varianten med speiling (den man får ved skjøten) kompileres og størrelses-varmes på forhånd. */
export function warmWater(viewer, water) {
  if (!water || !viewer.settings.waterReflections) return Promise.resolve();
  water.setQuality(true);
  if (viewer._rtW && viewer._rtH) water.setSize(viewer._rtW, viewer._rtH);
  return compileFor(viewer, water.mesh).catch(() => {}).finally(() => {
    if (viewer.world?.water !== water) water.setQuality(false); // three.js beholder begge programmene og render-målene
  });
}

const SHELL = new Set(['wall', 'floor', 'ceiling']); // det man ikke kan være uten: ventes på

/**
 * Når alt i et område må vises før det er ferdig kompilert (view3d/zone-show.js hurry): det som ikke er klart, kommer når det er det,
 * i stedet for at bildet står. Gulv, vegger og tak tegnes likevel med en gang.
 */
export function showWhenReady(viewer, world) {
  const { properties } = viewer.renderer;
  const ready = (m) => properties.get(m).currentProgram?.isReady?.() ?? true;
  const shell = new Set(), waiting = new Set();
  world.group.traverse((o) => {
    for (const m of [o.material ?? []].flat()) if (SHELL.has(o.name)) shell.add(m); else if (m.visible && !ready(m)) waiting.add(m);
  });
  for (const m of waiting) if (shell.has(m)) waiting.delete(m); else m.visible = false;
  const check = () => {
    for (const m of waiting) if (!world.group.parent || ready(m)) { m.visible = true; waiting.delete(m); }
    if (waiting.size) requestAnimationFrame(check);
  };
  if (waiting.size) requestAnimationFrame(check);
}
