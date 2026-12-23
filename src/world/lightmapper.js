// Lyskartene for en verden (grafikkinnstillingen Lighting detail, world/lightmap.js). Verdenen bygges som før med lyset
// i hjørnene; lyskartet regnes etterpå litt om gangen i det felles tidsbudsjettet per bilde (world/frame-budget.js), så
// verken editoren eller overgangene i Noclip hakker, og byttes inn når det er ferdig. Bare de store flatene (gulv, tak,
// vegger, bassengbunn, fliser og butikkenes egne flater); dører, rekkverk og gjenstander har fortsatt lyset i hjørnene.
// Lyskartmaterialene bruker de samme uniformene som de vanlige (strøm, blinking, lysfarge, lommelykt følger med) og den
// samme, eventuelt klippede, skyggeleggeren (world/clip.js). Av igjen: de vanlige materialene settes tilbake.
import * as THREE from 'three';
import { inBudget } from './frame-budget.js';
import { corners, planAtlas, rectUv, bakeQuad } from './lightmap.js';

const KEYS = /^(floor|ceiling|wall|tileFloor|finishFloor_\d+|tileWall|basin|house(Floor|Wall|Ceiling)|shop(Floor|Wall|Ceiling)_\d+)$/;
const worlds = new Set(); // alle levende verdener (etasjer, Noclip-områder): valget gjelder alle
let wanted = false;
let gpu = null; // { compile(object) → Promise, upload(texture) } fra visningen: forbereder byttet uten hakk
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

  let run = 0; // øker når en utregning avbrytes (valget slått av), så den gamle stopper selv om en ny starter

  function bake() {
    state = 'baking';
    const mine = ++run;
    const live = () => mine === run && state === 'baking';
    let quads = null, plan = null, A = null, B = null, k = 0;
    const started = performance.now();
    inBudget((ms) => {
      if (!live()) return true; // avbrutt: gir tidsbudsjettet tilbake til gjenstandene med en gang
      if (!plan) { // utsetter quad-innsamling og atlas-planlegging ut av buildWorld()
        quads = [];
        for (const mesh of meshes) {
          const pos = mesh.geometry.attributes.position.array;
          for (let q = 0; q < pos.length / 12; q++) quads.push(corners(pos, q));
        }
        plan = planAtlas(quads);
        if (!plan) { state = 'none'; finished(); return true; }
        [A, B] = [new Uint8Array(plan.width * plan.height * 4), new Uint8Array(plan.width * plan.height * 4)];
        return false;
      }
      const end = performance.now() + ms;
      while (k < quads.length && performance.now() < end) {
        bakeQuad(A, B, plan.width, plan.rects[k], plan.sizes[k], quads[k], field.sampleFresh);
        k++;
      }
      return k >= quads.length;
    }, live, { wait: true }).then(() => { // gjenstandene går foran (world/frame-budget.js)
      if (!live() || !plan) return;
      textures = [A, B].map((data) => {
        const t = new THREE.DataTexture(data, plan.width, plan.height, THREE.RGBAFormat);
        t.magFilter = t.minFilter = THREE.LinearFilter;
        t.generateMipmaps = false;
        t.needsUpdate = true;
        return t;
      });
      let q = 0;
      for (const mesh of meshes) {
        const count = mesh.geometry.attributes.position.count / 4;
        const uv = new Float32Array(count * 8);
        for (let i = 0; i < count; i++, q++) {
          rectUv(plan.rects[q], plan.sizes[q], plan.width, plan.height).forEach(([u, v], c) => uv.set([u, v], (i * 4 + c) * 2));
        }
        mesh.geometry.setAttribute('aLmUv', new THREE.BufferAttribute(uv, 2));
      }
      api.stats = { texels: plan.width * plan.height, quads: quads.length, density: plan.density, ms: Math.round(performance.now() - started) };
      return prepare();
    }).then(() => {
      if (!live()) return;
      state = 'ready';
      if (enabled) swap(true, true); // ferdig mens man går: glir inn, ikke et brått bytte
      finished();
    });
  }

  /** Kompilerer lyskartmaterialene i bakgrunnen og laster opp atlaset før byttet (ellers et hakk første gang). */
  async function prepare() {
    if (!gpu) return;
    try {
      textures.forEach((t) => gpu.upload(t));
      const probe = new THREE.Group();
      for (const mesh of meshes) probe.add(new THREE.Mesh(mesh.geometry, litFor(mesh.userData.vertexMaterial ?? mesh.material)));
      await gpu.compile(probe);
    } catch (error) {
      console.warn('Lightmap shaders were not prepared in advance', error);
    }
  }

  const api = {
    ready,
    stats: null,
    get state() { return state; },
    enable(on) {
      enabled = on;
      if (on && state === 'idle') bake();
      else if (!on && state === 'baking') [run, state] = [run + 1, 'idle']; // avbryt: regnes ut på nytt om det slås på igjen
      else if (state === 'ready') swap(on);
    },
    dispose() {
      if (state === 'baking' || state === 'idle') finished();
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
