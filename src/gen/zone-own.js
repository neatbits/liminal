// Områdene i Noclip (gen/zones.js) som bygges for seg, uten planløsning og spesialrom: betongsalene, landskapet, og de sjeldne
// nivåene (gen/rare-levels.js: cisternen, glassbroen, dynene, parkeringsplassen, snøfeltet og glassgården). Alle holder SEAM.S ruter fri i hver ende, der gangene inn og ut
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

/** Området for nivå `depth` når temaet bygges for seg, ellers null. */
export function ownZone(theme, depth, rand) {
  const name = `Level ${depth}`;
  if (theme === HALLS_THEME) return hallsLevel(rand, name, SEAM.SCALE, { margin: SEAM.S });
  if (theme === CISTERN_THEME) return cisternLevel(rand, name, SEAM.SCALE, { margin: SEAM.S });
  if (theme === SKYBRIDGE_THEME) return skybridgeLevel(rand, name, { margin: SEAM.S });
  if (theme === DUNES_THEME) return outdoor(dunesLevel(rand, name, 1, { edge: SEAM.S }));
  if (theme === LOT_THEME) return outdoor(lotLevel(rand, name, 1, { edge: SEAM.S }));
  if (theme === WHITEOUT_THEME) return outdoor(whiteoutLevel(rand, name, 1, { edge: SEAM.S }));
  if (theme === ATRIUM_THEME) return atriumLevel(rand, name, SEAM.SCALE, { margin: SEAM.S });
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
