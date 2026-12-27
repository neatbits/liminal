// Stencil-portaler mellom Noclip-områdene (view3d/postfx.js, view3d/zones.js): et nabonivå kan bare tegnes på piksler
// som faktisk har fri siktlinje rett gjennom selve dør-/gangåpningen. Vegger, tak, terrasser, gjerder, vinduer, lukkede
// dører og byen blokkerer dybdetesten på portalflaten, slik at ingen piksel av nabonivået noen gang lekker ut i bildet.
import * as THREE from 'three';
import { TILE, getTile } from '../core/level.js';
import { floorAt, ceilingAt } from '../core/heights.js';
import { seamWest, seamEast } from '../gen/zones.js';
import { SEAM_KINDS } from '../gen/seam-kinds.js';

const THROAT = 0.75; // m fra skjøten inne i selve åpningen: nærplanet ville klippet portalflaten
const LAYER_TRANS = 2; // midlertidig lag for gjennomsiktige flater i gjeldende sone (glass/PVC foran naboen)

/**
 * Portalrektangelet { x, y0, y1, z0, z1, normalX } i selve dør-/gangåpningen mot vest eller øst (i gjeldende zones
 * koordinater), eller null når nivået ikke har en åpning på den siden. Ren logikk.
 */
export function seamPortal(here, east) {
  const row = east ? here?.exit : here?.entry;
  const kind = SEAM_KINDS[east ? here?.seams?.out : here?.seams?.inn];
  if (row === null || row === undefined || !kind) return null;
  const x = east ? seamEast(here.level) : seamWest();
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let dx = -1; dx <= 1; dx++) {
    for (let r = 0; r < kind.rows; r++) {
      const rz = row + r;
      if (getTile(here.level, x + dx, rz) === TILE.WALL) continue;
      y0 = Math.min(y0, floorAt(here.level, x + dx, rz));
      y1 = Math.max(y1, ceilingAt(here.level, x + dx, rz));
    }
  }
  if (!Number.isFinite(y0) || y1 <= y0) return null;
  return { x, y0: y0 - 0.08, y1: y1 + 0.08, z0: row - 0.05, z1: row + kind.rows + 0.05, normalX: east ? -1 : 1 };
}

/** Står kameraet på forsiden av portalen (på vår side av skjøten)? Bakfra avvises portalen helt. */
export function frontOfPortal(portal, cam) {
  return !!portal && (cam.x - portal.x) * portal.normalX > 0;
}

/** Er kameraet fysisk inne i selve dør-/gangåpningen (siste 75 cm før skjøten)? Da omgås flateklipping mot nærplanet. */
export function inPortalThroat(portal, cam, margin = THROAT) {
  return !!portal
    && Math.abs(cam.x - portal.x) <= margin
    && cam.z >= portal.z0 - 0.1 && cam.z <= portal.z1 + 0.1
    && cam.y >= portal.y0 - 0.2 && cam.y <= portal.y1 + 0.2;
}

/** Lager en portalflate som skriver `ref` (1 = vest, 2 = øst) til stencil der dybdetesten mot gjeldende nivå går gjennom. */
function makePortalMesh(ref) {
  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    depthTest: true,
    side: THREE.FrontSide,
    fog: false,
    stencilWrite: true,
    stencilWriteMask: 0xff,
    stencilRef: ref,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilFuncMask: 0xff,
    stencilFail: THREE.KeepStencilOp,
    stencilZFail: THREE.KeepStencilOp,
    stencilZPass: THREE.ReplaceStencilOp,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}

/** Plasserer portalflaten i x = p.x med forsiden mot p.normalX (-1 = mot vest, +1 = mot øst). */
function placePortal(mesh, p) {
  mesh.position.set(p.x, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2);
  mesh.rotation.set(0, p.normalX > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
  mesh.scale.set(p.z1 - p.z0, p.y1 - p.y0, 1);
  mesh.updateMatrixWorld(true);
}

/** Samler gjennomsiktige forgrunnsflater (glass, PVC-strimler, svingdørblad) i gjeldende sone så de blandes over naboen. */
function collectTransparent(root) {
  const out = [];
  root.traverseVisible((o) => {
    if (!o.isMesh || o.renderOrder < 0 || o.layers.mask !== 1) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((m) => m && m.transparent && !m.depthWrite && m.colorWrite !== false)) out.push(o);
  });
  return out;
}

