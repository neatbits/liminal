// Skyggeleggerne bes om noen få om gangen. Skjermdriveren lager dem etter tur uansett hvor mange man ber om, og alt annet som trenger
// driveren imens (tegning, bildet som skal vises), havner bak dem i køen: med 15–25 på en gang, som når neste nivå i Noclip
// gjøres klart, sto hele spillet i 0,2–2,5 s (docs/performance.md). Ren logikk: view3d/compile.js sier hva jobbene er.

const SLICE = 3; // ms per bilde til å be om dem: selv det tar tid på hovedtråden

export class CompileQueue {
  /**
   * @param limit hvor mange som kan være i gang
   * @param unlimited sant når skjermen er svart: da haster det, og ingen ser at bildet står
   * @param frame kaller funksjonen i neste bilde
   */
  constructor({ limit = 2, unlimited = () => false, frame = (fn) => setTimeout(fn, 16), now = () => performance.now() } = {}) {
    Object.assign(this, { limit, unlimited, frame, now });
    this.waiting = [];
    this.running = 0;
    this.scheduled = false;
  }

  /** start() ber om skyggeleggeren og gir et løfte. alive: usant når den ikke trengs lenger (verdenen er kastet). */
  add(start, alive = () => true) {
    return new Promise((done, fail) => {
      this.waiting.push({ start, alive, done, fail });
      this._pump();
    });
  }

  /** Alt som venter, bes om nå (man står ved skjøten). */
  flush() {
    while (this.waiting.length) this._start(this.waiting.shift());
  }

  _pump() {
    if (this.scheduled) return;
    if (this.unlimited()) return this.flush();
    const end = this.now() + SLICE;
    while (this.waiting.length && this.running < this.limit) {
      if (this.now() >= end) {
        this.scheduled = true;
        this.frame(() => {
          this.scheduled = false;
          this._pump();
        });
        return;
      }
      this._start(this.waiting.shift());
    }
  }

  _start({ start, alive, done, fail }) {
    if (!alive()) return done();
    this.running++;
    let job;
    try {
      job = Promise.resolve(start());
    } catch (error) {
      job = Promise.reject(error);
    }
    job.then(done, fail).finally(() => {
      this.running--;
      this._pump();
    });
  }
}
