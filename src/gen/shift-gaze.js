// Blikket i Night Shift (view3d/shift-run.js): skyggen tåler ikke å bli sett på lenge. Så lenge man ser den – på kameraet eller
// gjennom glasset – bygger det seg opp forstyrrelse (strain 0–1) på stare sekunder (gen/shift-ai.js NIGHTS). Da drar den mens man
// ser på (Stalker.leave, view3d/shift-drift.js; cancel), eller – har den ingen steder å dra – faller bildet ut (eller lyset i hallen
// går) i DROP sekunder, og i det øyeblikket er den usett. Ser man bort, roer det seg igjen. Man kan holde den, men ikke for alltid. Ren logikk.

export const GAZE = {
  DROP: 1.6, // s uten bilde (eller lys)
  AFTER: 0.35, // forstyrrelsen som er igjen etter et utfall: neste kommer fortere
  CALM: 0.5, // andel av stare det tar å roe seg helt når man ser bort
};

export class Gaze {
  /** @param stare s man kan se på den før det første utfallet */
  constructor(stare) {
    this.stare = stare;
    this.strain = 0;
    this.out = 0; // s igjen av utfallet
  }

  /** Utfall nå: punktet den står på, regnes som usett. */
  get dropped() {
    return this.out > 0;
  }

  /** Den dro i stedet (Stalker.leave): ikke noe utfall. */
  cancel() {
    this.out = 0;
  }

  /** Hver ramme: on = man ser den. Returnerer true i bildet et utfall begynner. */
  update(dt, on) {
    if (this.out > 0) {
      this.out = Math.max(0, this.out - dt);
      return false;
    }
    this.strain = on ? this.strain + dt / this.stare : Math.max(0, this.strain - dt / (this.stare * GAZE.CALM));
    if (this.strain < 1) return false;
    this.strain = GAZE.AFTER;
    this.out = GAZE.DROP;
    return true;
  }
}
