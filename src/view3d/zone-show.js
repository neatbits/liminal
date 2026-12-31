// Et nytt område i Noclip inn i scenen uten hakk (view3d/zones.js): når gjenstandene er på plass, kompileres skyggeleggerne
// for alt i bakgrunnen, og så legges området inn litt om gangen – teksturene lastes opp én per bilde, så delene
// (REVEAL hjørner per bilde), nærmest skjøtene først. Alt på én gang ga lange bilder: kompilering, opplasting av geometri og
// store bilder. Kommer man til skjøten før det er inne, legges resten inn med en gang (hurry): et lengre bilde i stedet for tomrom.
import * as THREE from 'three';
import { SEAM } from '../gen/zones.js';
import { clipObject } from '../world/clip.js';
import { uploadOne, uploadTextures } from '../world/texture-strips.js';
import { compileFor, compileRest, compileSliced, warmWater, showWhenReady } from './compile.js';

const REVEAL = 12000; // hjørner som legges inn per bilde (jevnt fordelt over flere bilder uten hakk)

/** Avstanden fra delen til nærmeste skjøt (gangen inn i vest, ut i øst), i områdets egne koordinater. */
function fromSeams(zone, o) {
  let c;
  if (o.geometry.boundingSphere) c = o.geometry.boundingSphere.center.clone();
  else if (o.geometry.boundingBox) c = o.geometry.boundingBox.getCenter(new THREE.Vector3());
  else {
    const pos = o.geometry.attributes?.position;
    if (!pos?.count) return Infinity;
    const mid = pos.count >> 1;
    c = new THREE.Vector3(pos.getX(mid), pos.getY(mid), pos.getZ(mid));
  }
  c.applyMatrix4(o.matrix); // delene ligger rett under områdets gruppe
  const seams = [[SEAM.S / 2, zone.entry], [zone.level.w - SEAM.S / 2, zone.exit]].filter(([, row]) => row !== null && row !== undefined);
  return Math.min(...seams.map(([x, row]) => Math.hypot(c.x - x, c.z - row - 1.5)), Infinity);
}

/**
 * Legger området inn litt om gangen. Hver del tegnes én gang uansett hvor man ser (ingen frustum-utvelgelse), så den er
 * lastet opp før man snur seg. zone.reveal() viser resten med en gang (når man krysser skjøten).
 */
function reveal(viewer, zone) {
  const world = zone.world;
  const hidden = [];
  const textures = new Set(); // også gjenstandenes (store bilder): lastes opp én per bilde først
  world.group.traverse((o) => {
    if (!(o.isMesh || o.isPoints) || !o.visible) return;
    o.visible = false;
    hidden.push(o);
    for (const m of [o.material].flat()) for (const u of Object.values(m?.uniforms ?? {})) if (u?.value?.isTexture) textures.add(u.value);
  });
  // Gangen ved skjøten først: man kan komme dit før resten er inne, og da sto det et tomrom der (bakgrunnen og tåken).
  const order = new Map(hidden.map((o) => [o, o.geometry ? fromSeams(zone, o) : Infinity]));
  hidden.sort((a, b) => order.get(a) - order.get(b));
  viewer.scene.add(world.group);
  const queue = [...textures];
  let k = 0;
  const step = (all = false) => {
    if (zone.world !== world) return;
    if (!all && queue.length) return void uploadOne(viewer.renderer, queue.shift()).catch(() => {}).then(() => requestAnimationFrame(() => step())); // store i striper
    const shown = [];
    for (let budget = REVEAL; k < hidden.length && (all || budget > 0);) {
      const o = hidden[k++];
      if (o.userData.replaced) continue; // slått sammen med andre eller byttet ut imens (world/object-batches.js): ellers tegnet to ganger
      budget -= o.geometry?.attributes.position?.count ?? 1000;
      o.visible = true;
      if (o.frustumCulled) { o.frustumCulled = false; shown.push(o); }
    }
    requestAnimationFrame(() => {
      for (const o of shown) o.frustumCulled = true;
      if (k < hidden.length) step();
      else if (zone.world === world) zone.reveal = null;
    });
  };
  zone.reveal = () => step(true);
  step();
}

/**
 * Inn i scenen når gjenstandene er på plass og skyggeleggerne er kompilert (compileAsync, mens verdenen står utenfor
 * scenen – den kompilerer bare det som er synlig). now: man står ved skjøten – legges inn med en gang.
 */
export function showZone(viewer, zone, now) {
  const world = zone.world;
  // Gjenstandene kommer etter hvert (world/objects.js): hver klippes og kompileres før den tegnes. Før ble de kompilert
  // uklippet i første bilde og så på nytt da klippingen kom (world/clip.js) – to hakk per modell, opptil 0,1 s hver.
  if (world.objects) world.objects.prepare = async (item) => {
    clipObject(item, zone.planes);
    await compileFor(viewer, item, () => zone.world === world);
    await uploadTextures(viewer.renderer, item); // én per bilde: ellers alle i første bilde
  };
  if (now) { // kompileres likevel med en gang: det man ikke ser ennå (nivået bak en, når man begynner ved inngangen), er klart når man snur seg
    viewer.scene.add(world.group);
    compileFor(viewer, world.group).catch(() => {});
    compileRest();
    return void showWhenReady(viewer, world);
  }
  // Ikke vent på alle 3D-gjenstander før arkitekturen vises — da blir det ikke tomrom gjennom døra mens GLB-modeller lastes.
  warmWater(viewer, world.water).then(() => compileSliced(viewer, world.group, () => zone.world === world)).catch(() => {}).finally(() => {
    if (zone.world === world && !world.group.parent) reveal(viewer, zone);
  });
}

/**
 * Nå: man er ved skjøten (eller krysser den), og området er ikke helt inne. Inn i scenen med en gang, også om gjenstandene ikke er
 * bakt eller skyggeleggerne ikke ferdig kompilert – resten av gjenstandene bakes da i høyt tempo – og alle delene synes.
 */
export function hurry(viewer, zone) {
  const world = zone?.world;
  if (!world) return;
  if (!world.group.parent || zone.reveal) compileRest(); // ellers ble det kompilert midt i bildet det først tegnes
  if (!world.group.parent) viewer.scene.add(world.group);
  zone.reveal?.();
  zone.reveal = null;
  showWhenReady(viewer, world);
}
