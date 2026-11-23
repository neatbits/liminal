// Bjørnen i utsikten i Pool Day (core/pool-wonders.js bearAt bestemmer når og hvor): utsikten er ikke ekte 3D, men stråler som treffer
// former i glasset (world/alpine-shader.js), så bjørnen er et kort der som grantrærne (world/alpine-pines.js) – her tegnet fra siden inn
// i en liten tekstur hver ramme mens den går, med gåanimasjonen fra modellen («Bear Walk», LostBoyz2078, CC BY 4.0; core/landscape-credits.js).
// Animasjonen går på stedet; kortet flyttes bortover. Lyset i teksturen er et fast lys ovenfra, og utsikten ganger inn lyset ute.
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MODEL_URLS, modelLoader } from './objects.js';

/** Modellen, hvor lang bjørnen er (m), tekstur (px) og luft rundt den i kortet. */
export const BEAR = Object.freeze({ FILE: 'bear_animated_walk', LENGTH: 2.1, PX: [256, 176], MARGIN: 1.18, HEAD_LEFT: false });

/**
 * Kortet: { texture, ready, size: [bredde, høyde] (m), base (andel av høyden under føttene), render(renderer, seconds), dispose() }.
 * texture har hodet mot høyre (u øker); utsikten speiler det når bjørnen går andre veien.
 */
export function createBearCard() {
  const target = new THREE.WebGLRenderTarget(BEAR.PX[0], BEAR.PX[1], { depthBuffer: true });
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(0.4, 1, 0.9);
  scene.add(sun);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
  camera.position.set(0, 0, 10);
  const card = { texture: target.texture, size: [1, 1], base: 0, mixer: null, duration: 1, materials: [] };
  card.ready = modelLoader.loadAsync(MODEL_URLS[BEAR.FILE]).then((gltf) => {
    const model = clone(gltf.scene);
    model.traverse((m) => {
      if (!m.isMesh) return;
      // Pelsen langs ryggen er kort med gjennomsiktige kanter (alphaMode BLEND i kilden): skåret ut, så kortet i utsikten får rene kanter.
      const material = new THREE.MeshLambertMaterial({ map: m.material.map ?? null, color: m.material.color ?? 0xffffff, alphaTest: 0.5 });
      card.materials.push(material);
      m.material = material;
      m.frustumCulled = false;
    });
    const holder = new THREE.Group();
    holder.add(model);
    scene.add(holder);
    holder.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(holder, true);
    const size = box.getSize(new THREE.Vector3());
    if (size.z > size.x) holder.rotation.y = Math.PI / 2; // lengden langs x: sett fra siden
    if (BEAR.HEAD_LEFT) holder.rotation.y += Math.PI;
    const s = BEAR.LENGTH / Math.max(size.x, size.z);
    holder.scale.setScalar(s);
    holder.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(holder, true);
    const centre = box.getCenter(new THREE.Vector3());
    holder.position.set(-centre.x, -box.min.y, -centre.z); // føttene i y = 0, midt i kortet
    const [w, h] = [BEAR.LENGTH * BEAR.MARGIN, (box.max.y - box.min.y) * BEAR.MARGIN];
    const below = h * 0.04; // litt luft under føttene (de løfter seg når den går)
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h - below, bottom: -below });
    camera.updateProjectionMatrix();
    card.size = [w, h];
    card.base = below / h;
    card.mixer = new THREE.AnimationMixer(model);
    const clip = gltf.animations[0];
    if (clip) {
      card.mixer.clipAction(clip).play();
      card.duration = clip.duration || 1;
    }
  });
  return {
    get texture() { return card.texture; },
    get size() { return card.size; },
    get base() { return card.base; },
    ready: card.ready,
    /** Tegn bjørnen inn i teksturen, seconds ut i gåingen. Returnerer false til modellen er lastet. */
    render(renderer, seconds) {
      if (!card.mixer) return false;
      card.mixer.setTime(((seconds % card.duration) + card.duration) % card.duration);
      const before = renderer.getRenderTarget();
      const clear = renderer.getClearColor(new THREE.Color());
      const alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, true);
      renderer.render(scene, camera);
      renderer.setRenderTarget(before);
      renderer.setClearColor(clear, alpha);
      return true;
    },
    dispose() {
      target.dispose();
      for (const m of card.materials) m.dispose();
    },
  };
}