function hasAncestor(mesh, set) {
  for (let p = mesh.parent; p; p = p.parent) if (set.has(p)) return true;
  return false;
}

/** Holder MSAA-oppløsningen av target tilbake til release(). Andre mål (speil, vann) tegnes som vanlig imens. */
function holdResolve(renderer, gl, target) {
  const { blitFramebuffer, invalidateFramebuffer } = gl;
  const unless = (fn) => (...args) => { if (renderer.getRenderTarget() !== target) fn.apply(gl, args); };
  gl.blitFramebuffer = unless(blitFramebuffer);
  gl.invalidateFramebuffer = unless(invalidateFramebuffer);
  return { release() { Object.assign(gl, { blitFramebuffer, invalidateFramebuffer }); } };
}

/**
 * Tegner scenen i Noclip med maskinvare-stencil i døråpningene:
 * 1) gjeldende sone (ugjennomsiktig + himmel + by + spillerkropp + sight-spørringer),
 * 2) portalflatene i skjøtåpningene til stencil-bufferet (dybdetestet mot gjeldende sone),
 * 3) hvert synlige nabonivå låst til stencil === ref (bare inne i åpningen),
 * 4) gjennomsiktige forgrunnsflater i gjeldende sone på toppen.
 */
export class ZonePortals {
  constructor() {
    this.portalScene = new THREE.Scene();
    this.westMesh = makePortalMesh(1);
    this.eastMesh = makePortalMesh(2);
    this.portalScene.add(this.westMesh, this.eastMesh);
    this.front = new THREE.Scene(); // steg 4: bare de gjennomsiktige flatene, så resten av treet ikke gås gjennom en gang til
    this.front.matrixAutoUpdate = this.front.matrixWorldAutoUpdate = false;
  }

