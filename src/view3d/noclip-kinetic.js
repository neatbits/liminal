// Kjøretid for fysiske hendelser i Noclip (gen/noclip-kinetic.js): venter til spilleren går forbi og ser mot en løs
// gjenstand i rommet, og gir den et ekte fysikkstøt via SoftPlay/SoftPhysics (stol som sklir eller kommer flyvende,
// lampe som velter av skrivebordet, baller som triller ut, brak rundt hjørnet, eller et kort strømrykk).
// Helt av i Normal-stemning; på nivå 2–10 gir dette liv fra starten av reisen.
import { GLIDE, kineticSpec, pickKineticTargets, kineticImpulse } from '../gen/noclip-kinetic.js';
import { SEAM } from '../gen/zones.js';
import { posed } from './pose-cache.js';
import { eerieBuffer } from '../audio/eerie.js';
import { playPhone } from '../audio/phone.js';
import { switchClick } from '../audio/handling.js';
import { bump } from '../audio/effects.js';

const SETTLE = 0.75; // s etter innkomst før første fysiske hendelse kan skje
const SCAN_EVERY = 0.14; // s mellom hvert søk etter passende mål
const DIP_DUR = 0.48; // s for kort strømrykk i jolt
const LATE = 0.2; // andel av bredden forbi utløsningen før en hvilken som helst ting kan brukes i stedet for de lagt ut

