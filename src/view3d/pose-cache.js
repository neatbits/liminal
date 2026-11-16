// Der en fast gjenstand står, husket per rom og gjenstand. Spørsmålene «er det noe å bruke her?» (brev, telefon, nøkkel, radio,
// sperren i Noclip) stilles hver ramme, og objectPose alene går gjennom alle gjenstandene i rommet for å finne flaten under. Bare for
// gjenstander som ikke flyttes mens man går (ikke klosser, baller eller det som flyter).
import { objectPose } from '../core/objects.js';

const cache = new WeakMap(); // rom → (gjenstand → stilling)

/** Stillingen til gjenstanden o i rommet (som objectPose; ikke endre det som kommer tilbake). */
export function posed(level, o) {
  let poses = cache.get(level);
  if (!poses) cache.set(level, (poses = new WeakMap()));
  let p = poses.get(o);
  if (!p) poses.set(o, (p = objectPose(level, o)));
  return p;
}
