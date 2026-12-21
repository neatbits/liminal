// Øyelokkene når man er trøtt eller sovner (view3d/noclip-camp.js, camp-rest.js): to mørke flater som glir inn fra toppen og bunnen
// med myk kant. blink(): et blunk (lukkes fort, holdes litt, åpnes langsomt); hold(k): lukket så mye (0 åpent – 1 lukket).
const EDGE = 'linear-gradient(to bottom, #000 0%, #000 82%, rgba(0,0,0,0.65) 92%, rgba(0,0,0,0) 100%)';

export class CampEyes {
  constructor(hud) {
    this.lids = ['top', 'bottom'].map((side) => {
      const lid = document.createElement('div');
      Object.assign(lid.style, {
        position: 'absolute', left: '0', right: '0', height: '0', pointerEvents: 'none', zIndex: '6',
        [side]: '0', background: EDGE, transform: side === 'bottom' ? 'scaleY(-1)' : '', transformOrigin: 'center',
      });
      hud.root.appendChild(lid);
      return lid;
    });
    this.k = 0; // hvor lukket de er nå
    this.held = 0; // det de holdes lukket til (sovne, våkne)
    this.blinkT = -1; // tiden i blunket, −1: ikke noe blunk
    this.shut = 0.4;
  }

  /** Et blunk som holdes lukket shut sekunder. */
  blink(shut = 0.4) {
    this.blinkT = 0;
    this.shut = shut;
  }

  hold(k) {
    this.held = Math.max(0, Math.min(1, k));
  }

  update(dt) {
    let b = 0;
    if (this.blinkT >= 0) {
      const t = (this.blinkT += dt);
      const [close, open] = [0.12, 0.35];
      b = t < close ? t / close : t < close + this.shut ? 1 : 1 - (t - close - this.shut) / open;
      if (t > close + this.shut + open) this.blinkT = -1;
    }
    this.k = Math.max(this.held, Math.max(0, Math.min(1, b)));
    const h = `${(this.k * 54).toFixed(2)}vh`; // litt over halvparten hver, så kantene møtes helt
    for (const lid of this.lids) lid.style.height = h;
  }

  reset() {
    this.held = this.k = 0;
    this.blinkT = -1;
    for (const lid of this.lids) lid.style.height = '0';
  }
}
