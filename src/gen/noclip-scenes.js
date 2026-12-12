// Scenene fra brevene i Noclip: nivåer bygget for hånd rundt noe Ellis skrev om (som mezzaninen på nivå 97, gen/mezzanine.js) –
// den varme stolen (14), skrivemaskinen ved innsjekkingen (54), Surveyorens dør (58) og rommet bak den (59), Gate 0 (62), rommene laget av
// biter av de andre (63), barnetegningen i barnerommet (72) og salen med de hundre brevene (81). Hver har en gjenstand som er nivåets sperreting
// (gen/gate-items.js): den står der scenen vil ha den (`gateSpot`, gen/noclip-gates.js placeGate). zoneLevel (gen/zones.js) bygger dem;
// de står rene (ingen «Make it wrong», ikke noe galleri). Felles hjelp for byggerne: gen/scene-kit.js. Ren logikk.
import { warmChairLevel } from './scene-office.js';
import { checkinLevel } from './scene-checkin.js';
import { surveyorLevel, lampRoomLevel } from './scene-surveyor.js';
import { collageLevel } from './scene-collage.js';
import { gateZeroLevel, nurseryLevel, hundredLettersLevel } from './scene-more.js';

/** Nivå → scenen (planløsningen i gen/noclip-levels.js FIXED_LAYOUTS; prefikset skiller dem fra temaenes planløsninger, som checkin). */
export const SCENE_LAYOUTS = {
  14: 'scene-warmchair',
  54: 'scene-checkin',
  58: 'scene-surveyor',
  59: 'scene-lamproom',
  62: 'scene-gate0',
  63: 'scene-collage',
  72: 'scene-nursery',
  81: 'scene-letters',
};

const BUILD = {
  'scene-warmchair': warmChairLevel,
  'scene-checkin': checkinLevel,
  'scene-surveyor': surveyorLevel,
  'scene-lamproom': lampRoomLevel,
  'scene-gate0': gateZeroLevel,
  'scene-collage': collageLevel,
  'scene-nursery': nurseryLevel,
  'scene-letters': hundredLettersLevel,
};

/** Er planløsningen en scene? */
export const isScene = (layout) => !!BUILD[layout];

/** Scenen `layout` som område (margin: ruter fri i hver ende til gangene inn og ut). level.scene = layout. */
export function sceneLevel(layout, rand, name, { margin = 8 } = {}) {
  const level = BUILD[layout](rand, name, { margin });
  level.scene = layout;
  return level;
}