export class NoclipKinetic {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.reset();
  }

  get v() {
    return this.noclip.ex.v;
  }

  reset() {
    this.power = 1;
    this.level = null;
    this.dwell = 0;
    this.scan = 0;
    this.dip = null;
    this.queue = [];
  }

  _left(level) {
    this.level = level;
    this.dwell = 0;
    this.scan = 0;
    this.dip = null;
    this.power = 1;
    this.queue = [];
  }

  update(dt) {
    const v = this.v;
    const { run, zones } = this.noclip;
    const zoneLevel = run && zones.active ? zones.zone?.level ?? null : null;
    if (zoneLevel !== this.level) this._left(zoneLevel);
    if (!zoneLevel || v.walk.paused) return;

    this._stepDip(dt);
    this._stepQueue(dt);

    const depth = zones.c + 1;
    const spec = kineticSpec(depth, zones.cap);
    if (!spec) return;

    const state = (zoneLevel._kinetic ??= { primary: false, secondary: false, ambience: false, used: new Set() });
    this.dwell += dt;

    // Tidlig bakgrunnslyd på nivå 2–4 og 10 (tastatur, butikkhøyttaler, fjern dør, perrongpling).
    if (spec.earlyAmbience && !state.ambience) this._earlyAmbience(zoneLevel, spec.earlyAmbience, state);

    if (this.dwell < SETTLE) return;
    if ((this.scan -= dt) > 0) return;
    this.scan = SCAN_EVERY;

    const walkLevel = v.walk.level;
    const soft = v.walk.play?.soft; // view3d/water-play.js eier SoftPlay (det fantes ingen walk.soft: ingenting skjedde)
    if (!walkLevel || !soft?.phys || soft.level !== walkLevel) return;

    const w = v.walk.walker;
    const span = Math.max(1, walkLevel.w - SEAM.S * 2);
    const frac = (w.x - SEAM.S) / span;
    if (w.x < SEAM.S + 1.5 || w.x > walkLevel.w - SEAM.S - 1.5) return;

    // Først bare tingene som ble lagt ut langs veien til hendelsen (gen/noclip-kinetic-place.js); har man gått et stykke forbi
    // uten å se dem (en annen vei), hvilken som helst passende ting.
    const marked = (s, mark) => ({ ...s, mark, late: frac >= (s.minX ?? 0.25) + LATE });
    if (!state.primary && frac >= (spec.minX ?? 0.25)) {
      if (this._tryFire(walkLevel, soft, w, marked(spec, 1), state.used)) state.primary = true;
    } else if (state.primary && spec.secondary && !state.secondary && frac >= (spec.secondary.minX ?? 0.56)) {
      if (this._tryFire(walkLevel, soft, w, marked(spec.secondary, 2), state.used)) state.secondary = true;
    }
  }

  _tryFire(level, soft, walker, spec, used) {
    const poseOf = (o, i) => soft.bodyPose(i) || posed(level, o);
    const targets = pickKineticTargets(level, poseOf, walker, spec, used);
    if (!targets.length) return false;

    const stagger = spec.kind === 'rollOut' ? 0.14 : spec.kind === 'chairSlide' ? 0.11 : spec.kind === 'jolt' ? 0.05 : 0.09;
    targets.forEach((t, slot) => {
      used.add(t.i);
      const imp = kineticImpulse(spec.kind, walker, t, spec.strength ?? 1, slot, level);
      this.queue.push({ t: slot * stagger, index: t.i, imp, kind: spec.kind });
    });

    if (spec.lightDip && this.noclip.ex.blackout.phase === 'idle') {
      this.dip = { t: 0, clicked: false };
      if (this.v.walk.sound && this.v.audio) switchClick(this.v.audio, false);
    }
    return true;
  }

  _stepQueue(dt) {
    if (!this.queue.length) return;
    const soft = this.v.walk.play?.soft;
    const w = this.v.walk.walker;
    const keep = [];
    for (const item of this.queue) {
      if ((item.t -= dt) > 0) {
        keep.push(item);
        continue;
      }
      const { vx, vy, vz, ax, ay, az } = item.imp;
      // En stol på hjul eller en tralle glir oppreist (world/soft-glide.js); med et støt veltet den bare.
      const hit = item.kind === 'chairSlide'
        ? soft?.glide(item.index, vx * GLIDE.speed, vz * GLIDE.speed, ay * GLIDE.spin, GLIDE.time)
        : soft?.kick(item.index, vx, vy, vz, ax, ay, az);
      if (hit && this.v.walk.sound) {
        const d = Math.hypot(hit.x - w.x, hit.z - w.z);
        const atten = d < 2 ? 1 : Math.max(0.22, 1 - (d - 2) / 18);
        // Umiddelbar skrap/støtlyd når tingen rykker løs (selve landingen/krasjet skaper flere støt via Cannon-es).
        const init = item.kind === 'cornerCrash' ? 0.82 : item.kind === 'chairFling' ? 0.65 : item.kind === 'jolt' ? 0.55 : 0.36;
        bump(this.v.audio, init * atten, hit.material);
      }
    }
    this.queue = keep;
  }

  _stepDip(dt) {
    if (!this.dip) return;
    this.dip.t += dt;
    if (this.dip.t >= DIP_DUR) {
      this.power = 1;
      if (!this.dip.clicked && this.v.walk.sound && this.v.audio) switchClick(this.v.audio, true);
      this.dip = null;
      return;
    }
    const u = this.dip.t / DIP_DUR;
    // To raske strømdipp som et relé som slår ut og inn igjen.
    this.power = u < 0.28 || (u > 0.45 && u < 0.72) ? 0.28 : 0.88;
  }

  _earlyAmbience(level, sound, state) {
    const engine = this.v.audio;
    const w = this.v.walk.walker;
    const span = Math.max(1, level.w - SEAM.S * 2);
    const frac = (w.x - SEAM.S) / span;
    if (frac > 0.14) engine.eerie?.prepare([sound]);
    if (frac < 0.36) return;
    if (!this.v.walk.sound || !engine.ctx) return void (state.ambience = true);
    const buffer = engine.eerie ? engine.eerie.take(sound) : eerieBuffer(engine.ctx, sound);
    if (!buffer) return;
    state.ambience = true;
    const side = (level.seed ?? 1) % 2 === 0 ? 1 : -1;
    const [dx, dz] = [9, side * 7];
    const d = Math.hypot(dx, dz);
    const pan = (dx * Math.cos(w.yaw) - dz * Math.sin(w.yaw)) / Math.max(1, d);
    playPhone(engine, buffer, pan * 0.75, 0.28, 1900);
  }
}
