// Andeløpet i Pool Day (view3d/pool-race.js, Race på kontrollbordet): noen ender stilles opp i toppen av sklien, man gjetter hvem som
// kommer først til båndet, og så slippes de. Hvem som stiller (helst de som flyter i det øvre bassenget, aldri båten eller en som er borte),
// og hvordan det gikk. Ren logikk.

export const RACE = Object.freeze({ RUNNERS: 5, PICK: 6, LIMIT: 150, GAP: 0.14 }); // ender, sekunder å velge, høyst så lenge, avstand i sklien (m)

/** Hvem som stiller: opptil RUNNERS ender, først fra det øvre bassenget, så fra det store, i tilfeldig rekkefølge (rand). */
export function lineUp(ducks, rand, n = RACE.RUNNERS) {
  const free = (d) => !d.boat && !d.away && (d.state === 'upper' || d.state === 'lower');
  const shuffled = (list) => list.map((d) => [rand(), d]).sort((a, b) => a[0] - b[0]).map(([, d]) => d);
  const upper = shuffled(ducks.filter((d) => free(d) && d.state === 'upper'));
  const lower = shuffled(ducks.filter((d) => free(d) && d.state === 'lower'));
  return [...upper, ...lower].slice(0, n);
}

/** «1st», «2nd», «3rd», «4th» … */
export function ordinal(n) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

/**
 * Hvordan det gikk: finished er endene (i) i den rekkefølgen de nådde båndet, runners alle som stilte, pick den man gjettet på (i).
 * { winner (i), place (plassen til den man gjettet på, 1 er først; null om den ikke kom fram), won }.
 */
export function raceOutcome(finished, runners, pick) {
  const k = finished.indexOf(pick);
  return { winner: finished[0] ?? null, place: k >= 0 ? k + 1 : null, won: finished[0] === pick && pick !== undefined, total: runners.length };
}
