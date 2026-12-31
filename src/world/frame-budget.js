// Felles tidsbudsjett per bilde for arbeid som kan deles opp (lysbakingen av gjenstandene, world/object-light.js, og
// lyskartene, world/lightmapper.js): alt arbeidet deler BUDGET ms i hvert bilde, uansett hvor mange jobber som venter. Mange
// jobber med hver sine pauser (setTimeout) ble ellers kjørt etter hverandre før neste bilde – en rekke bilder på 100 ms.
// Gjenstandene går foran lyskartene (later): et område i Noclip vises først når gjenstandene er bakt, mens lyskartet bare
// byttes inn når det er ferdig. Før sto gjenstandene til neste område bak et lyskart på 10–20 s og var ikke klare ved skjøten.
const BUDGET = 6; // ms per bilde
const BOOST = 45; // ms per bilde mens skjermen er svart (boostBudget): ingen ser at bildene blir sjeldnere
const tasks = []; // { run(ms) → ferdig?, done(), alive() }: gjenstandene, i den rekkefølgen de kom
const after = []; // det som kan vente (lyskartene): bare når tasks er tom
let scheduled = false;
let boosted = 0; // hvor mange som ber om det store budsjettet (boostBudget)

const later = (fn) => (typeof requestAnimationFrame === 'function' && !globalThis.document?.hidden ? requestAnimationFrame(fn) : setTimeout(fn, 16));

function pump() {
  scheduled = false;
  const end = performance.now() + (boosted ? BOOST : BUDGET);
  while ((tasks.length || after.length) && performance.now() < end) {
    const queue = tasks.length ? tasks : after;
    const task = queue[0];
    // Jobber for en verden som er kastet (et område man gikk fra), gjøres ikke ferdig: de ville stått i veien for de nye.
    // indexOf: jobben kan ha lagt en ny (first) foran seg mens den kjørte.
    if (!task.alive() || task.run(Math.max(1, end - performance.now()))) { queue.splice(queue.indexOf(task), 1); task.done(); }
  }
  if (tasks.length || after.length) schedule();
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  later(pump);
}

/**
 * Kjører run(ms) i budsjettet (run returnerer true når den er ferdig). Løses når jobben er ferdig – eller når alive() blir
 * usann (da er resultatet ufullstendig, og den som spurte, skal ikke bruke det). wait: jobben kan vente til alt annet er gjort
 * (lyskartene); en jobb som er i gang, avbrytes da mellom to bilder når noe som haster, kommer. first: foran alt som venter
 * (naboområdet i Noclip, world/steps.js: gjenstandene i det kan ikke begynne før det er satt sammen).
 */
export function inBudget(run, alive = () => true, { wait = false, first = false } = {}) {
  return new Promise((done) => {
    const task = { run, done, alive };
    if (first) tasks.unshift(task);
    else (wait ? after : tasks).push(task);
    schedule();
  });
}

/**
 * Mye større budsjett mens skjermen er svart (view3d/objects-ready.js) eller man har kommet inn i et område før gjenstandene
 * var bakt (view3d/zones.js): ferdig på en brøkdel av tiden. Telles, så hver true må følges av én false.
 */
export function boostBudget(on) {
  boosted = Math.max(0, boosted + (on ? 1 : -1));
}

/** Sant mens skjermen er svart (boostBudget > 0): arbeid kan kjøres i full fart uten å dele per bilde. */
export const isBoosted = () => boosted > 0;
