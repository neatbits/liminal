// Esc slipper roret på lekebåten (view3d/toy-boat.js i Pool Day, view3d/rc-boat.js i alle rom) – uten at pausen kommer. Esc får vanligvis
// nettleseren til å gi musa tilbake, og da pauser spillet (view3d/walk-session.js syncLock). Mens man styrer:
// – i fullskjerm (programmet) ber vi om å få Esc selv (Keyboard Lock): da beholder man musa, og Esc slipper bare roret;
// – ellers merker vi at Esc slapp roret (escapeGrace), så tapet av musa like etter ikke pauser – og kom pausen først, tas den bort igjen.
//   Et klikk gir musa tilbake (viewer.js).
export const BOAT_ESCAPE = { GRACE: 600 }; // ms: så lenge et tap av musa regnes som Esc fra båten

/** Roret er tatt: be om Esc selv, der det går. */
export function holdEscape() {
  try {
    if (document.fullscreenElement && navigator.keyboard?.lock) navigator.keyboard.lock(['Escape']).catch(() => {});
  } catch {
    /* støttes ikke */
  }
}

/**
 * Roret er sluppet; byEscape: med Esc (da skal ikke tapet av musa pause spillet). Esc-låsen slippes ikke: gåmodusen i fullskjerm har
 * den selv (viewer.js walkFullscreen), så et kort Esc pauser i stedet for å gå ut av fullskjermen – også etter båten. Den bes om igjen
 * for sikkerhets skyld (den gjelder bare i fullskjerm og forsvinner med den).
 */
export function letGoEscape(session, byEscape) {
  holdEscape();
  if (!byEscape || !session) return;
  const now = performance.now();
  session.escapeGrace = now; // musa forsvinner straks: ikke pause (syncLock)
  if (session.paused && now - (session.lostAt ?? -Infinity) < BOAT_ESCAPE.GRACE) session.resume(); // pausen kom før Esc nådde oss
}
