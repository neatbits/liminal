// Det kontrollbordet i Pool Day styrer (view3d/control-desk.js tegner skjermene og tar E): bølgene i det store bassenget (world/swell.js),
// boblene og vannstrålene (world/pool-jets.js), strømmen og båndet, endene (bare å se på: de kommer av seg selv), taklyset i hallen og
// lyset under vann, snøværet ute (world/landscape-alpine.js) og klokka (core/day-arc.js). Taklyset er bakt i blinkegruppen
// level.lampGroup og holdes med flicker.pin, som dagslyset (view3d/pool-day.js).
import { SWELL, swellAt, swellSlope, edgeFade, easeSwell } from '../world/swell.js';
import { waveLap } from '../audio/effects.js';
import { createPoolJets } from '../world/pool-jets.js';
import { setAlpineSnow } from '../world/landscape-alpine.js';
import { TIME_SPEEDS, dayClock } from '../core/day-arc.js';
import { KINDS } from '../core/pool-ducks.js';
import { ControlDesk } from './control-desk.js';
import { createStoveFire } from '../world/stove-fire.js';
import { createHearthFire } from '../world/hearth-fire.js';
import { burnDown, addLog, setFire } from '../core/pool-fire.js';
import { TRACKS } from '../audio/music.js';
import { RAIN_LEVELS } from '../world/pool-rain.js';
import { waveChime } from '../audio/pool-fx.js';

export const CONTROLS = Object.freeze({
  JETS: ['Off', 'Bubbles', 'Jets', 'Both'],
  FLOW: [{ label: 'Belt off', flow: 1, belt: 0 }, { label: 'Slow', flow: 0.55, belt: 0.6 }, { label: 'Normal', flow: 1, belt: 1 }, { label: 'Fast', flow: 1.9, belt: 1.7 }],
  // Taklyset: helt ned til av – da lyser bare bassengene (Pool lights), vinduene og en liten rest (world/lighting.js LAMP_AMBIENT_KEEP).
  HALL: [{ label: 'Full', power: 1 }, { label: 'Dim', power: 0.45 }, { label: 'Low', power: 0.18 }, { label: 'Very low', power: 0.06 }, { label: 'Off', power: 0 }],
  POOL: [{ label: 'Off', rgb: [0, 0, 0] }, { label: 'White', rgb: [0.22, 0.24, 0.26] }, { label: 'Turquoise', rgb: [0.02, 0.25, 0.24] }, { label: 'Violet', rgb: [0.13, 0.04, 0.25] }],
  SNOW: [{ label: 'None', density: 0, wind: 0, haze: 0 }, { label: 'Light', density: 0.22, wind: 0.25, haze: 0 },
    { label: 'Heavy', density: 0.55, wind: 0.7, haze: 0.25 }, { label: 'Storm', density: 0.95, wind: 2.8, haze: 0.7 }],
  // Peisen: gløden ut i rommet (blinkegruppen level.fireGroup) og flammene i ovnen (world/stove-fire.js).
  FIRE: [{ label: 'Out', amount: 0 }, { label: 'Embers', amount: 0.35 }, { label: 'Burning', amount: 1 }],
  DEFOG: ['Off', 'On'], // duggfjerneren: med den på, dugger ikke glasset (view3d/pool-fog.js)
  RAIN: RAIN_LEVELS, // varm regndusj/vannkaskade over det store bassenget (kontrollbordets 14. knapp)
});

const next = (list, k) => (k + 1) % list.length;
const label = (x) => x.label ?? x;

