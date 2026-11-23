// Stemningen på noen få Noclip-nivåer (gen/zones.js makeZone, etter at nivået er laget), lånt fra Pool Day:
// – nivå 52, bassenget «der lysene er under vannet» (brev 52): taklampene henger der, men er slukket, og bassengene lyser turkist
//   nedenfra (level.poolGlow: lyskilder under vannflaten i det bakte lyset, world/lighting.js, og vannet selv, world/build.js).
// – nivå 40 og 85: vinduene viser fjellene, snøen og hyttene (level.view = 'alpine', world/landscape-alpine.js) – i dagslys på 40, og
//   nesten natt på 85, når hyttene har lys i vinduene. En lapp på 40 nevner utsikten (gen/story.js, NOTES i gen/story-more.js).
// Ren logikk.
import { LIGHT } from '../core/level.js';

export const AMBIENCE = Object.freeze({
  NIGHT_POOL: 52,
  POOL_GLOW: '#22b8ae',
  MOUNTAIN_VIEWS: [40, 85],
});

/** Nivået slik det skal være på dybden depth (endres på stedet). */
export function noclipAmbience(level, depth) {
  if (depth === AMBIENCE.NIGHT_POOL) nightPool(level);
  if (AMBIENCE.MOUNTAIN_VIEWS.includes(depth)) level.view = 'alpine';
  return level;
}

/** Taklyset av (armaturene er der, slukket), og lyset kommer fra bassengene. */
function nightPool(level) {
  for (let i = 0; i < level.lights.length; i++) if (level.lights[i] !== LIGHT.NONE) level.lights[i] = LIGHT.BROKEN;
  level.poolGlow = AMBIENCE.POOL_GLOW;
}
