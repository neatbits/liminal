// Lyskartene for en verden (grafikkinnstillingen Lighting detail, world/lightmap.js). Verdenen bygges som før med lyset
// i hjørnene; lyskartet regnes etterpå i en bakgrunnstråd (world/bake-remote.js; ellers litt om gangen, world/frame-budget.js), så
// verken editoren eller overgangene i Noclip hakker, og byttes inn når det er ferdig. Bare de store flatene (gulv, tak,
// vegger, bassengbunn, fliser og butikkenes egne flater); dører, rekkverk og gjenstander har fortsatt lyset i hjørnene.
// Lyskartmaterialene bruker de samme uniformene som de vanlige (strøm, blinking, lysfarge, lommelykt følger med) og den
// samme, eventuelt klippede, skyggeleggeren (world/clip.js). Av igjen: de vanlige materialene settes tilbake.
import * as THREE from 'three';
import { inBudget } from './frame-budget.js';
import { lightmapBaker } from './lightmap-bake.js';
import { bakeLightmapRemote } from './bake-remote.js';

const KEYS = /^(floor|ceiling|wall|tileFloor|finishFloor_\d+|tileWall|basin|house(Floor|Wall|Ceiling)|shop(Floor|Wall|Ceiling)_\d+)$/;
const worlds = new Set(); // alle levende verdener (etasjer, Noclip-områder): valget gjelder alle
let wanted = false;
let gpu = null; // { compile(object) → Promise, upload(texture) → Promise } fra visningen: forbereder byttet uten hakk
/** Sekunder lyskartet glir inn over lyset i hjørnene når det er ferdig: et brått bytte synes på gulvet mens man går (Noclip). */
export const FADE = 2.5;

/** Visningen (view3d/viewer.js) gir tilgang til grafikkortet: skyggeleggerne kompileres og atlaset lastes opp først. */
export function setLightmapGpu(api) {
  gpu = api;
}

/** Grafikkinnstillingen: lyskart i alle verdenene (de som mangler, regnes ut), eller lyset i hjørnene igjen. */
export function setLightmaps(on) {
  wanted = on;
  for (const w of worlds) w.enable(on);
}