export class PoolControls {
  /** @param run view3d/pool-day.js (PoolDayRun); o: kontrollbordet ({ x, z, rot }) */
  constructor(run, o) {
    this.run = run;
    this.state = { waves: 0, jets: 0, flow: 2, hall: 0, pool: 0, snow: 0, time: 0, fire: 0, defog: 0, rain: 0 };
    this.amp = 0; // bølgene nå (m), glir mot valget
    this.nextSplash = 0;
    this.jets = null;
    const s = this.state;
    const cycle = (key, list, title, hint = (x) => x.toLowerCase()) => ({
      title,
      show: () => ({ main: label(list[s[key]]), k: s[key], n: list.length }),
      hint: () => `${title.toLowerCase()}: ${hint(label(list[next(list, s[key])]))}`,
      press: () => {
        const prev = s[key];
        s[key] = next(list, prev);
        if (key === 'waves' && s[key] > prev && this.v.walk.sound) waveChime(this.v.audio); // bølgemaskin-pling når bølgene slås på/opp
        this.v.hud.flash(`${title}: ${label(list[s[key]])}`, 2000);
      },
    });
    this.desk = new ControlDesk(this.v, o, [
      cycle('waves', SWELL.LEVELS, 'Waves'),
      cycle('jets', CONTROLS.JETS, 'Jets'),
      cycle('flow', CONTROLS.FLOW, 'Flow'),
      {
        title: 'Ducks',
        // Bare til å se på: endene kommer av seg selv, én hvert minutt (view3d/pool-keep.js).
        show: () => ({ main: `${this.loop?.ducks.length ?? 0} / ${KINDS.length}`, sub: this._next() ? `next in ${this._next()}` : 'all here', n: 0 }),
        hint: () => 'ducks: when is the next one?',
        press: () => this.v.hud.flash(this._next() ? `They come on their own. The next one in ${this._next()}.` : 'They are all here.', 2500),
      },
      {
        title: 'Boat',
        show: () => ({ main: this.run.boat.active ? 'Steering' : this.loop?.boat ? 'Afloat' : 'Docked', sub: 'toy boat', n: 0 }),
        hint: () => 'boat: take the controls',
        press: () => this.run.boat.take(), // view3d/toy-boat.js
      },
      cycle('hall', CONTROLS.HALL, 'Hall lights'),
      cycle('pool', CONTROLS.POOL, 'Pool lights'),
      cycle('snow', CONTROLS.SNOW, 'Snow'),
      {
        title: 'Time',
        show: () => ({ main: dayClock(this.run.run?.t ?? 0), sub: TIME_SPEEDS[s.time].label, k: s.time, n: TIME_SPEEDS.length }),
        hint: () => `time: ${TIME_SPEEDS[next(TIME_SPEEDS, s.time)].label.toLowerCase()}`,
        press: () => {
          s.time = next(TIME_SPEEDS, s.time);
          this.v.hud.flash(`Time: ${TIME_SPEEDS[s.time].label}`, 2000);
        },
      },
      cycle('fire', CONTROLS.FIRE, 'Fire'),
      cycle('defog', CONTROLS.DEFOG, 'Defogger'),
      { title: 'Race', show: () => this.run.race.show(), hint: () => this.run.race.hint(), press: () => this.run.race.press() }, // view3d/pool-race.js
      {
        title: 'Music',
        show: () => {
          const m = this.v.music;
          const on = Boolean(m?.on);
          return { main: on ? (m.title || 'Auto') : 'Off', sub: on ? 'next mood' : 'hall ambient', k: on ? Math.max(0, m.pos + 1) : 0, n: on ? TRACKS.length + 1 : 0 };
        },
        hint: () => (this.v.music?.on ? 'music: next mood / off' : 'music: turn on'),
        press: () => {
          const m = this.v.music;
          if (!m || !TRACKS.length) return void this.v.hud.flash('Music: quiet hall', 2000);
          if (!m.on) {
            this._musicSteps = 0;
            this.v.toggle('music');
            this.v.hud.flash(`Music: ${m.title}`, 2400);
          } else if ((this._musicSteps = (this._musicSteps ?? 0) + 1) > TRACKS.length) {
            this._musicSteps = 0;
            this.v.toggle('music');
            this.v.hud.flash('Music: Off', 2000);
          } else {
            const name = m.nextTrack();
            this.v.hud.flash(`Music: ${name}`, 2400);
          }
        },
      },
      cycle('rain', CONTROLS.RAIN, 'Rain'),
    ]);
  }

  get v() {
    return this.run.ex.v;
  }

  get loop() {
    return this.run.loop;
  }