  /** @returns {boolean} true når portalpasset tok seg av tegningen; false for vanlig RenderPass. */
  render(renderer, scene, camera, target, zones) {
    if (!zones?.active) return false;
    const here = zones.list[zones.c];
    if (!here?.world?.group?.parent) return false;

    const slots = [
      { idx: zones.c - 1, east: false, ref: 1, mesh: this.westMesh },
      { idx: zones.c + 1, east: true, ref: 2, mesh: this.eastMesh },
    ];
    const cam = camera.position;
    const drawn = [];
    for (const s of slots) {
      const zone = zones.list[s.idx];
      if (!zone?.world?.group?.parent || !zone.world.group.visible) continue;
      const portal = seamPortal(here, s.east);
      if (!portal) continue;
      const throat = inPortalThroat(portal, cam);
      const front = frontOfPortal(portal, cam);
      if (throat || front) drawn.push({ ...s, zone, portal, throat, front });
    }

    // Skjul alle nabosoner (også gamle |i - c| >= 2) i hovedpasset, men behold evt. lånt nabo-by (cityAround).
    const hiddenZones = [];
    const borrowedCities = [];
    for (const [i, zone] of zones.list.entries()) {
      if (i === zones.c || !zone?.world?.group?.parent || !zone.world.group.visible) continue;
      const cityGroup = zone.world.city?.group;
      if (cityGroup && cityGroup.parent === zone.world.group && cityGroup.visible) {
        const saved = [];
        for (const ch of zone.world.group.children) {
          if (ch === cityGroup) continue;
          saved.push([ch, ch.visible]);
          ch.visible = false;
        }
        borrowedCities.push({ zone, cityGroup, saved });
      } else {
        zone.world.group.visible = false;
        hiddenZones.push(zone.world.group);
      }
    }

    const trans = drawn.length ? collectTransparent(here.world.group) : [];
    for (const m of trans) m.layers.set(LAYER_TRANS);

    const sb = renderer.state.buffers.stencil;
    const prevAutoClear = renderer.autoClear;
    const prevBg = scene.background;
    const prevChildren = scene.children.map((ch) => [ch, ch.visible]);
    // Three.js (updateMultisampleRenderTarget) kaller gl.invalidateFramebuffer(READ_FRAMEBUFFER, [COLOR_ATTACHMENT0])
    // etter hvert render()-kall med MSAA, som sletter steg 1s fargebuffer før steg 2–4. Hold den tilbake til siste delpass.
    // Selve oppløsningen (blitFramebuffer, farge og dybde i full størrelse) trengs også bare etter det siste.
    const gl = renderer.getContext();
    const held = drawn.length && (target?.samples ?? 0) > 0 && typeof gl?.invalidateFramebuffer === 'function' ? holdResolve(renderer, gl, target) : null;

    try {
      renderer.setRenderTarget(target);
      renderer.autoClear = false;
      sb.setLocked(false);
      sb.setMask(0xff);
      renderer.clear(true, true, true);

      // 1. Gjeldende sone (alt ugjennomsiktig, himmel, by, spillerkropp og sight-esker).
      camera.layers.set(0);
      renderer.render(scene, camera);

      if (drawn.length) {
        // 2. Skriv portalmaskene i skjøtåpningene til stencil (blokkeres av vegger, tak, lukkede dører osv.).
        this.westMesh.visible = this.eastMesh.visible = false;
        let anyPortal = false;
        for (const a of drawn) {
          if (!a.throat) {
            placePortal(a.mesh, a.portal);
            a.mesh.visible = true;
            anyPortal = true;
          }
        }
        if (anyPortal) {
          renderer.setRenderTarget(target);
          renderer.render(this.portalScene, camera);
        }

        // 3. Tegn hvert synlige nabonivå strengt innenfor sin portal-stencil (eller fritt i selve døråpningen).
        scene.background = null;
        for (const [ch] of prevChildren) if (!ch.isLight) ch.visible = false;
        for (const b of borrowedCities) {
          for (const [ch, vis] of b.saved) ch.visible = vis;
          b.cityGroup.visible = false; // allerede tegnet i steg 1
        }
        for (let k = 0; k < drawn.length; k++) {
          const a = drawn[k];
          if (k === drawn.length - 1 && !trans.length) held?.release();
          a.zone.world.group.visible = true;
          renderer.setRenderTarget(target);
          if (!a.throat) {
            sb.setTest(true);
            sb.setMask(0x00);
            sb.setFunc(THREE.EqualStencilFunc, a.ref, 0xff);
            sb.setOp(THREE.KeepStencilOp, THREE.KeepStencilOp, THREE.KeepStencilOp);
            sb.setLocked(true);
          }
          renderer.render(scene, camera);
          if (!a.throat) {
            sb.setLocked(false);
            sb.setTest(false);
            sb.setMask(0xff);
          }
          a.zone.world.group.visible = false;
        }

        // 4. Gjennomsiktige forgrunnsflater i gjeldende sone (glass, PVC-strimler, svingdørblad) over naboen.
        if (trans.length) {
          held?.release();
          renderer.setRenderTarget(target);
          camera.layers.set(LAYER_TRANS);
          this.front.fog = scene.fog;
          const all = new Set(trans);
          this.front.children = trans.filter((m) => !hasAncestor(m, all)); // de blir stående i sin egen forelder; de under en annen tegnes med den
          renderer.render(this.front, camera);
          this.front.children = [];
          camera.layers.set(0);
        }
      }
    } finally {
      held?.release();
      this.front.children = [];
      sb.setLocked(false);
      sb.setTest(false);
      sb.setMask(0xff);
      camera.layers.set(0);
      for (const m of trans) m.layers.set(0);
      for (const [ch, vis] of prevChildren) ch.visible = vis;
      for (const g of hiddenZones) g.visible = true;
      for (const b of borrowedCities) {
        for (const [ch, vis] of b.saved) ch.visible = vis;
        b.cityGroup.visible = true;
      }
      scene.background = prevBg;
      renderer.autoClear = prevAutoClear;
    }
    return true;
  }

  dispose() {
    this.westMesh.geometry.dispose();
    this.westMesh.material.dispose();
    this.eastMesh.geometry.dispose();
    this.eastMesh.material.dispose();
  }
}
