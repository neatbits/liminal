// Tidsbasert kantutjevning (TAA, grafikkplanens fase 5; view3d/taa-pass.js): rytmen i forskyvningen av kameraet og når
// historikken må kastes. Ren logikk.

export const TAA = Object.freeze({
  PHASES: 16,  // Halton(2, 3)-sekvensen går i ring over så mange bilder
  ALPHA: 0.1,  // hvor mye det nye bildet veier i blandingen
  JUMP: 2,     // m: et større hopp mellom to bilder er en teleport (sløyfer i gangene, nytt nivå), og historikken kastes
  SETTLE: 16,  // bilder: står alt stille (pause, samme simuleringstid) så lenge, fryses bildet helt
});

/** Halton-tallet nr. i (fra 1) i grunntall base, i [0, 1). */
export function halton(i, base) {
  let f = 1, r = 0;
  for (let n = i; n > 0; n = Math.floor(n / base)) {
    f /= base;
    r += f * (n % base);
  }
  return r;
}

/** Forskyvningen i bilde nr. frame, i piksler (−0,5 til 0,5 i hver retning). */
export function jitterAt(frame) {
  const k = (((frame % TAA.PHASES) + TAA.PHASES) % TAA.PHASES) + 1;
  return [halton(k, 2) - 0.5, halton(k, 3) - 0.5];
}

/**
 * Om historikken må kastes før dette bildet: første bilde, ny størrelse eller et hopp i kameraets posisjon.
 * @param prev { x, y, z, w, h } fra forrige bilde, eller null
 * @param next det samme for dette bildet
 */
export function needsReset(prev, next) {
  if (!prev || prev.w !== next.w || prev.h !== next.h) return true;
  return Math.hypot(next.x - prev.x, next.y - prev.y, next.z - prev.z) > TAA.JUMP;
}
