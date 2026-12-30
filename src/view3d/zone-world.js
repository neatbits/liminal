// 3D-verdenen til et område i Noclip (view3d/zones.js): det tunge gjøres klart i bakgrunnen først (teksturene og byen rundt), så
// settes verdenen sammen og stilles inn som et naboområde.
import { buildWorld } from '../world/build.js';
import { warmTextures } from '../world/texture-warm.js';
import { warmLevelModels } from '../world/model-warm.js';
import { getTheme } from '../core/themes.js';
import { cityRemote, cityKey } from '../world/city-remote.js';
import { cityRoomTexture } from '../world/city-rooms-tex.js';
import { uploadInStrips } from '../world/texture-strips.js';
import { noclipGrime } from '../gen/noclip.js';
import { NOCLIP_SEED } from '../gen/noclip-levels.js';
import { zoneCity } from './zone-city.js';

/** Byen område i skal ha: nivåets egen (level.flight: flyturen og nivåene i byen) eller den rundt. */
const citySpec = (list, i) => list[i].level.flight ?? zoneCity(list, i);

/** Teksturene til et nytt tema og byen rundt (eller i) område i, laget i bakgrunnen. Løses når zoneWorld kan kalles uten et langt bilde. */
export async function prepareZone(viewer, list, i) {
  const zone = list[i];
  const spec = citySpec(list, i);
  const city = cityRemote(spec, [zone.level.w, zone.level.h]);
  warmLevelModels(zone.level); // starter tempo-styrt GLB-henting/dekoding parallelt med teksturene
  await warmTextures(zone.level, viewer.renderer, viewer.anisotropy, zone.prebuilt?.meshes);
  if (spec && viewer.renderer?.initTexture) await uploadInStrips(viewer.renderer, cityRoomTexture());
  zone.cityMade = await city;
}

/** Stille forhåndsvarming av c+2 (teksturer, GLB-er og lyd) etter at 3D-flatene er bakt i bakgrunnstråden. */
export function warmLookahead(viewer, zone) {
  if (!zone?.level || zone.world || zone.lookWarmed) return;
  zone.lookWarmed = true;
  viewer.audio?.prepare?.(getTheme(zone.level.theme), zone.level);
  warmLevelModels(zone.level);
  warmTextures(zone.level, viewer.renderer, viewer.anisotropy, zone.prebuilt?.meshes).catch(() => {});
}

/** Verdenen til område i, plassert (zone.offset, zone.y), ennå ikke i scenen. */
export function zoneWorld(viewer, list, i) {
  const v = viewer, zone = list[i], spec = zoneCity(list, i);
  const cityMade = zone.cityMade?.key === cityKey(citySpec(list, i)) ? zone.cityMade : null; // en nabo kan ha kommet til imens
  const world = buildWorld(zone.level, { anisotropy: v.anisotropy, waterQuality: false, waterDetail: v.settings.waterDetail, waterWaves: v.settings.waterWaves, prebuilt: zone.prebuilt, grass: v.grassDensity, cityAround: spec, cityMade });
  zone.prebuilt = zone.cityMade = null; // geometrien eier arrayene nå; kastes området, lages flatene på nytt i bakgrunnen
  world.zone = true;
  world.setGrime(noclipGrime(i + 1, NOCLIP_SEED));
  world.setBoost(1);
  world.setPower(v.walk.power ?? 1);
  world.setOutdoorView?.(true); // så himmel, gress og snø også forhåndskompileres av compileAsync før skjøten
  world.group.position.set(zone.offset[0], zone.y, zone.offset[1]); // y: områdene høyere eller lavere (trapper mellom nivåene)
  return world;
}