/** @returns {{ enable(on), dispose(), state, ready: Promise }} for flatene i group, med lysfeltet field. */
export function createLightmapper(group, field) {
  const meshes = [];
  group.traverse((o) => {
    if (o.isMesh && KEYS.test(o.name) && o.material?.isShaderMaterial && o.geometry.attributes.aAo) meshes.push(o);
  });
  let state = 'idle'; // 'baking', 'ready', 'none' (ingenting å regne, eller for stort) eller 'disposed'
  let enabled = false;
  let textures = null;
  let finished;
  const ready = new Promise((resolve) => (finished = resolve));
  const lit = new Map(); // vanlig materiale → lyskartmateriale
  const mix = { value: 1 }; // 0 = lyset i hjørnene, 1 = lyskartet (felles for alle lyskartmaterialene i verdenen)

  function litFor(base) {
    if (!lit.has(base)) {
      const m = new THREE.ShaderMaterial({
        uniforms: { ...base.uniforms, lmA: { value: textures[0] }, lmB: { value: textures[1] }, uLmMix: mix },
        defines: { ...base.defines, USE_LIGHTMAP: '' },
        vertexShader: base.vertexShader, fragmentShader: base.fragmentShader, fog: base.fog, side: base.side,
      });
      m.clipping = base.clipping;
      m.clippingPlanes = base.clippingPlanes;
      m.userData.clipped = base.userData.clipped;
      lit.set(base, m);
    }
    return lit.get(base);
  }

  /** Lyskartet glir inn (0 → 1 over FADE s); uten bilder (Node) er det inne med en gang. */
  function fadeIn() {
    if (typeof requestAnimationFrame !== 'function') return void (mix.value = 1);
    const t0 = performance.now();
    mix.value = 0;
    const step = () => {
      if (state !== 'ready' || !enabled) return void (mix.value = 1);
      mix.value = Math.min(1, (performance.now() - t0) / (FADE * 1000));
      if (mix.value < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function swap(on, fade = false) {
    if (on && fade) fadeIn();
    for (const mesh of meshes) {
      if (on) mesh.material = litFor((mesh.userData.vertexMaterial ??= mesh.material));
      else if (mesh.userData.vertexMaterial) mesh.material = mesh.userData.vertexMaterial;
    }
  }

  let job = null; // i bakgrunnstråden
  let run = 0; // øker når en utregning avbrytes (valget slått av), så den gamle stopper selv om en ny starter

  /** Hjørnene i alle firkantene, i rekkefølgen flatene kommer (12 tall per firkant). */
  function allQuads() {
    const pos = new Float32Array(meshes.reduce((n, m) => n + Math.floor(m.geometry.attributes.position.array.length / 12) * 12, 0));
    let at = 0;
    for (const { geometry } of meshes) {
      const { array } = geometry.attributes.position;
      const length = Math.floor(array.length / 12) * 12;
      pos.set(array.length === length ? array : array.subarray(0, length), at);
      at += length;
    }
    return pos;
  }

  async function bake() {
    state = 'baking';
    const mine = ++run;
    const live = () => mine === run && state === 'baking';
    const started = performance.now();
    await null; // buildWorld() ferdig først
    if (!live()) return;
    const pos = allQuads();
    job = bakeLightmapRemote(field, pos); // i en bakgrunnstråd …
    let out = (await job)?.out;
    if (!live()) return;
    if (out === undefined) { // … eller her, i tidsbudsjettet; gjenstandene går foran (world/frame-budget.js)
      const baker = lightmapBaker(pos, field);
      await inBudget((ms) => !live() || baker.run(ms), live, { wait: true });
      if (!live()) return;
      out = baker.out;
    }
    if (!out) { state = 'none'; return void finished(); } // ingenting å regne, eller for stort
    textures = [out.A, out.B].map((data) => {
      const t = new THREE.DataTexture(data, out.width, out.height, THREE.RGBAFormat);
      t.magFilter = t.minFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
      return t;
    });
    let at = 0;
    for (const { geometry } of meshes) {
      const length = Math.floor(geometry.attributes.position.count / 4) * 8;
      geometry.setAttribute('aLmUv', new THREE.BufferAttribute(out.uv.slice(at, at + length), 2));
      at += length;
    }
    api.stats = { texels: out.width * out.height, quads: pos.length / 12, density: out.density, ms: Math.round(performance.now() - started) };
    await prepare();
    if (!live()) return;
    state = 'ready';
    if (enabled) swap(true, true); // ferdig mens man går: glir inn, ikke et brått bytte
    finished();
  }

  /** Kompilerer lyskartmaterialene i bakgrunnen og laster opp atlaset før byttet (ellers et hakk første gang). */
  async function prepare() {
    if (!gpu) return;
    try {
      for (const t of textures) await gpu.upload(t); // i striper, én om gangen (world/texture-strips.js)
      const probe = new THREE.Group();
      for (const mesh of meshes) probe.add(new THREE.Mesh(mesh.geometry, litFor(mesh.userData.vertexMaterial ?? mesh.material)));
      await gpu.compile(probe);
    } catch (error) {
      console.warn('Lightmap shaders were not prepared in advance', error);
    }
  }

  function cancel(next) {
    [run, state] = [run + 1, next];
    job?.cancel?.();
  }

  const api = {
    ready,
    stats: null,
    get state() { return state; },
    enable(on) {
      enabled = on;
      if (on && state === 'idle') bake();
      else if (!on && state === 'baking') cancel('idle'); // avbryt: regnes ut på nytt om det slås på igjen
      else if (state === 'ready') swap(on);
    },
    dispose() {
      if (state === 'baking' || state === 'idle') finished();
      if (state === 'baking') cancel('disposed');
      state = 'disposed';
      worlds.delete(api);
      textures?.forEach((t) => t.dispose());
      for (const m of lit.values()) m.dispose();
    },
  };
  worlds.add(api);
  if (wanted) api.enable(true);
  return api;
}
