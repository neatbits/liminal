// Naboene i Noclip tegnes bare når de synes (view3d/zones.js). Et nabonivå er like tungt som det man står i, og ble tegnet helt i hvert
// pass – scenen, speilgulvet og vannets to bilder – selv om man bare ser det gjennom gangen ved skjøten. En eske rundt nivået svarer på
// om noe av det slipper forbi veggene (world/sight.js): gjennom gangen, en åpen dør eller et vindu.
// Og synes naboen bare gjennom gangen, tegnes bare det som ligger i kilen fra øyet gjennom åpningen (portalWedge). Sett ovenfra er
// kilen den samme for speilbildene i gulvet og vannet, så den gjelder alle passene; speilene på veggene ser andre veier (show).
// Deler som er kommet til mens nivået er skjult (gjenstander, samlede møbler), må likevel lastes opp på skjermkortet før man ser dem,
// ellers kom alt i ett langt bilde ved skjøten: de tegnes én gang, bak veggene, noen få per bilde (warmUp).
import * as THREE from 'three';
import { Sight } from '../world/sight.js';
import { seamWest, seamEast } from '../gen/zones.js';
import { SEAM_KINDS } from '../gen/seam-kinds.js';
import { zoneRoof } from '../world/city-around.js';
import { windows } from '../core/windows.js';
import { openRoof } from '../core/sky-cells.js';
import { isOutdoor } from '../core/terrain.js';

const GROW = 1; // m: esken stikker inn i gangen på vår side, så naboen er tegnet før man ser den
const NEAR_PAD = 0.6; // m: margin rundt esken for kameraets nærplan og hodebevegelse
const SEAM_KEEP = 10; // m fra skjøtåpningen: nærmeste nabo skjules aldri av asynkrone GPU-spørringer (hindrer blinking)
const BELOW = 8; // m under gulvet (bassenger, saler med lavere gulv)
const WARM = 25000; // hjørner som lastes opp per bilde
const LOOK = 250; // ms mellom hver gang det ses etter nye deler
const sphere = new THREE.Sphere();
const plain = THREE.Mesh.prototype.onBeforeRender;

/** Esken [x0, y0, z0, x1, y1, z1] rundt den delen av nivået området selv tegner (mellom skjøtene), i dets egne koordinater. */
export function zoneBox(zone) {
  const x0 = zone.entry !== null ? seamWest() : 0;
  const x1 = zone.last ? zone.level.w : seamEast(zone.level);
  return [x0 - GROW, -BELOW, -GROW, x1 + GROW, zoneRoof(zone.level) + GROW, zone.level.h + GROW];
}

/**
 * Er kameraet inni (eller innenfor pad m fra) naboens eske i verdenskordinater?
 * Da er forsiden av esken bak eller klippet av nærplanet, og naboens egne vegger (eller byen bak) ville dekket baksidene i
 * okklusjonsspørringen slik at naboen blinker av og på.
 */
export function inZoneBox([x0, y0, z0, x1, y1, z1], [ox, oz], oy, cam, pad = NEAR_PAD) {
  return cam.x >= ox + x0 - pad && cam.x <= ox + x1 + pad
    && cam.y >= oy + y0 - pad && cam.y <= oy + y1 + pad
    && cam.z >= oz + z0 - pad && cam.z <= oz + z1 + pad;
}

/** Er kameraet nær skjøtåpningen mot en direkte nabo (innenfor SEAM_KEEP m)? Da unngås asynkron GPU-skjuling som kan blinke. */
export function nearSeam(here, east, cam, radius = SEAM_KEEP) {
  const row = east ? here.exit : here.entry;
  const kind = SEAM_KINDS[east ? here.seams?.out : here.seams?.inn];
  if (row === null || row === undefined || !kind) return false;
  const sx = east ? seamEast(here.level) : seamWest();
  const sz = row + kind.rows / 2;
  return Math.hypot(cam.x - sx, cam.z - sz) < radius;
}

/** Kan man se ut av nivået? Da kan byen være naboens (view3d/zone-clip.js cityAround), og den går langt utenfor esken. */
const looksOut = (level) => isOutdoor(level) || !!level.flight || openRoof(level) !== null || windows(level).length > 0;

/**
 * Naboen sett utenfra (fra vinduene våre) er kledd inn av byen rundt oss (view3d/zone-city.js), så selve nivået synes bare gjennom
 * gangen – unntatt der det er åpent (terrasser, landskap) eller ikke er kledd (flyturen).
 */
export const onlyThroughSeam = (here, zone) => !here.looksOut
  || (!!here.world?.city && !here.level.flight && !isOutdoor(here.level) && openRoof(here.level) === null
    && !zone.level.flight && !isOutdoor(zone.level) && openRoof(zone.level) === null);

/**
 * Kilen sett ovenfra fra øyet (x, z) gjennom åpningen x = at, z0 … z1: (x, z, r) → kan en sirkel synes gjennom den? null når øyet er
 * for nær åpningen eller forbi den (da kan alt synes). side: 1 når naboen ligger øst for åpningen, −1 vest.
 */
export function portalWedge(x, z, at, z0, z1, side) {
  const ahead = (at - x) * side;
  if (ahead < 1.5) return null;
  // Kantene av kilen, som normaler innover i (x, z).
  const edge = (pz, sign) => {
    const dx = at - x, dz = pz - z, l = Math.hypot(dx, dz);
    return [(-dz / l) * sign, (dx / l) * sign];
  };
  const a = edge(z0, side), b = edge(z1, -side);
  return (cx, cz, r) => (cx - x) * a[0] + (cz - z) * a[1] > -r && (cx - x) * b[0] + (cz - z) * b[1] > -r;
}