  /** Klokkas fart (core/day-arc.js TIME_SPEEDS). */
  get timeSpeed() {
    return TIME_SPEEDS[this.state.time].speed;
  }

  /** Tiden til neste and («0:42»), eller null når alle er her. */
  _next() {
    const next = this.run.keep.next;
    if (next === null) return null;
    const s = Math.ceil(next);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  /** Verdenen som vises (ny når den bygges om): skjermene, boblene, strålene og lampene. */
  attach(world) {
    this.desk.attach(world);
    this.jets?.dispose();
    this.jets = createPoolJets(this.run.run.level.poolDay);
    world.group.add(this.jets.group);
    this.fire?.dispose();
    const level = this.run.run.level;
    this.fire = level.objects.some((o) => o.id === 'fireplace' && o.fire) ? createHearthFire(level) : createStoveFire(level); // peisen eller vedovnen
    world.group.add(this.fire.group);
  }

  detach() {
    this.desk.detach();
    this.jets?.dispose();
    this.jets = null;
    this.fire?.dispose();
    this.fire = null;
  }

  /** Hver ramme: alt bordet styrer. Returnerer det som skyver endene og ringene (til view3d/pool-day.js). */
  update(dt, parts) {
    const v = this.v, s = this.state, loop = this.loop, pd = this.run.run.level.poolDay, w = v.walk.walker;
    this.desk.update();
    this.run.race.update(dt); // andeløpet
    // Bølgene i det store bassenget: vannflaten, endene og den som svømmer.
    this.amp = easeSwell(this.amp, SWELL.LEVELS[s.waves].amp, dt);
    this.wild = easeSwell(this.wild ?? 0, SWELL.LEVELS[s.waves].wild ? 1 : 0, dt * 1.8);
    const amp = this.amp, wild = this.wild, t = v.time, pool = pd.lower;
    parts.world.water?.setSwell(amp, 1, wild);
    const height = (x, z) => amp * edgeFade(x, z, pool) * swellAt(x, z, t, 1, wild);
    loop.lift = amp > 0 ? height : () => 0;
    v.walk.play.poolWave = amp > 0 ? {
      lift: height,
      slope: (x, z) => {
        const k = amp * edgeFade(x, z, pool), [gx, gz] = swellSlope(x, z, t, 1, wild);
        return [gx * k, gz * k];
      },
    } : null;
    loop.drift = [SWELL.MAIN.dir[0] * amp * SWELL.DRIFT, SWELL.MAIN.dir[1] * amp * SWELL.DRIFT];
    const inside = w.x >= pool.x0 && w.x <= pool.x1 + 1 && w.z >= pool.z0 && w.z <= pool.z1 + 1;
    w.waveLift = inside && amp > 0 ? height(w.x, w.z) : 0;
    this.nextSplash -= dt;
    if (amp > 0.05 && this.nextSplash <= 0) {
      this.nextSplash = SWELL.MAIN.length / SWELL.MAIN.speed; // mot kanten, én gang per bølge
      if (v.walk.sound) waveLap(v.audio, amp / SWELL.LEVELS.at(-1).amp); // et mykt skvulp mot kanten (audio/effects.js)
    }
    // Strømmen og båndet.
    loop.flow = CONTROLS.FLOW[s.flow].flow;
    loop.beltSpeed = CONTROLS.FLOW[s.flow].belt;
    // Taklyset (blinkegruppen level.lampGroup) og lyset under vann.
    const group = this.run.run.level.lampGroup;
    v.flicker.pin(group, CONTROLS.HALL[s.hall].power);
    v.flicker.values[group] = CONTROLS.HALL[s.hall].power;
    const glow = CONTROLS.POOL[s.pool].rgb;
    parts.world.water?.setGlow(glow);
    parts.water.setGlow(glow);
    this.jets.setLamps(glow);
    // Peisen brenner ned (core/pool-fire.js): satt fra bordet, eller en kubbe fra vedkurven (addLog). Gløden (flakker litt), flammene og
    // knitringen (audio/placed-sources.js fire: av når ovnen er slukket).
    if (s.fire !== this.flame?.fire) this.flame = setFire(s.fire); // bordet (eller første gang)
    this.flame = burnDown(this.flame, dt);
    s.fire = this.flame.fire;
    const fire = CONTROLS.FIRE[s.fire].amount;
    const flick = fire * (0.82 + 0.1 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 17.9 + 2));
    v.flicker.pin(this.run.run.level.fireGroup, flick);
    v.flicker.values[this.run.run.level.fireGroup] = flick;
    this.fire.update(t, fire);
    const stove = v.walk.level.objects.find((o) => o.fire && (o.id === 'woodstove' || o.id === 'fireplace'));
    if (stove) stove.off = fire === 0;
    // Snøværet.
    for (const m of parts.alpine) setAlpineSnow(m, CONTROLS.SNOW[s.snow], t);
    this._sounds(s, amp);
    // Boblene og strålene.
    const mode = s.jets;
    return this.jets.update(dt, t, { bubbles: mode === 1 || mode === 3, jets: mode === 2 || mode === 3 });
  }

