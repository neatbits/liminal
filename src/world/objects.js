// Gjenstander (ferdige 3D-modeller, se core/objects.js) i 3D. Hver .glb lastes én gang (eller
// bygges av enkle former, props.js) og sentreres (midt på i x/z, bunnen i y = 0); hver kopi får det bakte lyset fra lysfeltet per
// vertex, så den passer inn i rommet, og en myk kontaktskygge på gulvet.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OBJECTS, poser } from '../core/objects.js';
import { isLooseInstance } from '../core/loose-props.js';
import { addHands, setHands } from './live-clocks.js';
import { VERT, FRAG } from './object-shader.js';
import { buildProp, propKey } from './props.js';
import { bakeLightSliced } from './object-light.js';
import { arcadeParts } from './arcade-textures.js';
import { contactShadows } from './contact-shadows.js';
import { batchMeshes } from './object-batches.js';
import { mergeParts } from './object-parts.js';
import { glowingParts } from './object-glow.js';
import { tipOrigin, tipQuaternion } from '../core/object-tip.js';
import { objectSize } from '../core/object-scale.js';
import { animatedItem } from './animated-objects.js';
import { updateVistaItem } from './vista-motion.js';

// Konverterte modeller (npm run models) – Vite gir hver fil en URL med hash.
const URLS = Object.fromEntries(
  Object.entries(import.meta.glob('../../models/*.glb', { query: '?url', import: 'default', eager: true })).map(([path, url]) => [
    path.split('/').pop().replace('.glb', ''),
    url,
  ]),
);

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
export { URLS as MODEL_URLS, loader as modelLoader }; // den høye i Night Shift (view3d/shift-figure.js)

