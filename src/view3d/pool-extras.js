// Samler de ekstra interaktive opplevelsene i Pool Day (view3d/pool-day.js):
// 1. Stupebrett med ekte visuell svikt + fjærlyd når man går ut på tuppen eller hopper.
// 2. 4 synkende dykkeringer på 2,6 m dyp (E plukker opp / slipper tilbake).
// 3. Flytende stripete badering (E legger seg i den og driver med strømmen og bølgene).
// 4. Glass-badstue (E øser vann på varme steiner → freselyd, damp, varme og dugg på glasset).
// 5. Svømmekanal med plaststrimler + utebasseng i snøen (åpen himmel, 3D-snøfnugg, damp).
// 6. Retro LED-temperaturdisplay på sørveggen + innendørs regndusj (kontrollbordets 14. knapp).
import * as THREE from 'three';
import { WATER_SURFACE } from '../core/level.js';
import { dayClock } from '../core/day-arc.js';
import { auroraAt } from '../core/pool-wonders.js';
import { createPoolLed, poolTemps } from '../world/pool-led.js';
import { createFloatRing, createDivingRings, stepFloatRing, FLOAT_RING, DIVING_RINGS } from '../world/pool-float.js';
import { createPoolRain } from '../world/pool-rain.js';
import { createStripCurtain, createOutdoorAtmosphere } from '../world/pool-outdoor.js';
import { createSaunaVisuals } from '../world/pool-sauna-fx.js';
import { saunaHiss, springTwang, curtainBrush } from '../audio/pool-fx.js';
import { duckPlop } from '../audio/effects.js';
import { CONTROLS } from './pool-controls.js';
import { SAUNA, OUTDOOR } from '../gen/pool-sauna.js';
import { PoolDuckThrow } from './pool-duck-throw.js';

const REACH = 2.4;
const SWIM_EYE = 0.3;

