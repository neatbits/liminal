// Følgelyset som trekker pusten (Noclip 19, brev 19: «When I stop, the one behind me flickers, like it's catching its breath»):
// når man har stått stille en stund, blafrer lysbåndet bak en (motsatt veien man sist gikk langs x) opp fra mørket i noen ujevne
// pust og legger seg igjen. Én gang per stopp; går man videre, slutter det med en gang. view3d/noclip-sense.js bruker det på
// nivåer med level.lightsBreathe (i tillegg til level.followLights). Ren logikk.

export const BREATH = {
  STILL: 1.4, // s stille før det begynner
  LENGTH: 2.8, // s pusten varer
  MOVE: 0.35, // m/s: raskere enn dette er å gå
  LOW: 0.04, // lysbåndet bak, slukket (som i noclip-sense)
  HIGH: 0.62, // det sterkeste pustet
};

/** Lysstyrken t s inn i pusten: stiger og synker (sinusbue) med ujevne blaff oppå, aldri under LOW. */
export function breathLevel(t) {
  if (t <= 0 || t >= BREATH.LENGTH) return BREATH.LOW;
  const env = Math.sin(Math.PI * t / BREATH.LENGTH);
  const pulse = 0.55 + 0.45 * Math.sin(t * 11 + Math.sin(t * 4.3) * 2);
  return BREATH.LOW + (BREATH.HIGH - BREATH.LOW) * env * pulse;
}

export class FollowBreath {
  constructor() {
    this.reset();
  }

  reset() {
    this.last = null; // [x, z]
    this.dir = 0; // -1/1: veien man sist gikk langs x
    this.still = 0;
    this.t = -1; // tiden inn i pusten, -1 = ingen
    this.band = -1;
    this.done = false; // pustet allerede i dette stoppet
  }

  /**
   * Én ramme: dt s, gåeren i (x, z), bandOf(x) = lysbåndet i x, bands = antall bånd. Gir { band, value } mens båndet bak
   * puster, ellers null.
   */
  step(dt, x, z, bandOf, bands) {
    if (!this.last) this.last = [x, z];
    const dx = x - this.last[0];
    const moved = Math.hypot(dx, z - this.last[1]);
    this.last = [x, z];
    if (dt > 0 && moved > BREATH.MOVE * dt) {
      if (Math.abs(dx) > 1e-4) this.dir = Math.sign(dx);
      this.still = 0;
      this.done = false;
      this.t = -1;
      return null;
    }
    this.still += dt;
    if (this.t < 0 && !this.done && this.dir && this.still >= BREATH.STILL) {
      this.done = true;
      const band = bandOf(x) - this.dir;
      if (band >= 0 && band < bands) {
        this.band = band;
        this.t = 0;
      }
    }
    if (this.t < 0) return null;
    this.t += dt;
    if (this.t >= BREATH.LENGTH) {
      this.t = -1;
      return null;
    }
    return { band: this.band, value: breathLevel(this.t) };
  }
}
