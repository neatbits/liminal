// Leiren i Noclip (core/camp.js): campingsettet ligger foran firkanten i lageret (gen/noclip.js) og må tas med (E) før man kan gå
// gjennom. Etter 20 minutter blir man trøtt – blunk som blir lengre, tyngre skritt – og da kan man slå leir (E) der det er plass
// (view3d/camp-spot.js: omrisset på gulvet, eller hvorfor ikke; uten leiren: sove på gulvet): skjermen blir svart, området bygges på nytt med teltet, lykta og
// luftmadrassen (view3d/zone-replace.js), fyrstikken strykes, lykta suser opp, og så slukkes alle lampene i rommet: bare lykta lyser.
// Ved lykta kan man sitte (og slukke/tenne den) og på madrassen sove (view3d/camp-rest.js); E ved sekken eller teltet pakker leiren.
// Sekken henger på ryggen til kroppen (view3d/player-body.js, walker.pack) når man bærer den. Leiren man lar stå, blir stående (også
// når man fortsetter turen senere).
// F8: feilsøking – trøtt med en gang (og videre: helt utslitt, uthvilt).
import { CAMP, fatigue, readCamp, freshCamp, campFlicker, lanternFlicker, nextBlink } from '../core/camp.js';
import { campLevel, packedLevel } from '../gen/camp-site.js';
import { loadRuns, saveRuns } from '../core/storage.js';
import { replaceZone } from './zone-replace.js';
import { objectsReady } from './objects-ready.js';
import { waitWhileWalking } from './walk-session.js';
import { posed } from './pose-cache.js';
import { createLanternGlow } from '../world/lantern-glow.js';
import { campSound } from '../audio/camp-sounds.js';
import { CampEyes } from './camp-eyes.js';
import { CampRest } from './camp-rest.js';
import { CampSpot } from './camp-spot.js';
import { setClockOffset } from '../world/live-clocks.js';

const LINES = {
  kit: 'A camping kit: a tent, a gas lantern and an air mattress. Better take it with you.',
  noKit: 'The camping kit is in the way. Take it with you (E).',
  resumed: 'You still have the camping kit from the store.',
  heavy: 'Your eyes feel heavy.',
  tired: 'You are tired. Find some open floor and make camp (E).',
  worn: 'You can barely keep your eyes open. Make camp.',
  left: (n) => `Your camp is still back on Level ${n}.`,
  away: (n) => `Your camp is back on Level ${n}. Go back for it, or sleep on the floor (E).`,
  packed: 'You pack up the camp.',
};
const WORN_AGAIN = 150; // s mellom påminnelsene når man er helt utslitt
const EASE = { OFF: 3, ON: 1.2, FLAME: 3 }; // per sekund: lampene går fort av, kommer roligere på; lykta suser opp
const LAMP_DELAY = 1.1; // s fra lykta tennes til lampene i rommet slukkes

