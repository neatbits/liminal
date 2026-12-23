// Gjenstander (ferdige 3D-modeller, se core/objects.js) i 3D. Hver .glb lastes én gang (eller
// bygges av enkle former, props.js) og sentreres (midt på i x/z, bunnen i y = 0); hver kopi får det bakte lyset fra lysfeltet per
// vertex, så den passer inn i rommet, og en myk kontaktskygge på gulvet.
import * as THREE from 'three';
import { OBJECTS, poser } from '../core/objects.js';
import { MODEL_URLS as URLS, modelLoader as loader, loadModel, center } from './model-load.js';
import { doorLeafParts } from './door-models.js';
import { objectMaterial } from './object-material.js';
import { isLooseInstance } from '../core/loose-props.js';
import { addHands, setHands } from './live-clocks.js';
import { buildProp, propKey } from './props.js';
import { bakeLightSliced } from './object-light.js';
import { objectsBaked } from './bake-remote.js';
import { arcadeParts } from './arcade-textures.js';
import { contactShadows } from './contact-shadows.js';
import { batchJobs } from './object-batches.js';
import { inBudget } from './frame-budget.js';
import { mergeParts } from './object-parts.js';
import { glowingParts } from './object-glow.js';
import { slidingParts } from './object-slides.js';
import { tipOrigin, tipQuaternion } from '../core/object-tip.js';
import { objectSize } from '../core/object-scale.js';
import { animatedItem } from './animated-objects.js';
import { updateVistaItem } from './vista-motion.js';

const cache = new Map(); // de byggede gjenstandene (props.js)
export { URLS as MODEL_URLS, loader as modelLoader, loadModel }; // den høye i Night Shift (view3d/shift-figure.js), bilene utenfor

// Delene bufres, så like gjenstander deler materialer (materialFor) og kan tegnes samlet.
const variants = new WeakMap();
function cached(parts, key, make) {
  if (!variants.has(parts)) variants.set(parts, new Map());
  const byKey = variants.get(parts);
  if (!byKey.has(key)) byKey.set(key, make());
  return byKey.get(key);
}
/** Fargevarianten (katalogens `tints`, valgt med o.v): delene ganget med fargen. */
const tinted = (parts, hex) => cached(parts, hex, () => parts.map((p) => ({ ...p, color: p.color.clone().multiply(new THREE.Color(hex)) })));
/** Karmen til veggdøra med temaets dørblad (world/door-models.js doorLeafParts, selv bufret per modell). */
const joined = (parts, leaf) => cached(parts, leaf, () => [...parts, ...leaf]);

/** Bygger en gjenstand av enkle former (props.js), sentrert som de lastede modellene. */
function loadProp(key) {
  if (!cache.has(key)) {
    const parts = buildProp(key);
    cache.set(key, Promise.resolve(center(parts)));
  }
  return cache.get(key);
}

/**
 * Gjenstandene i rommet. Modellene lastes i bakgrunnen; `ready` løses når alle er på plass.
 * Hver gjenstand er en egen gruppe (`items[i]` for level.objects[i]) som kan flyttes – flytende
 * gjenstander dyttes rundt i gåmodus (view3d/floaters.js). Lyset er bakt der den står i editoren.
 * @returns {{ group, items: Array<THREE.Group|undefined>, ready: Promise, update(dt), dispose() }}
 */