const MARGIN = 0.6; // m til hver side av åpningen: bølgene i vannet bøyer speilbildet litt

export class ZoneSights {
  constructor(viewer, zones) {
    this.v = viewer;
    this.zones = zones;
    this.warm = new WeakSet(); // geometriene som er tegnet minst én gang
    this.ghosts = new THREE.Group(); // delene som tegnes for å lastes opp
    this.ghosts.name = 'zoneWarmUp';
    this.off = []; // gruppene og delene som er skjult akkurat nå
  }

  /** Før bildet: skjul naboene som er bak veggene. show() setter dem tilbake. */
  hide() {
    const { list, c, active } = this.zones;
    if (!active || !list[c]) return;
    this.show();
    const out = (list[c].looksOut ??= looksOut(list[c].level));
    for (const [i, zone] of list.entries()) {
      if (!zone?.world || i === c || !zone.world.group.parent || !zone.world.group.visible) {
        if (zone?.sight) zone.sight.mesh.visible = false;
        continue;
      }
      if (!zone.sight) {
        zone.sightBox = zoneBox(zone);
        zone.sight = new Sight([zone.sightBox], 3); // etter alt som dekker, også vannet (2)
        zone.sight.camera = this.v.camera;
        this.v.scene.add(zone.sight.mesh);
      }
      const { mesh } = zone.sight;
      const close = inZoneBox(zone.sightBox, zone.offset, zone.y ?? 0, this.v.camera.position);
      const bySeam = Math.abs(i - c) === 1 && nearSeam(list[c], i > c, this.v.camera.position);
      if (close || bySeam) {
        mesh.visible = false;
        zone.sight.reset();
        const seam = onlyThroughSeam(list[c], zone);
        if (!close && !zone.reveal && seam && Math.abs(i - c) === 1) this._cutTo(zone, list[c], i > c);
        continue;
      }
      mesh.visible = true;
      mesh.position.set(zone.offset[0], zone.y ?? 0, zone.offset[1]);
      mesh.updateMatrixWorld();
      if (zone.reveal) continue; // legges inn (view3d/zone-show.js): alt tegnes én gang
      const seam = onlyThroughSeam(list[c], zone);
      if (!seam && out && zone.world.city) continue;
      this._warmUp(zone);
      if (!zone.sight.hidden) {
        if (seam && Math.abs(i - c) === 1) this._cutTo(zone, list[c], i > c);
        continue;
      }
      zone.world.group.visible = false;
      this.off.push(zone.world.group);
    }
  }

  show() {
    for (const o of this.off) o.visible = true;
    this.off.length = 0;
    this.ghosts.clear();
  }

  /** Delene av naboen utenfor kilen gjennom gangen skjules. */
  _cutTo(zone, here, east) {
    const row = east ? here.exit : here.entry;
    const kind = SEAM_KINDS[east ? here.seams?.out : here.seams?.inn];
    if (row === null || row === undefined || !kind) return;
    const { x, z } = this.v.camera.position;
    const inside = portalWedge(x, z, east ? seamEast(here.level) : seamWest(), row - MARGIN, row + kind.rows + MARGIN, east ? 1 : -1);
    if (!inside) return;
    for (const o of zone.drawn ?? []) {
      if (!o.visible || !this.warm.has(o.geometry)) continue;
      const own = o.boundingSphere !== undefined; // instansene (ballene) har sin egen
      if (!own && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      sphere.copy(own ? o.boundingSphere : o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (inside(sphere.center.x, sphere.center.z, sphere.radius)) continue;
      o.visible = false;
      this.off.push(o);
    }
  }

  /** Noen av delene som ikke er tegnet ennå, tegnes alene. */
  _warmUp(zone) {
    const now = performance.now();
    if (!zone.cold?.length) {
      if (now - (zone.coldAt ?? 0) < LOOK) return;
      zone.coldAt = now;
      zone.cold = [];
      zone.drawn = []; // det kilen kan skjule (_cutTo): deler uten egne barn, som three.js selv velger bort utenfor bildet
      zone.world.group.traverseVisible((o) => {
        if (!o.isMesh || o.isSkinnedMesh || !o.layers.mask || o.onBeforeRender !== plain) return;
        if (o.isInstancedMesh) { if (o.boundingSphere) this.warm.add(o.geometry); } // lastet opp da området ble lagt inn
        else if (!this.warm.has(o.geometry)) zone.cold.push(o);
        if (o.frustumCulled && !o.children.length && (!o.isInstancedMesh || o.boundingSphere)) zone.drawn.push(o);
      });
    }
    for (let budget = WARM; budget > 0 && zone.cold.length;) {
      const o = zone.cold.pop();
      if (this.warm.has(o.geometry) || !o.geometry.attributes.position) continue;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); // én del om gangen her i stedet for alle samtidig i _cutTo
      this.warm.add(o.geometry);
      budget -= o.geometry.attributes.position.count;
      const ghost = new THREE.Mesh(o.geometry, o.material);
      ghost.matrixAutoUpdate = ghost.matrixWorldAutoUpdate = false;
      ghost.matrixWorld.copy(o.matrixWorld);
      ghost.frustumCulled = false;
      this.ghosts.add(ghost);
    }
    if (this.ghosts.children.length && !this.ghosts.parent) this.v.scene.add(this.ghosts);
  }

  /** Området kastes. */
  drop(zone) {
    if (!zone.sight) return;
    this.v.scene.remove(zone.sight.mesh);
    zone.sight.dispose();
    zone.sight = null;
    zone.sightBox = null;
    zone.cold = zone.drawn = null;
  }
}
