// Andestua i Pool Day (gen/pool-gallery.js): døren i sørveggen er låst til man har alle endene (core/pool-ducks.js KINDS; WalkMode.doorLock
// sier hvor mange man har), og der inne står hver sort man har på sin plass på hyllene (en egen instansgruppe, i katalogens rekkefølge).
// Når den siste kommer, klikker låsen.
import { KINDS } from '../core/pool-ducks.js';
import { GALLERY, gallerySpots } from '../gen/pool-gallery.js';
import { createDucks } from '../world/ducks.js';

export class PoolGallery {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.ducks = null;
    this.spots = [];
    this.still = KINDS.map(() => ({ x: 0, y: -10, z: 0, yaw: 0, state: 'still', phase: 0 }));
    this.wasComplete = null;
  }

  get v() {
    return this.run.ex.v;
  }

  /** Har man alle sortene? */
  get complete() {
    return (this.run.keep.rec?.kinds.length ?? 0) >= KINDS.length;
  }

  /** Verdenen som vises: endene på hyllene. */
  attach(world, sample) {
    this.ducks?.dispose();
    this.ducks = createDucks(KINDS.length, world.shared, sample, (i) => KINDS[i]);
    world.group.add(this.ducks.group);
    this.spots = gallerySpots(this.run.run.level);
  }

  /** WalkMode.doorLock: døren til andestua er låst til alle endene er der. */
  doorLock(i) {
    const level = this.run.run?.level;
    const [x, z] = GALLERY.DOOR;
    if (!level || i !== z * level.w + x || this.complete) return null;
    return `Locked. A small brass plate: “When every duck is home.” (${this.run.keep.rec?.kinds.length ?? 0} of ${KINDS.length})`;
  }

  /** Hver ramme: endene man har, på hyllene; og låsen som klikker når den siste kommer. */
  update(time) {
    const complete = this.complete;
    if (this.wasComplete === false && complete) this.v.hud.flash('Every duck is home. Somewhere, a lock clicks.', 5000);
    this.wasComplete = complete;
    if (!this.ducks) return;
    const owned = new Set(this.run.keep.rec?.kinds ?? []);
    KINDS.forEach((k, i) => {
      const s = owned.has(k.id) && this.spots[i];
      Object.assign(this.still[i], s ? { x: s.x, y: s.y + 0.045, z: s.z, yaw: s.yaw } : { y: -10 });
    });
    this.ducks.update(this.still, time);
  }

  stop() {
    this.ducks?.dispose();
    this.ducks = null;
    this.wasComplete = null;
  }
}
