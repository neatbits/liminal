// Eksponeringen, tåketettheten, fargebehandlingen og bloomen (view3d/look.js) gjelder hele bildet. Krysser man en skjøt i Noclip,
// bytter temaet dem – før i ett bilde, så alt blinket. Mens `easing` er på (view3d/zones.js _cross), glir de over i stedet;
// alt annet (og ellers alltid) settes med en gang.
import { NEUTRAL } from '../core/grades.js';
import { applyLookDeltas } from '../core/look-deltas.js';
import { AutoExposure } from './auto-exposure.js';

const TAU = 0.45; // s: tidskonstanten – nesten fremme etter tre ganger så lang tid

const mix = (a, b, k) => a + (b - a) * k;
const copy = (look) => ({ ...look, grade: { ...look.grade, lift: [...look.grade.lift], gain: [...look.grade.gain] } });

export class LookEase {
  constructor(viewer) {
    this.v = viewer;
    this.easing = false;
    this.cur = null;
    this.target = null;
    this.override = null;
    this.sceneOverride = null; // lokal nivå-overstyring (f.eks. atmosfærekonsollen på nivå 12) – rører aldri settings.visualLook
    this.autoExp = new AutoExposure();
  }

  /** Live delta-overstyring fra LookTuner (F8): null = nøytral. */
  setOverride(deltas) {
    this.override = deltas;
    if (this.cur) this._apply();
  }

  /** Midlertidig lokal overstyring for gjeldende nivå (f.eks. nivå 12-konsollen): null = av. */
  setSceneOverride(deltas) {
    this.sceneOverride = deltas;
    if (this.cur) this._apply();
  }

  /** Nytt utseende: { exposure, fog (tetthet), bloom, grade, … } – resten som postfx.setLook tar. Glir bare om easing er på. */
  set(look) {
    const ease = this.easing && this.cur;
    this.target = copy({ ...look, grade: look.grade ?? NEUTRAL });
    if (ease) {
      // Det som ikke glir (korn, vignett, VHS …), byttes med en gang.
      this.cur = { ...this.target, exposure: this.cur.exposure, fog: this.cur.fog, bloom: this.cur.bloom, grade: this.cur.grade };
      this.moving = true;
    } else {
      this.cur = copy(this.target);
      this.moving = false;
    }
    this._apply();
  }

  update(dt) {
    const gain = this.autoExp.update(dt, this.v.camera, this.v.world, this.v.mode === 'walk');
    if (this.moving && dt > 0) {
      const k = 1 - Math.exp(-dt / TAU);
      const { cur, target } = this;
      cur.exposure = mix(cur.exposure, target.exposure, k);
      cur.bloom = mix(cur.bloom, target.bloom, k);
      cur.fog = mix(cur.fog, target.fog, k);
      const g = cur.grade, t = target.grade;
      for (let i = 0; i < 3; i++) {
        g.lift[i] = mix(g.lift[i], t.lift[i], k);
        g.gain[i] = mix(g.gain[i], t.gain[i], k);
      }
      g.sat = mix(g.sat, t.sat, k);
      g.contrast = mix(g.contrast, t.contrast, k);
      if (Math.abs(cur.exposure - target.exposure) < 1e-3 && Math.abs(cur.fog - target.fog) < 1e-5 && Math.abs(g.sat - t.sat) < 1e-3) {
        this.cur = copy(target);
        this.moving = false;
      }
      this._apply(gain);
    } else if (this.cur && this.autoExp.enabled) {
      const shown = applyLookDeltas(applyLookDeltas(this.cur, this.override), this.sceneOverride);
      this.v.renderer.toneMappingExposure = shown.exposure * gain;
    }
  }

  _apply(gain = this.autoExp.gain) {
    const shown = applyLookDeltas(applyLookDeltas(this.cur, this.override), this.sceneOverride);
    this.v.renderer.toneMappingExposure = shown.exposure * gain;
    this.v.scene.fog.density = shown.fog;
    this.v.postfx.setLook(shown);
  }
}
