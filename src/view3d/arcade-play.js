// Arkademaskinene kan spilles, i alle rom og moduser: står man foran en og ser på den, begynner E spillet som er malt på den
// (core/arcade/, valgt som grafikken i core/arcades.js). Kameraet glir inn foran skjermen, tastene går til spillet, og Esc eller E
// går fra maskinen uten pause (view3d/boat-escape.js). Går strømmen, står spillet til den er tilbake. Rekordene lagres per spill.
import * as THREE from 'three';
import { arcadeVariant, ARCADE_VARIANTS } from '../core/arcades.js';
import { FACING } from '../core/objects.js';
import { OBJECTS } from '../core/object-catalog.js';
import { loadArcade, saveArcade } from '../core/storage.js';
import { ArcadeScreen, SCREEN } from './arcade-screen.js';
import { holdEscape, letGoEscape } from './boat-escape.js';
import { posed } from './pose-cache.js';

let arcadeMod = null;
let arcadeLoading = null;
function loadArcadeMod() {
  if (arcadeMod) return Promise.resolve(arcadeMod);
  return (arcadeLoading ??= Promise.all([import('../core/arcade/cabinet.js'), import('../audio/arcade-blips.js')]).then(
    ([{ Cabinet }, { arcadeBlip }]) => (arcadeMod = { Cabinet, arcadeBlip }),
  ));
}

const ID = 'arcade2';
export const ARCADE = {
  FRONT: [0.3, 1.5], // m fra midten av maskinen til den som spiller, rett fram
  SIDE: 0.45, // m til siden
  LOOK: 0.6, // cosinus: så rett må man se på den
  POWER: 0.4, // strøm (0–1): under dette er maskinen død
  EYE: [0.17, 0.51], // m opp og fram fra midten av skjermen: der kameraet står
  EASE: 0.35, // s: kameraet inn
};
// Tastene som slipper gjennom mens man spiller: til spillet, og E (går fra maskinen). De andre (lykt, kart, kritt …) gjør ingenting.
const KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE']);

/** Maskinen den som står i (x, z) og ser mot yaw, kan spille: { o, pose } eller null. */
export function cabinetInFront(level, { x, z, yaw, floorY = 0 }) {
  let best = null, bestSide = ARCADE.SIDE;
  for (const o of level?.objects ?? []) {
    if (o.id !== ID || o.tip) continue;
    const p = posed(level, o), [fx, fz] = FACING[p.rot], [dx, dz] = [x - p.x, z - p.z];
    const front = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
    if (front < ARCADE.FRONT[0] || front > ARCADE.FRONT[1] || side >= bestSide) continue;
    if (Math.sin(yaw) * fx + Math.cos(yaw) * fz < ARCADE.LOOK) continue; // blikket er (−sin, −cos): mot forsiden
    if (Math.abs(p.y - OBJECTS[ID].lift - floorY) > 0.6) continue; // på et dekke over eller under
    [best, bestSide] = [{ o, pose: p }, side];
  }
  return best;
}

export class ArcadePlay {
  constructor(viewer) {
    this.v = viewer;
    this.on = null; // { o, cabinet, screen, world, t, saved }
    this._key = (e) => {
      if (!this.on || this.v.walk.paused || e.ctrlKey || e.metaKey || /^F\d+$/.test(e.code) || KEYS.has(e.code)) return;
      e.preventDefault();
      e.stopImmediatePropagation(); // ikke videre til viewer (Esc slipper ellers musa: pause)
      if (e.code === 'Escape') this.release(true);
    };
  }

  get active() {
    return this.on !== null;
  }

  _near() {
    const w = this.v.walk;
    if (!w.active || w.rider.active || w.climb?.active || w.walker.seated || w.power < ARCADE.POWER) return null;
    return cabinetInFront(w.level, w.walker);
  }

  prompt() {
    if (this.on) return `${this.on.cabinet.game.keys} · Esc – leave`;
    const near = this._near();
    if (near) loadArcadeMod();
    return near ? `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} play ${ARCADE_VARIANTS[arcadeVariant(near.o)].name}` : null;
  }

  /** E: begynner på maskinen man står foran, eller går fra den. */
  use() {
    if (this.on) return this.release(), true;
    const near = this._near(), { walk } = this.v;
    if (!near || !walk.world?.group) return false;
    if (!arcadeMod) {
      loadArcadeMod().then(() => !this.on && this._open(near));
      return true;
    }
    this._open(near);
    return true;
  }

  _open(near) {
    const { walk } = this.v;
    if (!walk.world?.group || !arcadeMod) return;
    const v = arcadeVariant(near.o), { motif } = ARCADE_VARIANTS[v];
    const screen = new ArcadeScreen(near.pose, near.o.scale ?? 1);
    walk.world.group.add(screen.group);
    this.on = { o: near.o, motif, cabinet: new arcadeMod.Cabinet(v, loadArcade()[motif]), screen, world: walk.world, t: 0 };
    this.saved = this.on.cabinet.high;
    walk.input.reset();
    window.addEventListener('keydown', this._key, true);
    holdEscape();
    this._sound('tick');
  }

  release(byEscape = false) {
    if (!this.on) return;
    const { walk } = this.v;
    this._save();
    this.on.screen.dispose();
    this.on = null;
    window.removeEventListener('keydown', this._key, true);
    walk.input.reset(); // det man holdt i spillet, skal ikke bli til gange
    if (byEscape) letGoEscape(walk.session, true);
  }

  _sound(name) {
    if (this.v.walk.sound && arcadeMod) arcadeMod.arcadeBlip(this.v.audio, name);
  }

  /** Rekorden, når den er slått (ved GAME OVER og når man går). */
  _save() {
    const { cabinet, motif } = this.on;
    if (cabinet.high <= this.saved) return;
    if (saveArcade({ ...loadArcade(), [motif]: cabinet.high })) this.saved = cabinet.high;
  }

  /** Hver ramme, etter gåmodus og hendelsene: spillet, skjermen og kameraet foran den. */
  update(dt) {
    const on = this.on, { walk, camera } = this.v;
    if (!on || walk.paused) return;
    if (!walk.active || walk.world !== on.world) return this.release(); // et nytt rom (dør, skikkelsen, ombygging)
    const { input } = walk;
    input.consumeLook();
    if (walk.power >= ARCADE.POWER) on.cabinet.update(dt, { x: input.strafe, y: input.forward, fire: input.jumping });
    for (const name of on.cabinet.sounds()) {
      this._sound(name);
      if (name === 'over') this._save();
    }
    on.screen.draw(on.cabinet, walk.power < ARCADE.POWER ? 0 : walk.power);
    // Kameraet glir fra øyet til den som står der, og inn foran skjermen.
    on.t += dt;
    const u = Math.min(1, on.t / ARCADE.EASE), k = u * u * (3 - 2 * u);
    on.screen.group.updateWorldMatrix(true, true);
    const [up, out] = ARCADE.EYE;
    const target = on.screen.group.localToWorld(new THREE.Vector3(0, SCREEN.Y, SCREEN.Z));
    const eye = on.screen.group.localToWorld(new THREE.Vector3(0, SCREEN.Y + up, SCREEN.Z + out));
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, target, camera.up));
    camera.position.lerp(eye, k);
    camera.quaternion.slerp(turn, k);
    camera.updateMatrixWorld();
  }
}
