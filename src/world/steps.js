// Arbeid i steg (generatorer som gir fra seg kontrollen med yield): hele verdenen til et område (world/build.js worldSteps) settes
// sammen litt per bilde mens man går i Noclip (view3d/zone-world.js), eller med en gang når den trengs nå. Resultatet er det samme.
import { inBudget } from './frame-budget.js';

/** Kjører alle stegene (eller resten av dem) nå og gir resultatet. */
export function finish(steps) {
  for (;;) {
    const { done, value } = steps.next();
    if (done) return value;
  }
}

/** En jobb som kan deles over flere bilder (spread) eller gjøres ferdig med en gang (now), også når den er halvveis. */
export class StepJob {
  constructor(steps) {
    this.steps = steps;
    this.done = false;
    this.value = undefined;
  }

  /** Ett steg. Sant når jobben er ferdig. */
  step() {
    if (this.done) return true;
    const { done, value } = this.steps.next();
    if (done) [this.done, this.value] = [true, value];
    return this.done;
  }

  now() {
    while (!this.step());
    return this.value;
  }

  /** Innenfor det felles tidsbudsjettet per bilde (world/frame-budget.js), foran bakingen av gjenstandene. Avvises om et steg feiler. */
  async spread() {
    let failed = null;
    await inBudget((ms) => {
      const end = performance.now() + ms;
      try {
        while (!this.step()) if (performance.now() >= end) return false;
      } catch (error) {
        failed = error; // køen skal gå videre
      }
      return true;
    }, undefined, { first: true });
    if (failed) throw failed;
  }
}
