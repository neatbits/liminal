// Plantene: bare potten stenger (core/objects.js objectColliders), så man går gjennom bladene og greinene i stedet for å krasje i dem.
// `pot` i katalogen (core/object-catalog-mall.js) er potten i modellens egne mål, som andeler av gjenstandens størrelse (size):
// { size: [bredde, høyde, dybde], at: [x, z] } – at er hvor midten av potten ligger i forhold til midten av gjenstanden (modellen
// vender mot +z, som i katalogen). Målt fra modellene (de nederste ringene i potten). Ren logikk.
import { FACING } from './object-pose.js';
import { objectSize } from './object-scale.js';

export const POT_MIN = 0.5; // m: potten stenger minst så høyt, så man aldri går opp på den (world/collision.js STEP_UP)

/** Potten til gjenstanden o med posituren p (objectPose): { box: [x0, z0, x1, z1], bottom, top }. */
export function potCollider(o, p, pot) {
  const [w, h, d] = objectSize(o); // med o.scale
  const [fx, fz] = FACING[o.rot & 3];
  const turn = Math.atan2(fx, fz); // +z i modellen mot forsiden (som three.js rotation.y)
  const [ax, az] = pot.at ?? [0, 0];
  const [ox, oz] = [ax * w, az * d];
  const x = p.x + ox * Math.cos(turn) + oz * Math.sin(turn);
  const z = p.z - ox * Math.sin(turn) + oz * Math.cos(turn);
  const across = (o.rot & 1) === 1; // dreid en kvart runde: bredde og dybde bytter plass
  const [hw, hd] = [(across ? pot.size[2] * d : pot.size[0] * w) / 2, (across ? pot.size[0] * w : pot.size[2] * d) / 2];
  const top = p.y + Math.min(p.h, Math.max(POT_MIN, pot.size[1] * h));
  return { box: [x - hw, z - hd, x + hw, z + hd], bottom: p.y, top };
}
