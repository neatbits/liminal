// Hjelp når man står fast i Noclip (view3d/noclip-gate.js): tingen som åpner døren ut lager en svak lyd av og til. Leter man lenge,
// blir den stille og trinnvis tydeligere – oftere, sterkere og hørbar lenger unna – og til slutt kommer ett kort hint i teksten.
// Tiden teller bare i nivået man er i, mens tingen ikke er brukt og spillet ikke står på pause. Ren logikk.

export const GATE_HINT = {
  CALM: 90, // s: så lenge er lyden som før
  FULL: 300, // s: da er den så tydelig som den blir
  EVERY: [[5.5, 8.5], [2.4, 3.6]], // s mellom lydene: i starten … til slutt
  GAIN: [0.32, 0.55],
  HEAR: [1, 1.8], // ganger hvor langt unna den høres
  SAY: 240, // s: ett hint i teksten
  TEXT: 'It is louder now. Follow the sound.',
};

const mix = (a, b, k) => a + (b - a) * k;

/** Hvor tydelig hintet er etter t sekunder med leting: { k (0 … 1), every: [lo, hi], gain, hear (faktor) }. */
export function gateHint(t) {
  const { CALM, FULL, EVERY, GAIN, HEAR } = GATE_HINT;
  const u = Math.min(1, Math.max(0, (t - CALM) / (FULL - CALM)));
  const k = u * u * (3 - 2 * u);
  return {
    k,
    every: [mix(EVERY[0][0], EVERY[1][0], k), mix(EVERY[0][1], EVERY[1][1], k)],
    gain: mix(GAIN[0], GAIN[1], k),
    hear: mix(HEAR[0], HEAR[1], k),
  };
}

/** Skal hintet i teksten komme nå (én gang): før `t` var under SAY, nå er det ikke. */
export const sayHint = (before, after) => before < GATE_HINT.SAY && after >= GATE_HINT.SAY;
