// Myke lekeklosser og lette gjenstander (plaststoler) i gåmodus: laster fysikken
// (world/softphysics.js, med cannon-es) bare når rommet har slike, flytter 3D-gruppene (og
// skyggene) etter fysikken og stopper spilleren ved høye ting. Gummiklosser har dempet støtlyd. Rommet endres ikke; alt er tilbake etterpå.
import { resolveCircle } from '../world/collision.js';
import { OBJECTS } from '../core/objects.js';
import { isLooseInstance } from '../core/loose-props.js';
import { bump } from '../audio/effects.js';

const RADIUS = 0.28;

export class SoftPlay {
  /** @param walk gåmodusen (for lyd: walk.audio, walk.sound) */
  constructor(walk) {
    this.walk = walk;
    this.level = null;
    this.objects = null;
    this.phys = null;
  }

  /** Nytt rom (reset() lager fysikken). */
  setWorld(level, objects) {
    this.level = level;
    this.objects = objects;
  }

  /** Ny fysikk med klossene der de står i rommet (også når man går ut av gåmodus). */
  reset(attempt = 0) {
    const level = this.level;
    this.phys = null;
    if (!level?.objects?.some((o) => isLooseInstance(o, OBJECTS))) return;
    import('../world/softphysics.js').then(({ SoftPhysics }) => {
      if (this.level !== level) return;
      this.phys = new SoftPhysics(level);
      this.phys.onImpact = (strength, x, z, material) => {
        if (!this.walk.sound) return;
        const w = this.walk.walker;
        const d = Math.hypot(x - w.x, z - w.z);
        const atten = d < 2 ? 1 : Math.max(0.18, 1 - (d - 2) / 18);
        bump(this.walk.audio, strength * atten, material);
      };
      this.phys.onSplash = (x, z, strength) => this.onSplash?.(x, z, strength);
      this._apply(true);
    }).catch((e) => {
      // Prøv igjen et par ganger (f.eks. mens dev-serveren bunter avhengigheter); ellers står klossene stille.
      if (attempt < 3) setTimeout(() => this.level === level && this.reset(attempt + 1), 1500);
      else console.warn('Soft play physics could not load:', e);
    });
  }

  /** Har spilleren flyttet på noe? (Da bygges ikke verdenen på nytt – det ville satt alt tilbake.) */
  disturbed() {
    return !!this.phys?.moved();
  }

  bodyPose(index) {
    return this.phys?.bodyPose(index) ?? null;
  }

  kick(index, vx, vy, vz, ax = 0, ay = 0, az = 0) {
    return this.phys?.kick(index, vx, vy, vz, ax, ay, az) ?? null;
  }

  glide(index, vx, vz, spin, time) {
    return this.phys?.glide(index, vx, vz, spin, time) ?? null;
  }

  /** Holdt i hånda (view3d/ball-carry.js): kinematisk der (x, y, z) er midten, uten å dytte noe eller sovne. */
  hold(index, x, y, z) {
    const body = this._body(index);
    if (!body) return;
    body.type = body.constructor.KINEMATIC;
    body.allowSleep = false;
    body.collisionResponse = false;
    body.position.set(x, y, z);
    body.velocity.set(0, 0, 0);
    body.angularVelocity.set(0, 0, 0);
    body.wakeUp();
  }

  /** Sluppet eller kastet med farten (vx, vy, vz); spinn bakover langs kastet, som en basketball. */
  release(index, vx, vy, vz) {
    const body = this._body(index);
    if (!body) return;
    body.type = body.constructor.DYNAMIC;
    body.allowSleep = true;
    body.collisionResponse = true;
    body.velocity.set(vx, vy, vz);
    const h = Math.hypot(vx, vz) || 1;
    body.angularVelocity.set((-vz / h) * 6, 0, (vx / h) * 6);
    body.wakeUp();
  }

  /** Demper rulling (f.eks. golfball på filt) og stopper ballen rent når farten er lav. */
  dampen(index, factor, stopBelow = 0.22) {
    const body = this._body(index);
    if (!body || body.type !== body.constructor.DYNAMIC || body.sleepState === body.constructor.SLEEPING) return;
    body.velocity.x *= factor;
    body.velocity.z *= factor;
    body.angularVelocity.scale(factor, body.angularVelocity);
    if (Math.hypot(body.velocity.x, body.velocity.z) < stopBelow && Math.abs(body.velocity.y) < 0.15) {
      body.velocity.set(0, 0, 0);
      body.angularVelocity.set(0, 0, 0);
      body.sleep();
    }
  }

  _body(index) {
    return this.phys?.blocks.find((b) => b.i === index)?.body ?? null;
  }

  update(dt, walker, riding, wave = null) {
    if (!this.phys) return;
    this.phys.step(dt, riding ? null : { x: walker.x, y: walker.floorY, z: walker.z, vx: walker.vx, vz: walker.vz }, wave);
    if (!riding) {
      const [x, z] = this.phys.pushOut(walker.x, walker.z, RADIUS, walker.floorY);
      if (x !== walker.x || z !== walker.z) [walker.x, walker.z] = resolveCircle(this.level, x, z, RADIUS);
    }
    this._apply();
  }

  _apply(force = false) {
    for (const p of this.phys.poses()) {
      if (p.sleeping && !force) continue;
      const item = this.objects?.items?.[p.i];
      if (!item) continue; // ikke bygget ennå
      item.position.set(p.x, p.y, p.z);
      item.quaternion.set(p.q[0], p.q[1], p.q[2], p.q[3]);
      this.objects.follow?.(item); // ut av (eller tilbake i) den samlede meshen
      const shadow = item.userData.shadow;
      if (shadow) shadow.position.set(p.x, p.low + 0.004, p.z);
    }
  }
}
