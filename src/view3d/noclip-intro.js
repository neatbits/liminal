// Første tur i Noclip (gen/noclip-intro.js) i gåmodus: hintene i butikken som korte meldinger, ett om gangen, mens man gjør det
// de sier. Når de er ferdige (eller man går gjennom firkanten), lagres det, så de bare kommer første gang.
import { stepIntro, introText, INTRO } from '../gen/noclip-intro.js';
import { loadRuns, saveRuns } from '../core/storage.js';

export class NoclipIntro {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.state = null; // { index, elapsed }, eller null: ingen introduksjon nå
  }

  /** Ved starten av en ny tur i butikken: bare om den aldri er vist før. */
  begin() {
    if (loadRuns().noclip?.intro) return false;
    const w = this.noclip.ex.v.walk.walker;
    this.state = { index: 0, elapsed: 0 };
    this.facts = { walked: 0, turned: 0, flash: false, used: false };
    this.from = { distance: w.distance, yaw: w.yaw };
    this._onKey = (e) => { if (e.code === 'KeyE') this.used(); };
    window.addEventListener('keydown', this._onKey);
    this._show();
    return true;
  }

  get active() {
    return this.state !== null;
  }

  /** E ble brukt (dør eller brev). */
  used() {
    if (this.facts) this.facts.used = true;
  }

  update(dt) {
    if (!this.state) return;
    const v = this.noclip.ex.v;
    const w = v.walk.walker;
    this.facts.walked = w.distance - this.from.distance;
    this.facts.turned = Math.max(this.facts.turned, Math.abs(w.yaw - this.from.yaw));
    this.facts.flash ||= !!v.walk.flashlight?.on;
    const before = this.state.index;
    this.state = stepIntro(this.state, dt, this.facts);
    if (this.state.index === before) return;
    if (this.state.index >= INTRO.length) this.finish();
    else this._show();
  }

  _show() {
    const v = this.noclip.ex.v;
    const last = this.state.index === INTRO.length - 1;
    v.hud.flash(introText(this.state.index, v.walk.session.touch), last ? INTRO[INTRO.length - 1].max * 1000 : 60000, { big: true });
  }

  /** Ferdig – eller gjennom firkanten midt i: lagres, så den ikke kommer igjen. */
  finish() {
    if (!this.state) return;
    const early = this.state.index < INTRO.length - 1;
    this.stop();
    if (early) this.noclip.ex.v.hud.message.hidden = true; // hintet som stod, gjelder ikke lenger
    const runs = loadRuns();
    saveRuns({ ...runs, noclip: { ...(runs.noclip ?? {}), intro: true } });
  }

  /** Ut av modusen før den var ferdig: ikke lagret, så den kommer neste gang. */
  stop() {
    if (this._onKey) window.removeEventListener('keydown', this._onKey);
    this._onKey = null;
    this.state = null;
  }
}
