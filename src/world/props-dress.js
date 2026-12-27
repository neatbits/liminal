// Innredningen i core/object-catalog-dress.js samlet for props.js: byggerne, og nøkkelen hver utgave får.
import { ceilingAt, floorAt } from '../core/heights.js';
import { NEON } from '../core/object-catalog-dress.js';
import { pilaster, ceilingbeam, duct } from './props-trim.js';
import { airsign, airsignhigh, gatedesk, gatedoor, bagscreen, walkbelt, walkrail, AIR_SIGNS } from './props-terminal.js';
import { pupildesk, pupilchair, worldmap, classposter, paperrow, coatpegs } from './props-classroom.js';
import { bedcurtain, ivstand, bedpanel, nursestation } from './props-wardroom.js';
import { neonwave, neonring, airhockey, skeeball, tokenmachine, prizewall } from './props-neon.js';

export const DRESS = { pilaster, ceilingbeam, duct, airsign, airsignhigh, gatedesk, gatedoor, bagscreen, walkbelt, walkrail,
  pupildesk, pupilchair, worldmap, classposter, paperrow, coatpegs, bedcurtain, ivstand, bedpanel, nursestation, neonwave, neonring, airhockey, skeeball, tokenmachine, prizewall };

/** Så mange utgaver hver har (o.v, ellers etter ruten). NUMBERS: tallet i o.v står på gjenstanden (gaten, sengen). */
const VARIANTS = { airsign: AIR_SIGNS.length, airsignhigh: AIR_SIGNS.length, bagscreen: 3, classposter: 4, paperrow: 3, coatpegs: 3, bedcurtain: 2, neonwave: NEON.length, neonring: NEON.length, skeeball: NEON.length, prizewall: 2 };
const NUMBERS = { gatedesk: 14, gatedoor: 14, bedpanel: 1 };

export function dressKey(def, level, o) {
  const id = def.build;
  if (id === 'pilaster') return `pilaster:${level.theme}:${Math.round((ceilingAt(level, o.x, o.z) - floorAt(level, o.x, o.z)) * 10)}`;
  if (id === 'ceilingbeam') return `ceilingbeam:${level.theme}:${o.v ?? 4}`;
  if (id === 'duct') return `duct:${o.v ?? 4}`;
  if (VARIANTS[id]) return `${id}:${(o.v ?? (o.x * 7 + o.z * 13)) % VARIANTS[id]}`;
  return NUMBERS[id] ? `${id}:${o.v ?? NUMBERS[id]}` : id;
}
