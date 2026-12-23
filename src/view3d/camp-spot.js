// Hvor leiren kan stå (view3d/noclip-camp.js): når man er trøtt og har leiren med seg, står det alltid noe nederst på skjermen –
// «E – make camp here» med omrisset på gulvet der den kommer (view3d/camp-ghost.js), eller hvorfor det ikke går her (for trangt, for
// lavt, for mye i veien …, gen/camp-site.js campSearch). Står leiren igjen et annet sted, kan man legge seg rett på gulvet (E).
import { campSearch, facingOf } from '../gen/camp-site.js';
import { SEAM } from '../gen/zones.js';
import { TILE } from '../core/level.js';
import { CampGhost } from './camp-ghost.js';

/** Hvorfor leiren ikke får plass (gen/camp-site.js WHY): kort på skjermen, og litt mer når man trykker E likevel. */
const WHY_LINE = {
  space: 'Too cramped to make camp here – find open floor',
  edge: 'Too close to the way on – make camp further in',
  uneven: 'The floor is too uneven here to make camp',
  low: 'The ceiling is too low here for the tent',
  things: 'Too much in the way here to make camp',
  reach: 'The camp would block the way here – find open floor',
  cuts: 'The camp would block the way here – find open floor',
  place: 'You cannot make camp on this level',
};
const NEEDS = 'The camp needs about 3 × 5 m of clear, flat floor.';
const TIRED = ['tired', 'worn'];

export class CampSpot {
  /** @param camp view3d/noclip-camp.js (NoclipCamp) */
  constructor(camp) {
    this.camp = camp;
    this.found = { key: '', site: null, why: null };
    this.ghost = null;
    this.armed = false; // spilleren trykket T for å slå leir frivillig (selv når uthvilt)
  }

  get v() {
    return this.camp.v;
  }

  toggle() {
    const camp = this.camp, s = camp.state;
    if (!camp.noclip.zones.active || camp.busy || camp.rest.seat) return;
    if (!s.has) return void this.v.hud.flash('You do not have the camping kit.', 3000);
    if (s.site) return void this.v.hud.flash(`Your camp is already pitched on Level ${s.site.zone + 1}.`, 3500);
    this.armed = !this.armed;
    this.found.key = '';
    if (!this.armed) this.ghost?.hide();
  }

  reset() {
    this.found.key = '';
    this.armed = false;
  }

  /** Nivået man står i, når man er trøtt nok (obligatorisk etter 20 min) eller har aktivert teltet med T. */
  _level() {
    const camp = this.camp, zones = camp.noclip.zones;
    if (!zones.active || camp.busy || camp.rest.seat) return null;
    if (!TIRED.includes(camp.stage) && !this.armed) return null;
    return zones.zone?.level ?? null;
  }

  /** Har man leiren med seg: { site, why } for plassen nær en (bufret per rute og retning), ellers null. */
  search() {
    const camp = this.camp, s = camp.state, level = this._level();
    if (!level || !s.has || s.site || level.sea || this.v.walk.plane?.active) return null; // ikke på havet eller i flyet
    if (level.followLights || level.endDoor) return { site: null, why: 'place' };
    const w = this.v.walk.walker, zones = camp.noclip.zones;
    const key = `${zones.c}:${Math.floor(w.x)},${Math.floor(w.z)}:${facingOf(w.yaw)}`;
    if (key !== this.found.key) {
      const { site, why } = campSearch(level, w.x, w.z, w.yaw, [SEAM.S + 1, level.w - SEAM.S - 2]);
      this.found = { key, site, why };
    }
    return this.found;
  }

  /** Kan man legge seg på gulvet her: trøtt, uten leiren i nærheten (den står på et annet nivå, eller ikke lov å slå leir her)? */
  _floor() {
    const camp = this.camp, s = camp.state, level = this._level();
    if (!level || level.sea || this.v.walk.plane?.active) return false;
    const away = s.site && s.site.zone !== camp.noclip.zones.c, banned = s.has && !s.site && (level.followLights || level.endDoor);
    const w = this.v.walk.walker;
    return Boolean((away || banned) && !w.down && level.tiles[Math.floor(w.z) * level.w + Math.floor(w.x)] === TILE.FLOOR);
  }

  /** Teksten nederst når ingenting annet er nær: hva E gjør, eller hvorfor man ikke kan slå leir her. */
  prompt() {
    const e = this.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    if (this._floor()) return `${e} lie down on the floor and sleep`;
    const found = this.search();
    if (found?.site) return this.armed && !TIRED.includes(this.camp.stage) ? `${e} make camp here (T to cancel)` : `${e} make camp here`;
    if (found) return WHY_LINE[found.why];
    const s = this.camp.state;
    if (this._level() && s.site?.zone === this.camp.noclip.zones.c) return 'Tired – lie down on the mattress at your camp';
    return null;
  }

  use() {
    if (this._floor()) return this.camp.rest.floor(), true;
    const found = this.search();
    if (found?.site) return (this.armed = false), this.camp.pitch(found.site), true;
    if (!found) return false;
    this.v.hud.flash(`${WHY_LINE[found.why]}. ${found.why === 'place' ? 'Sleep on the floor instead (E).' : NEEDS}`, 4500);
    return true;
  }

  /** Hver ramme: omrisset der leiren kommer, når man kan slå den. */
  update(dt) {
    const found = this.search(), zone = this.camp.noclip.zones.zone;
    if (!found?.site) return this.ghost?.hide();
    this.ghost ??= new CampGhost();
    this.ghost.show(found.site, zone.level, zone.world?.group, dt);
  }

  dispose() {
    this.ghost?.dispose();
    this.ghost = null;
  }
}