export function createObjects(level, field, shared) {
  const group = new THREE.Group();
  group.name = 'objects';
  const owned = [];
  let disposed = false;
  const materials = new Map(); // én per modelldel
  const screens = [];
  const photos = [];
  let photo = null; // bildet i rammene (Noclip, view3d/noclip-photos.js): settes også på rammer som lastes etterpå
  const materialFor = (part, def) => {
    if (!materials.has(part) && part.glass) {
      // Glass, plast og lysstråler (world/props-seam-*.js): gjennomsiktig, uten bakt lys; det som lyser (unlit), legges til.
      const m = new THREE.MeshBasicMaterial({ map: part.map, color: part.color, transparent: true, opacity: part.glass, depthWrite: false, side: THREE.DoubleSide,
        ...(part.unlit ? { blending: THREE.AdditiveBlending } : {}) });
      materials.set(part, m);
      owned.push(m);
    }
    if (!materials.has(part)) {
      const m = objectMaterial(part, shared, { screen: def.screen, photo });
      materials.set(part, m);
      owned.push(m);
      if (def.screen) screens.push(m); // skjermene (TV-ene): kan vise et kamerabilde (setFeed)
      if (part.photo) photos.push(m); // bildet i en ramme (setPhoto)
    }
    return materials.get(part);
  };

  const items = [];
  const poseOf = poser(level); // del plasseringene mellom modellene, også for stablede klosser
  const makeShadow = contactShadows(level, poseOf, owned);
  const spinners = []; // gjenstander som snurrer (takvifter)
  const clocks = []; // viserne på klokkene som går etter den virkelige tiden (world/live-clocks.js)
  const mixers = []; // animerte gjenstander (world/animated-objects.js)
  const vistas = []; // utsikts-objekter som seiler, patruljerer eller sirkler nede i salen (world/vista-motion.js)
  const fixed = []; // gjenstander som aldri flyttes: tegnes samlet (object-batches.js)
  let prepare = null; // (item) → Promise: klippes og kompileres før den tegnes (Noclip, view3d/zones.js)
  /** Inn i gruppen; med prepare tegnes den ikke (lagene av) før skyggeleggerne er klare, så ingenting kompileres midt i et bilde. */
  async function adopt(item) {
    if (!prepare) return void group.add(item);
    const masks = [];
    item.traverse((o) => { masks.push([o, o.layers.mask]); o.layers.disableAll(); });
    group.add(item);
    await prepare(item).catch(() => {});
    for (const [o, mask] of masks) o.layers.mask = mask;
  }
  const jobs = (level.objects ?? []).map(async (o, index) => {
    const def = OBJECTS[o.id];
    if (!def || def.hidden) return; // hidden: bare en sperre (setene i T-banevogna, core/object-catalog-seam.js)
    if (def.animate) return animate(o, def, index);
    let parts = await (def.build ? loadProp(propKey(def, level, o)) : loadModel(def.file, def.turn));
    if (def.doorLeaf) parts = joined(parts, await doorLeafParts(level, def.doorLeaf)); // dørbladet etter temaet (world/door-models.js)
    if (o.id === 'arcade2') parts = await arcadeParts(parts, o);
    // Skjermstøy (uScreen) og arkadekassene avhenger av UV-ene og navnene på enkeltdelene.
    else if (!def.screen && !def.photo) parts = mergeParts(parts); // bildet er en egen del (photo)
    if (def.glowFrom !== undefined) parts = glowingParts(parts, def.glowFrom); // skjermen på den tente lampen (world/object-glow.js)
    if (def.slideDoors) parts = slidingParts(parts, def.slideDoors, def.scale ?? 1); // dørbladene i T-banevogna (world/object-slides.js)
    if (def.tints) parts = tinted(parts, def.tints[(o.v ?? o.x * 7 + o.z * 13) % def.tints.length]); // presenningen på bilene
    if (disposed) return;
    const pose = poseOf(o);
    const s = (def.scale ?? 1) * (o.scale ?? 1); // o.scale: en mindre utgave (den høye under et lavt tak, gen/story.js)
    // Dreid med rot – og veltet (o.tip: stolene i haugene), med bunnpunktet der veltingen legger det.
    const size = objectSize(o); // o.scale (core/object-scale.js)
    const origin = new THREE.Vector3(...tipOrigin(pose, size));
    const turn = new THREE.Quaternion(...tipQuaternion(pose, size));
    const matrix = new THREE.Matrix4().compose(origin, turn, new THREE.Vector3(s, s, s));
    const item = new THREE.Group();
    item.position.copy(origin);
    item.quaternion.copy(turn);
    item.scale.setScalar(s);
    for (const part of parts) {
      const geometry = await bakeLightSliced(part.geometry, matrix, field, part.side === THREE.DoubleSide, () => !disposed); // litt om gangen
      if (!geometry) return; // verdenen ble kastet midt i bakingen
      if (disposed) return void geometry.dispose();
      owned.push(geometry);
      const mesh = new THREE.Mesh(geometry, materialFor(part, def));
      if (part.slide) mesh.userData.slide = part.slide; // et dørblad som glir (view3d/metro-ride.js)
      item.add(mesh);
    }
    items[index] = item;
    item.userData.object = o; // gjenstanden i nivået (view3d/tall-one.js finner den høye igjen)
    if (def.spin) spinners.push([item, def.spin]);
    if (def.live) clocks.push(addHands(item, def.live));
    if (o.vista) vistas.push([item, o]);
    await adopt(item);
    if (disposed) return;
    // pickup: brevene (view3d/letters.js); vanish: den høye (view3d/tall-one.js); gate/surveyor/shiftHidden/vista: skjules eller flyttes
    if (!def.floats && !isLooseInstance(o, OBJECTS) && !def.spin && !def.live && !def.pickup && !o.vanish && !o.gate && !o.shiftHidden && !o.surveyor && !o.vista && !o.moves) fixed.push(item); // moves: view3d/seam-pieces.js
    if (o.shiftHidden && !o.shiftShown) item.visible = false;
    const shadow = makeShadow(o);
    if (!shadow) return;
    if (o.shiftHidden && !o.shiftShown) shadow.visible = false;
    item.userData.shadow = shadow; // følger med når fysikken flytter gjenstanden (view3d/softplay.js)
    group.add(shadow);
  });
  async function animate(o, def, index) {
    const pose = poseOf(o);
    const made = await animatedItem(loader, URLS[def.file], def, field, new THREE.Vector3(...tipOrigin(pose, def.size)), new THREE.Quaternion(...tipQuaternion(pose, def.size)), def.scale ?? 1);
    owned.push(...made.materials);
    if (disposed) return;
    items[index] = made.item;
    if (o.still) made.mixer.update(0); // urørlig (ekspeditøren på mezzaninen, gen/mezzanine.js): første bilde av animasjonen, og ikke mer
    else mixers.push(made.mixer);
    await adopt(made.item);
    if (disposed) return;
    const shadow = makeShadow(o);
    if (shadow) group.add(shadow);
  }

  const ready = Promise.allSettled(jobs).then(async (results) => {
    for (const r of results) if (r.status === 'rejected') console.warn(r.reason);
    objectsBaked(field);
    if (disposed) return;
    const shadows = fixed.map((item) => item.userData.shadow).filter(Boolean);
    // Kontaktskyggene er svarte: overlapp gir samme resultat i hvilken som helst rekkefølge.
    const orderFree = [...new Set(shadows.map((s) => s.material))];
    const merges = batchJobs([...fixed.flatMap((item) => item.children), ...shadows], group, { orderFree });
    await inBudget((ms) => { // litt om gangen: alt på én gang ga et bilde på 150 ms
      const end = performance.now() + ms;
      while (merges.length && performance.now() < end) owned.push(merges.shift()().geometry);
      return !merges.length;
    }, () => !disposed);
  });

  return {
    /** Et kamerabilde (tekstur) på skjermene i stedet for sne-støyen, eller null for støyen igjen (Night Shift, view3d/shift-run.js). */
    setFeed(texture) {
      for (const m of screens) {
        m.uniforms.uFeed.value = texture;
        m.uniforms.uFeedOn.value = texture ? 1 : 0;
      }
    },
    /** Bildet i rammene (en tekstur), eller null for et blankt, blekt fotografi (Noclip, view3d/noclip-photos.js). */
    setPhoto(texture) {
      photo = texture;
      for (const m of photos) {
        m.uniforms.uPhoto.value = texture;
        m.uniforms.uPhotoOn.value = texture ? 1 : 0;
      }
    },
    /** Hvor rent kamerabildet er (1) – lavere gir forstyrrelse, 0 bare sne (Night Shift, gen/shift-gaze.js). */
    setSignal(k) {
      for (const m of screens) if (m.uniforms.uFeed.value) m.uniforms.uFeedOn.value = k;
    },
    group,
    items,
    ready,
    /** (item) → Promise før hver gjenstand vises (view3d/zones.js); settes rett etter byggingen, før noen gjenstand er klar. */
    set prepare(fn) { prepare = fn; },
    /** Takvifter snurrer, og animerte gjenstander beveger seg. */
    update(dt) {
      for (const [item, spin] of spinners) item.rotation.y += spin * dt;
      if (clocks.length) setHands(clocks);
      for (const mixer of mixers) mixer.update(dt);
      if (vistas.length) {
        const t = shared?.uTime?.value ?? 0;
        for (const [item, o] of vistas) updateVistaItem(item, o, level, t);
      }
    },
    dispose() {
      disposed = true;
      for (const d of owned) d.dispose();
    },
  };
}