/** Attributt som Float32 (modellene er kvantiserte/normaliserte etter komprimeringen). */
function toFloat(attr, size) {
  const out = new Float32Array(attr.count * size);
  for (let i = 0; i < attr.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = attr.getComponent(i, k);
  return new THREE.BufferAttribute(out, size);
}

/** Bygger en gjenstand av enkle former (props.js), sentrert som de lastede modellene. */
function loadProp(key) {
  if (!cache.has(key)) {
    const parts = buildProp(key);
    cache.set(key, Promise.resolve(center(parts)));
  }
  return cache.get(key);
}

/**
 * Midt på i x/z og bunnen i y = 0 (deler som stikker utenfor fotavtrykket, overhang, teller ikke). Er alt overhang
 * (baneoppmerkingen, props-court.js), blir gjenstanden liggende slik den er bygget.
 */
function center(parts) {
  const box = new THREE.Box3();
  for (const p of parts) {
    if (p.overhang) continue;
    p.geometry.computeBoundingBox();
    box.union(p.geometry.boundingBox);
  }
  if (box.isEmpty()) return parts;
  const c = box.getCenter(new THREE.Vector3());
  for (const p of parts) p.geometry.translate(-c.x, -box.min.y, -c.z);
  return parts;
}

/** Laster og forbereder en modell: [{ geometry, map, arm, color }], sentrert. Delt med bilene utenfor (parked-cars.js). */
export function loadModel(file, turn = 0) {
  if (!cache.has(file)) {
    const url = URLS[file];
    const promise = url
      ? loader.loadAsync(url).then((gltf) => {
          gltf.scene.updateMatrixWorld(true);
          const parts = [];
          gltf.scene.traverse((m) => {
            if (!m.isMesh) return;
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', toFloat(m.geometry.attributes.position, 3));
            if (m.geometry.attributes.uv) g.setAttribute('uv', toFloat(m.geometry.attributes.uv, 2));
            if (m.geometry.index) g.setIndex(m.geometry.index);
            // Noen modeller (med «unlit»-materialer) har ingen normaler: regn dem ut.
            if (m.geometry.attributes.normal) g.setAttribute('normal', toFloat(m.geometry.attributes.normal, 3));
            else g.computeVertexNormals();
            g.applyMatrix4(m.matrixWorld);
            if (turn) g.rotateY(turn); // forsiden mot +z
            const mat = m.material;
            parts.push({
              materialName: mat.name,
              geometry: g,
              map: mat.map ?? null,
              arm: mat.metalnessMap ?? mat.roughnessMap ?? null,
              color: mat.color ?? new THREE.Color(1, 1, 1),
              alphaTest: mat.alphaTest ?? 0,
              side: mat.side ?? THREE.FrontSide,
            });
          });
          return center(parts);
        })
      : Promise.reject(new Error(`Missing model file: ${file}.glb (run npm run models)`));
    cache.set(file, promise);
  }
  return cache.get(file);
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
    if (!materials.has(part)) {
      const uniforms = Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), shared, {
        map: { value: part.map },
        arm: { value: part.arm },
        uColor: { value: part.color },
        uHasMap: { value: part.map ? 1 : 0 },
        uHasArm: { value: part.arm ? 1 : 0 },
        uAlphaTest: { value: part.alphaTest },
        uUnlit: { value: part.unlit ? 1 : 0 },
        uScreen: { value: new THREE.Vector4(...(def.screen ?? [0, 0, 0, 0])) },
        uFeed: { value: null },
        uFeedOn: { value: 0 },
        uPhoto: { value: part.photo ? photo : null },
        uPhotoOn: { value: part.photo && photo ? 1 : 0 },
      });
      const defines = { ...(part.vinyl ? { SOFT_VINYL: 1 } : {}), ...(part.photo ? { PHOTO: 1 } : {}) };
      const m = new THREE.ShaderMaterial({ uniforms, defines,
        vertexShader: VERT, fragmentShader: FRAG, fog: true, side: part.side,
        // Kritt og annet som ligger flatt på en flate (props-story.js decal): foran den, ikke i samme plan.
        ...(part.decal ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 } : {}) });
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
  const jobs = (level.objects ?? []).map(async (o, index) => {
    const def = OBJECTS[o.id];
    if (!def) return;
    if (def.animate) return animate(o, def, index);
    let parts = await (def.build ? loadProp(propKey(def, level, o)) : loadModel(def.file, def.turn));
    if (o.id === 'arcade2') parts = await arcadeParts(parts, o);
    // Skjermstøy (uScreen) og arkadekassene avhenger av UV-ene og navnene på enkeltdelene.
    else if (!def.screen && !def.photo) parts = mergeParts(parts); // bildet er en egen del (photo)
    if (def.glowFrom !== undefined) parts = glowingParts(parts, def.glowFrom); // skjermen på den tente lampen (world/object-glow.js)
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
      item.add(new THREE.Mesh(geometry, materialFor(part, def)));
    }
    items[index] = item;
    item.userData.object = o; // gjenstanden i nivået (view3d/tall-one.js finner den høye igjen)
    if (def.spin) spinners.push([item, def.spin]);
    if (def.live) clocks.push(addHands(item));
    if (o.vista) vistas.push([item, o]);
    group.add(item);
    // pickup: brevene (view3d/letters.js); vanish: den høye (view3d/tall-one.js); gate/surveyor/shiftHidden/vista: skjules eller flyttes
    if (!def.floats && !isLooseInstance(o, OBJECTS) && !def.spin && !def.live && !def.pickup && !o.vanish && !o.gate && !o.shiftHidden && !o.surveyor && !o.vista) fixed.push(item);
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
    group.add(made.item);
    const shadow = makeShadow(o);
    if (shadow) group.add(shadow);
  }

  const ready = Promise.allSettled(jobs).then((results) => {
    for (const r of results) if (r.status === 'rejected') console.warn(r.reason);
    field?.releaseObjectSamples?.();
    if (disposed) return;
    const shadows = fixed.map((item) => item.userData.shadow).filter(Boolean);
    // Kontaktskyggene er svarte: overlapp gir samme resultat i hvilken som helst rekkefølge.
    const orderFree = [...new Set(shadows.map((s) => s.material))];
    for (const batch of batchMeshes([...fixed.flatMap((item) => item.children), ...shadows], group, { orderFree })) {
      owned.push(batch.geometry);
    }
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
