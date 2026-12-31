// Skyggeleggere som kompileres før de trengs. D3D bruker fra et par tideler til flere sekunder på hver, og tegnes noe før
// programmet er ferdig, står hele spillet og venter på det. Alt her kompileres i bakgrunnen (compileAsync).
import * as THREE from 'three';
import { uploadTextures, uploadImage } from '../world/texture-strips.js';
import { loadedSky } from '../world/sky-dome.js';
import { withFlash } from '../world/flashlight.js';
import { isBoosted } from '../world/frame-budget.js';
import { warmCoreShaders } from './shader-warm.js';
import { CompileQueue } from './compile-queue.js';
import { ProgramKeep } from './program-keep.js';

const nextFrame = (fn) => (globalThis.document?.hidden ? setTimeout(fn, 16) : requestAnimationFrame(fn));
const queue = new CompileQueue({ unlimited: isBoosted, frame: nextFrame });
const keeps = new WeakMap(); // renderer → ProgramKeep

let keptChalk = null; // holder krittavle-shaderen i live så første krittmerke aldri kompileres midt i et nivåbytte

/**
 * Kompilerer mot bufferet etterbehandlingen tegner scenen i (view3d/postfx.js): mot skjermen velger three.js andre
 * varianter (tonemapping og fargerom), og da ble de riktige kompilert likevel – midt i et bilde.
 * Skyggeleggerne bes om noen få om gangen (view3d/compile-queue.js). alive: usant når object er kastet.
 */
export function compileFor(viewer, object, alive) {
  const { renderer } = viewer;
  const clipping = renderer.localClippingEnabled; // slik den er nå, også for det som må vente i køen
  const jobs = distinct(object).map((o) => queue.add(() => compileOne(viewer, o, clipping), alive));
  return Promise.all(jobs).then(() => firstUse(renderer, object));
}


/** Én del for hver skyggelegger som kan trengs: samme materiale gir ulike programmer på ulike slags geometri. */
function distinct(object) {
  const found = new Map();
  object.traverse((o) => {
    if (!o.material) return;
    const kind = [o.isInstancedMesh, o.isSkinnedMesh, o.isBatchedMesh, o.isPoints, Boolean(o.instanceColor), o.receiveShadow, Object.keys(o.geometry?.attributes ?? {}), Object.keys(o.geometry?.morphAttributes ?? {})];
    const key = `${[o.material].flat().map((m) => m.uuid)} ${kind.join()}`;
    if (!found.has(key)) found.set(key, o);
  });
  return [...found.values()];
}

function compileOne(viewer, object, clipping) {
  const { renderer, camera, scene, postfx } = viewer;
  const before = [renderer.getRenderTarget(), renderer.localClippingEnabled];
  // Bare denne delen, ikke det som henger under den (det har sine egne jobber).
  const alone = (o) => ({ traverse: (fn) => fn(o), traverseVisible: () => {} });
  if (!keeps.has(renderer)) keeps.set(renderer, new ProgramKeep());
  renderer.setRenderTarget(postfx.composer.readBuffer);
  renderer.localClippingEnabled = clipping;
  try {
    const ready = renderer.compileAsync(alone(object), camera, scene);
    keeps.get(renderer).hold(renderer, object, (material) => renderer.compile(alone(Object.create(object, { material: { value: material } })), camera, scene));
    return ready;
  } finally {
    renderer.setRenderTarget(before[0]);
    renderer.localClippingEnabled = before[1];
  }
}

/** Man står ved skjøten: alt som venter i køen, bes om nå. */
export const compileRest = () => queue.flush();

/** Alt i en verden, del for del (compileFor): selv det å be om programmene tok 10–20 ms i ett bilde. alive: usant når verdenen er kastet. */
export async function compileSliced(viewer, group, alive = () => true) {
  const waits = [];
  let from = performance.now();
  for (const part of [...group.children]) {
    waits.push(compileFor(viewer, part, alive).catch(() => {}));
    if (performance.now() - from < 4) continue;
    await new Promise((next) => requestAnimationFrame(next));
    if (!alive()) return;
    from = performance.now();
  }
  await Promise.all(waits);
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
  // Havet utenfor kartet (far) har sitt eget, uklippede program: uten det sto bildet i 0,2 s ved skjøten til nivå 78.
  return Promise.all([water.mesh, water.far].filter(Boolean).map((mesh) => compileFor(viewer, mesh))).catch(() => {}).finally(() => {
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
