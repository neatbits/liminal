// Krittet i Noclip: krittbiten ligger på gulvet ved firkanten i lageret (gen/noclip.js), og med den kan man tegne (R, view3d/chalk-marks.js).
// Det man tegner, lagres per nivå (core/chalk-trail.js, i liminal.chalk.v1) og henger der igjen neste tur, bleknet – og av og til har
// noen svart under en gammel tegning. En tur man fortsetter, beholder krittet og tegningene sine; testturer lagrer ingenting.
import { loadChalk, saveChalk } from '../core/storage.js';
import { readTrail, startRun, addStroke, strokesFor, replyFor } from '../core/chalk-trail.js';

export const CHALK_STICK = {
  ID: 'chalkstick',
  REACH: 1.6, // m: så nær man må stå for å ta den (E)
  HINT: 'A stick of chalk. Hold R to draw on the walls.',
};

export class NoclipChalk {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.trail = null;
    this.test = false;
    this.restored = new WeakSet(); // verdenene tegningene er tegnet inn i (et område som bygges på nytt, får dem igjen)
  }

  get v() {
    return this.noclip.ex.v;
  }

  /** Turen begynner (resume: en tur man fortsetter; test: en testtur, som har kritt men ikke lagrer). */
  start({ resume = null, test = false } = {}) {
    this.test = test;
    const stored = readTrail(loadChalk());
    this.trail = test ? { ...stored, has: true } : startRun(stored, Date.now(), Boolean(resume));
    if (resume && !stored.run) this.trail = { ...this.trail, run: Date.now(), has: true }; // en tur fra før krittet fantes
    this.restored = new WeakSet();
    this._save();
    const chalk = this.v.walk.chalk;
    chalk.allowed = () => !this.noclip.active || Boolean(this.trail?.has);
    chalk.onStroke = (records) => this._stroke(records);
  }

  /** Ut av Noclip: krittet er fritt igjen (de andre modusene har det alltid). */
  stop() {
    const chalk = this.v.walk.chalk;
    chalk.end();
    chalk.allowed = () => true;
    chalk.onStroke = null;
    this.trail = null;
  }

  _save() {
    if (!this.test && this.trail) saveChalk(this.trail);
  }

  /** Et ferdig strøk (per tavle): lagres på nivået man er i. */
  _stroke(records) {
    const zones = this.noclip.zones;
    if (!zones.active || !this.trail || this.test) return;
    const depth = zones.c + 1;
    for (const r of records) this.trail = addStroke(this.trail, depth, r);
    this._save();
  }

  /** Hver ramme: tegningene fra før inn i bygde områder (også naboer før man krysser skjøten, så ingenting lages i overgangen). */
  update() {
    const zones = this.noclip.zones;
    if (!this.trail || !zones.active) return;
    for (let i = 0; i < zones.list.length; i++) {
      const zone = zones.list[i];
      if (!zone?.world || this.restored.has(zone.world)) continue;
      this.restored.add(zone.world);
      const depth = i + 1;
      this.v.walk.chalk.restore(zone.world, zone.level, strokesFor(this.trail, depth), replyFor(this.trail, depth));
      if (zone.level.ellisMark) this.v.walk.chalk.drawMark(zone.world, zone.level, zone.level.ellisMark);
    }
  }

  /** Krittbiten i butikken, om den ligger der og man står nær nok: gjenstanden, eller null. */
  _stick() {
    if (!this.trail || this.trail.has || this.noclip.zones.active) return null;
    const w = this.v.walk.walker;
    const o = this.v.walk.level?.objects.find((q) => q.id === CHALK_STICK.ID);
    return o && Math.hypot(o.x + 0.5 - w.x, o.z + 0.5 - w.z) <= CHALK_STICK.REACH ? o : null;
  }

  prompt() {
    return this._stick() ? `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} take the chalk` : null;
  }

  /** E ved krittbiten: den er din (og borte fra gulvet). */
  use() {
    const o = this._stick();
    if (!o) return false;
    this.trail = { ...this.trail, has: true };
    this._save();
    const gone = (q) => !(q.id === CHALK_STICK.ID && q.x === o.x && q.z === o.z);
    const store = this.noclip.run?.store;
    if (store) store.objects = store.objects.filter(gone);
    this.v.walk.level.objects = this.v.walk.level.objects.filter(gone);
    for (const item of this.v.world?.objects?.items ?? []) {
      const q = item?.userData.object;
      if (q?.id === CHALK_STICK.ID) item.visible = false;
    }
    this.v.hud.flash(CHALK_STICK.HINT, 6000);
    return true;
  }
}
