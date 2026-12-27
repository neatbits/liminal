// Områdene i Noclip (gen/zones.js) som bygges for seg, uten planløsning og spesialrom: betongsalene, landskapet, og de sjeldne
// nivåene (gen/rare-levels.js: cisternen, glassbroen, dynene, parkeringsplassen, snøfeltet og glassgården, og havet, gen/sea.js). Alle holder SEAM.S ruter fri i hver ende, der gangene inn og ut
// graves. Trapperommet har etasjer og er ikke her (områdene har bare én). Ren logikk.
import { createLevel } from '../core/level.js';
import { getTheme } from '../core/themes.js';
import { autoSpawn } from '../core/spawn.js';
import { variedDims } from './sizes.js';
import { SEAM } from './zone-corridor.js';
import { hallsLevel, HALLS_THEME } from './concrete-halls.js';
import { meadow } from './meadow.js';
import { cisternLevel, CISTERN_THEME } from './cistern.js';
import { skybridgeLevel, SKYBRIDGE_THEME } from './skybridge.js';
import { dunesLevel, DUNES_THEME } from './dunes.js';
import { lotLevel, LOT_THEME } from './empty-lot.js';
import { whiteoutLevel, WHITEOUT_THEME } from './whiteout.js';
import { atriumLevel, ATRIUM_THEME } from './atrium.js';
import { stacksLevel, STACKS_THEME } from './book-stacks.js';
import { seaLevel, SEA_THEME } from './sea.js';
import { conservatoryLevel, CONSERVATORY_THEME } from './conservatory.js';
import { museum, MUSEUM_LEVEL } from './museum.js';
import { cinemaLevel, CINEMA_THEME } from './cinema.js';

/** De sjeldne nivåene under åpen himmel som har sin egen tid på døgnet (ikke døgnet i gen/noclip-sky.js, som landskapet følger). */
export const OWN_SKIES = [DUNES_THEME, LOT_THEME, WHITEOUT_THEME, SEA_THEME];

/** Området for nivå `depth` når temaet bygges for seg, ellers null. */
export function ownZone(theme, depth, rand) {
  const name = `Level ${depth}`;
  if (theme === HALLS_THEME) {
    const halls = hallsLevel(rand, name, SEAM.SCALE, { margin: SEAM.S });
    return depth === MUSEUM_LEVEL ? museum(halls) : halls;
  }
  if (theme === CISTERN_THEME) return cisternLevel(rand, name, SEAM.SCALE, { margin: SEAM.S });
  if (theme === SKYBRIDGE_THEME) return skybridgeLevel(rand, name, { margin: SEAM.S });
  if (theme === STACKS_THEME) return stacksLevel(rand, name, { margin: SEAM.S }); // bokgangen (nivå 50)
  if (theme === DUNES_THEME) return outdoor(dunesLevel(rand, name, 1, { edge: SEAM.S }));
  if (theme === LOT_THEME) return outdoor(lotLevel(rand, name, 1, { edge: SEAM.S }));
  if (theme === WHITEOUT_THEME) return outdoor(whiteoutLevel(rand, name, 1, { edge: SEAM.S }));
  if (theme === SEA_THEME) return outdoor(seaLevel(rand, name, { edge: SEAM.S })); // havet (nivå 78)
  if (theme === ATRIUM_THEME) return atriumLevel(rand, name, SEAM.SCALE, { margin: SEAM.S });
  if (theme === CONSERVATORY_THEME) return conservatoryLevel(rand, name, SEAM.SCALE, { margin: SEAM.S });
  if (theme === CINEMA_THEME) return cinemaLevel(rand, name, SEAM.SCALE, { margin: SEAM.S });
  if (getTheme(theme).outdoor) return meadowZone(theme, name, rand);
  return null;
}

/**
 * Landskapet (gen/meadow.js) som område: feltet begynner innenfor gangene (`edge`), og det som er ute, regnes fra startpunktet
 * i feltet (`open`, core/houses.js) – gangene går helt ut til kanten av kartet, men er inne (et skur, gen/zones.js shedFront).
 */
function meadowZone(theme, name, rand) {
  const [vw, vh] = variedDims(theme, 1, rand);
  const level = createLevel({ theme, w: Math.min(120, Math.max(SEAM.MIN_W, vw)), h: Math.min(100, Math.max(SEAM.MIN_H, vh)), name });
  level.sky = 'day';
  level.edge = SEAM.S;
  meadow(level, rand);
  level.spawn = autoSpawn(level, level.start);
  delete level.start;
  delete level.startYaw;
  return outdoor(level);
}

/** Det som er ute, regnes fra startpunktet i feltet. */
function outdoor(level) {
  level.open = [Math.floor(level.spawn.x), Math.floor(level.spawn.z)];
  return level;
}