export class NoclipCamp {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.state = freshCamp();
    this.test = false;
    this.lamps = 1; // lampene i rommet rundt lykta nå (0…1)
    this.flame = 0; // lykta nå (0…1)
    this.to = { lamps: 1, flame: 0 };
    this.lampsAt = null; // { to, t }: lampene i rommet om litt (etter at lykta er tent eller slukket)
    this.fire = null; // { world, fx, o } – gløden i lykta i verdenen leiren står i
    this.rest = new CampRest(this);
    this.spot = new CampSpot(this); // hvor leiren kan stå, og hintet når man er trøtt
    this.eyes = null;
    this._onKey = (e) => this._key(e);
  }

  get v() {
    return this.noclip.ex.v;
  }

  get has() {
    return this.state.has;
  }

  /** Turen begynner: en ny tur fra butikken (sekken ligger der), en man fortsetter (det som var), eller en testtur (sekken med). */
  start({ resume = null, test = false } = {}) {
    this.test = test;
    this.state = resume ? readCamp(loadRuns().noclip?.camp) : freshCamp();
    if (resume && !test && !this.state.has) setTimeout(() => this.noclip.run && this.v.hud.flash(LINES.resumed, 5000), 9000);
    if (resume || test) this.state.has = true;
    this.stage = fatigue(this.state.awake).stage;
    this.blinkIn = nextBlink(fatigue(this.state.awake), Math.random());
    this.wornIn = WORN_AGAIN;
    this.zone = null;
    this.eyes ??= new CampEyes(this.v.hud);
    this.noclip.zones.campFor = (i) => (this.state.site?.zone === i ? this.state.site : null);
    setClockOffset(this.state.clockMs ?? 0);
    [this.lamps, this.flame, this.to] = [CAMP.LOW, 1, { lamps: CAMP.LOW, flame: 1 }]; // en leir som står ute, er tent
    window.addEventListener('keydown', this._onKey);
  }

  stop() {
    this.save();
    window.removeEventListener('keydown', this._onKey);
    this.rest.stop();
    this.eyes?.reset();
    this.fire?.fx.dispose();
    this.fire = null;
    this.spot.dispose();
    this.v.walk.walker.weary = 1;
    this.v.walk.walker.pack = false;
    setClockOffset(0);
  }

  /** Lagres med turen (view3d/noclip.js _save) og når noe skjer i leiren. Testturer lagrer ingenting. */
  save() {
    if (this.test || !this.noclip.run) return;
    const runs = loadRuns(), { camp, ...noclip } = runs.noclip ?? {}; // leiren hører til turen man kan fortsette
    if (noclip.resume || camp) saveRuns({ ...runs, noclip: noclip.resume ? { ...noclip, camp: this.state } : noclip });
  }

  /** Kan man gå gjennom firkanten i butikken? Ikke uten sekken (den ligger foran). */
  mayLeave() {
    if (this.has) return true;
    this.v.hud.flash(LINES.noKit, 3500);
    return false;
  }

  /** Den som faktisk lyser: kanalene i verdenen med leiren (world/build.js flickerOverride). */
  _flicker(values) {
    return campFlicker(values, { lamps: this.lamps, fire: lanternFlicker(this.v.time, this.flame) * 1.45 });
  }

  update(dt) {
    const v = this.v, zones = this.noclip.zones;
    const live = zones.active && !v.walk.paused && !this.busy;
    if (live && !this.rest.asleep) this._tire(dt);
    this.eyes?.update(v.walk.paused ? 0 : dt);
    if (this.lampsAt && (this.lampsAt.t -= dt) <= 0) [this.to.lamps, this.lampsAt] = [this.lampsAt.to, null];
    this.lamps += (this.to.lamps - this.lamps) * Math.min(1, dt * (this.to.lamps > this.lamps ? EASE.ON : EASE.OFF));
    this.flame += (this.to.flame - this.flame) * Math.min(1, dt * EASE.FLAME);
    v.walk.walker.pack = this.has && !this.state.site; // sekken på ryggen (view3d/player-body.js)
    this._worlds(dt);
    this.rest.update(dt);
    this.spot.update(dt);
    if (zones.active && this.zone !== zones.c) this._moved(zones.c);
  }

  /** Trøttheten: tiden går, blunkene kommer oftere, og hintene når man går over i neste trinn. */
  _tire(dt) {
    const s = this.state, v = this.v;
    s.awake += dt * (this.rest.seat ? 0.4 : 1); // ved lykta går det saktere
    const f = fatigue(s.awake);
    v.walk.walker.weary = this.rest.seat ? 1 : f.speed;
    if (f.stage !== this.stage) {
      const deeper = ['fresh', 'heavy', 'tired', 'worn'].indexOf(f.stage) > ['fresh', 'heavy', 'tired', 'worn'].indexOf(this.stage);
      this.stage = f.stage;
      this.blinkIn = Math.min(this.blinkIn, nextBlink(f, Math.random()));
      if (deeper && f.stage !== 'fresh') {
        if (v.walk.sound) campSound(v.audio, 'sigh', f.stage === 'heavy' ? 0.3 : 0.45);
        v.hud.flash(this._tiredLine(f.stage), 6000, { big: f.stage === 'tired' });
      }
    }
    if (f.stage === 'worn' && (this.wornIn -= dt) <= 0) {
      this.wornIn = WORN_AGAIN;
      v.hud.flash(this._tiredLine('worn'), 5000);
    }
    if ((this.blinkIn -= dt) <= 0 && !this.rest.seat) {
      this.eyes.blink(f.shut);
      this.blinkIn = nextBlink(f, Math.random());
    }
  }

  _tiredLine(stage) {
    const site = this.state.site;
    if (stage !== 'heavy' && site && site.zone !== this.noclip.zones.c) return LINES.away(site.zone + 1);
    return LINES[stage];
  }

  /** Over en skjøt: lot man leiren stå, får man vite det (én gang per gang man går fra den). */
  _moved(c) {
    const site = this.state.site;
    if (site && this.zone === site.zone && c !== site.zone) this.v.hud.flash(LINES.left(site.zone + 1), 4500);
    this.zone = c;
    this.spot.reset();
    if (this.state.sky) this.applySky(this.state.sky);
  }

  /** Setter døgn-tidspunktet (day/golden/dusk/night) på aktiv verden og oppdaterer himmel, tåke og solstråler. */
  applySky(sky) {
    const zone = this.noclip.zones.zone;
    if (!zone?.world) return;
    zone.level.sky = sky;
    zone.world.setTime?.(sky, 1);
    this.v._applyLook();
  }

  /** Verdenene med leir: slukker alle lamper rundt teltet så kun lykta lyser, og oppdaterer gløden. */
  _worlds(dt) {
    const zones = this.noclip.zones;
    const site = this.state.site;
    const zone = site && zones.active ? zones.list[site.zone] : null;
    const world = zone?.level.camp ? zone.world : null;
    if (this.fire && this.fire.world !== world) {
      this.fire.fx.dispose();
      this.fire = null;
    }
    if (!world) return;
    world.flickerOverride ??= (values) => this._flicker(values);
    if (!this.fire) {
      const o = zone.level.objects.find((q) => q.camp && q.id === 'camplight');
      const p = posed(zone.level, o);
      this.fire = { world, fx: createLanternGlow(p.x, p.y, p.z), o };
      world.group.add(this.fire.fx.group);
    }
    this.fire.fx.update(this.v.time, lanternFlicker(this.v.time, this.flame));
    this.fire.o.off = this.flame < 0.05; // suset (audio/placed-sources.js)
    this.fire.o.level = this.flame;
  }

  /** Sekken i butikken, når man står nær nok til å ta den: gjenstanden, eller null. */
  _kit() {
    if (this.has || this.noclip.zones.active) return null;
    const w = this.v.walk.walker;
    const o = this.v.walk.level?.objects.find((q) => q.id === CAMP.KIT && !q.camp);
    return o && Math.hypot(o.x + 0.5 - w.x, o.z + 0.5 - w.z) <= 1.7 ? o : null;
  }

  prompt() {
    const e = this.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    if (this._kit()) return `${e} take the camping kit`;
    return this.rest.prompt(e);
  }

  /** Det man kan gjøre der man står, når ingenting annet er nær: slå leir (eller hvorfor ikke), eller sove på gulvet. */
  lastPrompt() {
    return this.spot.prompt();
  }

  use() {
    const kit = this._kit();
    if (kit) return this._take(kit), true;
    return this.rest.use();
  }

  lastUse() {
    return this.spot.use();
  }

  /** E ved sekken i butikken: den er din (og borte fra gulvet). */
  _take(o) {
    const v = this.v;
    this.state.has = true;
    const gone = (q) => q !== o && !(q.id === CAMP.KIT && q.x === o.x && q.z === o.z);
    const store = this.noclip.run?.store;
    if (store) store.objects = store.objects.filter(gone);
    v.walk.level.objects = v.walk.level.objects.filter(gone);
    for (const item of v.world?.objects?.items ?? []) if (item?.userData.object?.id === CAMP.KIT) item.visible = false;
    if (v.walk.sound) campSound(v.audio, 'pack', 0.35);
    v.hud.flash(LINES.kit, 6000);
    this.save();
  }

  /** Slå leir i site: svart, området bygges på nytt med leiren, og så tennes lykta og lampene i rommet slukkes. */
  pitch(site) {
    const zones = this.noclip.zones;
    this._rebuild(campLevel(zones.zone.level, site), 'Making camp …', () => {
      this.state.site = { zone: zones.c, x: site.x, z: site.z, rot: site.rot };
      [this.lamps, this.flame, this.to] = [1, 0, { lamps: 1, flame: 0 }];
    }, () => {
      this.light(true);
      this.v.hud.flash('The lantern is lit. Sit by it, or lie down on the mattress and sleep.', 5000);
    });
  }

  /** Pakk leiren: svart, og området bygges på nytt uten den. */
  pack() {
    const zones = this.noclip.zones;
    this.rest.stand();
    this._rebuild(packedLevel(zones.zone.level), 'Packing up …', () => {
      this.state.site = null;
      [this.to, this.lampsAt] = [{ lamps: 1, flame: 0 }, null];
      [this.lamps, this.flame] = [1, 0];
    }, () => {
      this.v.hud.flash(LINES.packed, 4500);
    }, 'pack');
  }

  /** Tenn (fyrstikken, lykta suser opp, og et øyeblikk etter slukkes lampene i rommet) eller slukk lykta (lampene kommer tilbake). */
  light(on) {
    if (on && this.v.walk.sound) campSound(this.v.audio, 'match', 0.5);
    this.to.flame = on ? 1 : 0;
    this.lampsAt = { to: on ? CAMP.LOW : 1, t: on ? LAMP_DELAY : 0.5 };
  }

  /** Felles for å slå og pakke leiren: svart, bygg på nytt (before), vent på gjenstandene, lys igjen (after). */
  async _rebuild(level, text, before, after, sound = null) {
    const ex = this.noclip.ex, v = this.v;
    if (ex.busy || this.busy) return;
    const transition = {};
    ex._transition = transition;
    const current = () => ex._transition === transition;
    ex.busy = this.busy = true;
    v.hud.fade(true);
    if (sound && v.walk.sound) campSound(v.audio, sound, 0.45);
    try {
      if (!(await waitWhileWalking(v, 700, current))) return;
      before();
      this.fire?.fx.dispose();
      this.fire = null;
      replaceZone(this.noclip.zones, level);
      this.save();
      await objectsReady(v, text);
      if (!current()) return;
      await waitWhileWalking(v, 250, current);
    } finally {
      this.busy = false;
      if (current()) {
        ex._cancelTransition();
        after();
      }
    }
  }

  /** T: slå leir frivillig når man vil (selv uthvilt). F8: feilsøking for trøtthet. */
  _key(e) {
    if (!this.noclip.run || this.v.walk.paused || e.target?.tagName === 'INPUT') return;
    if (e.code === 'KeyT' && !e.ctrlKey && !e.metaKey) return void this.spot.toggle();
    if (e.code !== 'F8') return;
    e.preventDefault();
    const s = this.state;
    s.has = true;
    const next = { fresh: 1, heavy: 1, tired: CAMP.WORN, worn: 0 }[this.stage];
    s.awake = next * CAMP.TIRED + 1;
    this.v.hud.flash(`Debug: ${fatigue(s.awake).stage} (${Math.round(s.awake / 60)} min awake)`, 2500);
  }
}