export class PoolExtras {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.led = null;
    this.ring = null;
    this.diving = null;
    this.rain = null;
    this.curtain = null;
    this.outdoor = null;
    this.sauna = null;
    this.floating = false;
    this.heldRing = null;
    this.foundRings = new Set();
    this.saunaSteam = 0;
    this.saunaHeat = 0;
    this.boardFlex = 0;
    this.boardVel = 0;
    this.boardIndex = -1;
    this.wasOnBoard = false;
    this.curtainCd = 0;
    this.ledIn = 0;
    this.duckThrow = new PoolDuckThrow(run);
  }

  get v() {
    return this.run.ex.v;
  }

  get timeScale() {
    return this.floating ? 4 : 1;
  }

  attach(world, level) {
    this.detach();
    const pd = level.poolDay;
    this.led = createPoolLed();
    this.ring = createFloatRing();
    this.diving = createDivingRings(pd.lower.deepDepth ?? 2.6);
    this.rain = createPoolRain(pd.rain);
    this.curtain = createStripCurtain();
    this.outdoor = createOutdoorAtmosphere();
    this.sauna = createSaunaVisuals();
    for (const part of [this.led, this.ring, this.diving, this.rain, this.curtain, this.outdoor, this.sauna]) {
      world.group.add(part.group);
    }
    this.boardIndex = level.objects.findIndex((o) => o.id === 'divingboard');
    this.ledIn = 0;
  }

  detach() {
    for (const key of ['led', 'ring', 'diving', 'rain', 'curtain', 'outdoor', 'sauna']) {
      this[key]?.dispose();
      this[key] = null;
    }
  }

  /** Baderingen skyver endene skånsomt unna i det store bassenget. */
  pushers() {
    if (!this.ring) return [];
    const s = this.ring.state;
    return [{ x: s.x, y: WATER_SURFACE, z: s.z, r: FLOAT_RING.RADIUS + 0.1 }];
  }

  /** Finn det interaktive målet man ser på (badstuovn, dykkering eller badering). */
  _aimed() {
    const cam = this.v.camera;
    const look = cam.getWorldDirection(new THREE.Vector3());
    const to = new THREE.Vector3();
    let best = null, bestA = 0.45;
    const check = (kind, x, y, z, data, reach = REACH) => {
      to.set(x, y, z).sub(cam.position);
      const d = to.length();
      if (d > reach || d < 0.05) return;
      const a = look.angleTo(to);
      if (a < bestA) { best = { kind, x, y, z, data }; bestA = a; }
    };
    // Badstuovn
    check('stove', SAUNA.STOVE[0] + 0.5, 0.78, SAUNA.STOVE[1] + 0.5, null, 2.3);
    // Flytende badering
    if (this.ring && !this.floating) {
      const r = this.ring.state;
      check('ring', r.x, r.y + 0.12, r.z, r, 2.7);
    }
    // Synkende dykkeringer på bunnen av den dype enden
    if (this.diving && !this.heldRing) {
      for (const dr of this.diving.rings) {
        if (!dr.held) check('divering', dr.x, dr.y + 0.08, dr.z, dr, 2.2);
      }
    }
    return best;
  }

  prompt() {
    if (this.floating) return null;
    if (this.duckThrow.held) return this.duckThrow.prompt();
    const t = this._aimed();
    if (t) {
      if (t.kind === 'stove') return 'E – ladle water on stones';
      if (t.kind === 'ring') return 'E – float on the ring';
      if (t.kind === 'divering') return `E – pick up ${t.data.label.toLowerCase()}`;
    }
    if (this.heldRing) return `E – toss ${this.heldRing.label.toLowerCase()}`;
    return this.duckThrow.prompt();
  }

  use() {
    if (this.floating) return this._exitFloat(), true;
    if (this.duckThrow.held) return this.duckThrow.use();
    const t = this._aimed();
    if (t?.kind === 'stove') {
      this.saunaSteam = Math.min(1, this.saunaSteam + 0.65);
      this.saunaHeat = Math.min(1, this.saunaHeat + 0.45);
      if (this.v.walk.sound) saunaHiss(this.v.audio);
      return this.v.hud.flash('Steam rises from the hot stones.', 2400), true;
    }
    if (t?.kind === 'ring') return this._enterFloat(), true;
    if (t?.kind === 'divering') {
      const dr = t.data;
      Object.assign(dr, { held: true, sinking: false });
      this.heldRing = dr;
      this.foundRings.add(dr.id);
      return this.v.hud.flash(`Picked up ${dr.label} (${this.foundRings.size} of ${DIVING_RINGS.length}). Press E to toss it back.`, 3000), true;
    }
    if (this.heldRing) return this._tossRing(), true;
    return this.duckThrow.use();
  }

  _enterFloat() {
    const w = this.v.walk.walker;
    w.diving = false;
    w.seated = true;
    w.seatYaw = null;
    w.vx = w.vz = 0;
    this.floating = true;
    this.v.hud.root.classList.add('resting');
    this.v.hud.flash('Drifting on the ring. Move or press E to slip back in.', 2800);
  }

  _exitFloat() {
    if (!this.floating) return;
    const w = this.v.walk.walker;
    w.seated = false;
    w.seatDrop = 0;
    this.floating = false;
    this.v.hud.root.classList.remove('resting');
  }

  _tossRing() {
    const dr = this.heldRing;
    const cam = this.v.camera;
    const look = cam.getWorldDirection(new THREE.Vector3());
    const deep = this.run.run.level.poolDay.deep;
    const tx = Math.max(deep.x0 + 0.5, Math.min(deep.x1 + 0.5, cam.position.x + look.x * 1.4));
    const tz = Math.max(deep.z0 + 0.5, Math.min(deep.z1 + 0.5, cam.position.z + look.z * 1.4));
    dr.held = false;
    dr.sinking = true;
    dr.x = tx;
    dr.z = tz;
    dr.y = Math.max(this.diving.floorY + 0.25, Math.min(WATER_SURFACE - 0.05, cam.position.y - 0.1));
    dr.vx = look.x * 0.9;
    dr.vz = look.z * 0.9;
    dr.vy = -0.15;
    this.heldRing = null;
    if (this.v.walk.sound) duckPlop(this.v.audio, 0.18);
    this.v.walk.play?.ripples?.emit(tx, tz, 0.35);
    this.v.hud.flash(`Tossed ${dr.label.toLowerCase()} back into the deep end.`, 2000);
  }

  update(dt, t, day, parts) {
    const v = this.v, w = v.walk.walker, input = v.walk.input;
    const ctrl = this.run.controls, desk = ctrl?.state ?? {};
    const pd = this.run.run.level.poolDay;
    const time = v.time;

    // 1. Stupebrettets fysiske svikt og fjærlyd.
    this._updateDivingBoard(dt, w, parts);

    // 2. Flytende badering (+ spiller som ligger i den og driver med bølgene).
    if (this.ring) {
      const lift = ctrl?.amp > 0 ? this.run.loop?.lift : null;
      const slope = ctrl?.amp > 0 ? (x, z) => ctrl.slopeAt(x, z) : null;
      stepFloatRing(this.ring.state, dt, pd, this.run.loop?.drift, lift, slope, time);
      const r = this.ring.state;
      this.ring.sync(parts.sample(r.x, r.y + 0.2, r.z));
      if (this.floating) {
        if (input.forward || input.strafe || input.jumping) {
          this._exitFloat();
        } else {
          w.x = r.x;
          w.z = r.z;
          w.vx = w.vz = 0;
          w.seatDrop = -(FLOAT_RING.EYE_LIFT - SWIM_EYE);
        }
      }
    }

    // 3. Synkende dykkeringer på bunnen av den dype enden.
    this.diving?.update(dt, time);

    // 4. Kontrollbordets 14. knapp: varm innendørs regndusj.
    this.rain?.update(dt, time, desk.rain ?? 0, v.walk.play?.ripples);

    // 5. Plaststrimmel-sluse og utebassengets himmel, snøfnugg og vannringer.
    const snow = CONTROLS.SNOW[desk.snow ?? 0];
    this.curtainCd = Math.max(0, this.curtainCd - dt);
    const outLight = [0.45 + day.daylight * 0.65, 0.48 + day.daylight * 0.65, 0.55 + day.daylight * 0.62];
    if (this.curtain?.update(dt, time, w.x, w.z, snow.wind, outLight) && this.curtainCd <= 0) {
      this.curtainCd = 1.1;
      if (v.walk.sound) curtainBrush(v.audio);
    }
    const aurora = auroraAt(t, snow.density === 0);
    this.outdoor?.update(time, day, snow, aurora, outLight);
    this.duckThrow.update(dt);
    // Vannringer når man vasser/svømmer i svømmekanalen eller utebassenget.
    if (w.x >= OUTDOOR.CHANNEL.x0 && w.x <= OUTDOOR.POOL.x1 + 1 && w.z >= OUTDOOR.POOL.z0 && w.z <= OUTDOOR.POOL.z1 + 1 && w.floorY < OUTDOOR.POOL.water) {
      this.run.ripples?.wade(w.x, w.z, Math.hypot(w.vx, w.vz));
    }

    // 6. Glass-badstue: damp og varme avtar sakte over ~40 sekunder.
    this.saunaSteam = Math.max(0, this.saunaSteam - dt * 0.024);
    this.saunaHeat = Math.max(0, this.saunaHeat - dt * 0.015);
    this.sauna?.update(time, this.saunaSteam, this.saunaHeat);

    // 7. Retro LED-temperaturdisplay på sørveggen (oppdateres 1 gang/s).
    this.ledIn -= dt;
    if (this.led && this.ledIn <= 0) {
      this.ledIn = 1;
      const [hh, mm] = dayClock(t).split(':').map(Number);
      this.led.update(poolTemps({
        hour: hh + mm / 60,
        snowDensity: snow.density,
        fireAmount: CONTROLS.FIRE[desk.fire ?? 0].amount,
        jetsMode: desk.jets ?? 0,
        saunaHeat: this.saunaHeat,
      }));
    }
  }

  _updateDivingBoard(dt, w, parts) {
    const item = this.boardIndex >= 0 ? parts.world.objects?.items?.[this.boardIndex] : null;
    const onBoard = w.x > 7.7 && w.x < 9.3 && w.z > 2.0 && w.z < 6.6 && w.floorY > 0.65;
    let targetDip = 0;
    if (onBoard) {
      const tip = Math.max(0, Math.min(1, (w.z - 2.6) / 3.4));
      targetDip = tip * tip * 0.065; // bøyer seg gradvis ned mot tuppen under vekten din
    }
    // Satser du fra stupebrettet (walker.vy > 4.2), får brettet en kraftig svikt-svingning og fjærlyd!
    if ((onBoard || this.wasOnBoard) && w.vy > 4.2 && this.boardVel > -0.2) {
      this.boardVel = -0.85;
      if (this.v.walk.sound) springTwang(this.v.audio);
    }
    this.wasOnBoard = onBoard;
    const acc = (targetDip - this.boardFlex) * 145 - this.boardVel * 6.5;
    this.boardVel += acc * Math.min(dt, 0.05);
    this.boardFlex += this.boardVel * Math.min(dt, 0.05);
    if (item) item.rotation.x = this.boardFlex;
  }

  stop() {
    this._exitFloat();
    this.duckThrow.stop();
    this.heldRing = null;
    this.saunaSteam = 0;
    this.saunaHeat = 0;
    this.boardFlex = this.boardVel = 0;
    this.detach();
  }
}
