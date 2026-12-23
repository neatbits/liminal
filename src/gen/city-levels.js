// Nivåene man går i betongbyen i Noclip (den samme byen som under flyturen på nivå 39, gen/flight.js): de står der utsiktsnivåer
// sto (gen/noclip-overlooks.js). Byen rundt er world/flight-city.js (level.flight uten fly); døgnet i Noclip (gen/noclip-sky.js)
// gjør den mørkere jo dypere man kommer. Ren logikk.
import { bridgeLevel, BRIDGE } from './city-bridge.js';
import { galleryLevel, GALLERY } from './city-gallery.js';
import { penthouseLevel, PENTHOUSE } from './city-penthouse.js';
import { roofdeckLevel, ROOFDECK } from './city-roofdeck.js';
import { skywalkLevel, SKYWALK } from './city-skywalk.js';
import { streetLevel, STREET_LVL } from './city-street.js';
import { towerLevel, TOWER } from './city-tower.js';
import { viaductLevel, VIADUCT } from './city-viaduct.js';
import { housingLevel, HOUSING } from './city-housing.js';
import { modelLevel, MODEL } from './city-model.js';
import { underpassLevel, UNDERPASS } from './city-underpass.js';
import { courtLevel, COURT } from './city-court.js';
import { coolingLevel, COOLING } from './city-cooling.js';
import { courtyardLevel, YARD } from './city-courtyard.js';
import { cablecarLevel, CABLE } from './city-cablecar.js';
import { readbridgeLevel, READ } from './city-readbridge.js';
import { siteLevel, SITE } from './city-site.js';
import { metroLevel, METRO } from './city-metro.js';

/** Nivå → { build(rand, name), base (m: gulvet gangene inn og ut ligger i, gen/zones.js zoneBase) }. */
const LEVELS = {
  3: { build: metroLevel, base: METRO.FLOOR / 10 }, // T-banen inn til byen: første gang man ser den
  22: { build: roofdeckLevel, base: ROOFDECK.FLOOR / 10 },
  33: { build: housingLevel, base: HOUSING.FLOOR / 10 }, // boligkorridoren
  34: { build: viaductLevel, base: VIADUCT.FLOOR / 10 },
  38: { build: modelLevel, base: MODEL.FLOOR / 10 }, // modellbyen i lekerommet
  40: { build: towerLevel, base: TOWER.TOP / 10 },
  43: { build: galleryLevel, base: GALLERY.FLOOR / 10 },
  44: { build: underpassLevel, base: UNDERPASS.FLOOR / 10 }, // undergangen under avenyen
  56: { build: courtLevel, base: COURT.FLOOR / 10 }, // ballbanen på taket av skolen
  75: { build: coolingLevel, base: COOLING.FLOOR / 10 }, // inne i kjøletårnet
  77: { build: courtyardLevel, base: YARD.FLOOR / 10 }, // gårdsrommet i kvartalet
  79: { build: streetLevel, base: STREET_LVL.FLOOR / 10 },
  85: { build: skywalkLevel, base: SKYWALK.FLOOR / 10 },
  88: { build: bridgeLevel, base: BRIDGE.FLOOR / 10 },
  91: { build: cablecarLevel, base: CABLE.FLOOR / 10 }, // taubanen over kløften
  93: { build: readbridgeLevel, base: READ.FLOOR / 10 }, // lesesalen i broen
  95: { build: siteLevel, base: SITE.FLOOR / 10 }, // råbygget
  98: { build: penthouseLevel, base: PENTHOUSE.FLOOR / 10 },
};

export const CITY_DEPTHS = Object.freeze(Object.keys(LEVELS).map(Number));

/** Er nivå nr. depth et av nivåene i byen? */
export const isCityLevel = (depth) => !!LEVELS[depth];

/** Gulvhøyden gangene ligger i på nivå nr. depth, eller null. */
export const cityBase = (depth) => LEVELS[depth]?.base ?? null;

/** Nivået, eller null. */
export function cityLevel(depth, rand, name) {
  return LEVELS[depth]?.build(rand, name) ?? null;
}