  /**
   * Lydene som hører til et sted (level.soundSpots, gen/pool-day.js): boblene og strålene når de er på, båndet etter farten, vinden etter
   * snøværet, og vannet litt sterkere med bølger og litt svakere om natten.
   */
  _sounds(s, amp) {
    const night = this.run.daylight !== undefined ? 1 - Math.min(1, this.run.daylight) : 0;
    const belt = CONTROLS.FLOW[s.flow].belt;
    for (const spot of this.run.run.level.soundSpots ?? []) {
      if (spot.kind === 'bubbles') spot.off = !(s.jets === 1 || s.jets === 3);
      else if (spot.kind === 'jets') spot.off = !(s.jets === 2 || s.jets === 3);
      else if (spot.kind === 'belt') Object.assign(spot, { off: belt === 0, level: Math.min(1, 0.5 + 0.35 * belt) });
      else if (spot.kind === 'wind') Object.assign(spot, { off: s.snow === 0, level: CONTROLS.SNOW[s.snow].density });
      else if (spot.kind === 'outwind') Object.assign(spot, { off: false, level: 0.35 + CONTROLS.SNOW[s.snow].density * 0.85 });
      else if (spot.kind === 'poolrain') Object.assign(spot, { off: (s.rain ?? 0) === 0, level: CONTROLS.RAIN[s.rain ?? 0]?.sound ?? 0 });
      else if (spot.kind === 'poolwater') spot.level = Math.min(1.3, 0.85 - 0.25 * night + amp * 1.5);
    }
  }

  /** En kubbe på peisen (vedkurven, view3d/pool-rest.js). */
  addLog() {
    const was = this.flame?.fire ?? 0;
    this.flame = addLog(this.flame ?? { fire: 0 });
    this.state.fire = this.flame.fire;
    this.v.hud.flash(was === 2 ? 'Another log on the fire.' : was === 1 ? 'The embers catch again.' : 'The fire is lit.', 2200);
  }

  /** Helningen på bølgene i det store bassenget i (x, z): [gx, gz], eller null når det er flatt (endene og båten vipper etter den). */
  slopeAt(x, z) {
    if (this.amp <= 0) return null;
    const k = this.amp * edgeFade(x, z, this.run.run.level.poolDay.lower);
    const [gx, gz] = swellSlope(x, z, this.v.time, 1, this.wild ?? 0);
    return [gx * k, gz * k];
  }

  prompt() {
    return this.desk.prompt();
  }

  use() {
    return this.desk.use();
  }

  /** Ut av Pool Day: alt av igjen. */
  stop() {
    const v = this.v;
    this.detach();
    v.world?.water?.setSwell(0);
    v.world?.water?.setGlow([0, 0, 0]);
    v.walk.walker.waveLift = 0;
    if (v.walk.play) v.walk.play.poolWave = null;
    v.flicker.pin(this.run.run?.level.lampGroup, null);
    v.flicker.pin(this.run.run?.level.fireGroup, null);
  }
}
