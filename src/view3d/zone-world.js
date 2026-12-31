// 3D-verdenen til et område i Noclip (view3d/zones.js): det tunge gjøres klart i bakgrunnen først (teksturene og byen rundt), så
// settes verdenen sammen og stilles inn som et naboområde.
import { worldSteps } from '../world/build.js';
import { StepJob } from '../world/steps.js';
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

/**
 * Teksturene til et nytt tema og byen rundt (eller i) område i, laget i bakgrunnen, og så verdenen, satt sammen litt per bilde.
 * Løses når zoneWorld kan kalles uten et langt bilde. alive: usant når man har gått videre (da kastes det som er laget).
 */
export async function prepareZone(viewer, list, i, alive = () => true) {
  const zone = list[i];
  const spec = citySpec(list, i);
  const size = [zone.level.w, zone.level.h];
  const city = cityRemote(spec, size);
  warmLevelModels(zone.level); // starter tempo-styrt GLB-henting/dekoding parallelt med teksturene
  await warmTextures(zone.level, viewer.renderer, viewer.anisotropy, zone.prebuilt?.meshes);
  if (spec && viewer.renderer?.initTexture) await uploadInStrips(viewer.renderer, cityRoomTexture());
  zone.cityMade = await city;
  // Naboen etter kommer gjerne mens byen lages, og da må den lages på nytt. Her og nå tok det 50–60 ms midt i et bilde.
  for (let n = 0; n < 3 && zone.cityMade && alive() && zone.cityMade.key !== cityKey(citySpec(list, i)); n++) {
    zone.cityMade = await cityRemote(citySpec(list, i), size);
  }
  if (!alive() || zone.world) return;
  const job = startWorld(viewer, list, i);
  try {
    await job.spread();
  } catch (error) {
    if (zone.job === job) zone.job = null; // zoneWorld prøver igjen på vanlig vis
    console.warn('Zone build failed, trying again', error);
  }
  if (zone.job === job && !alive()) {
    zone.job = null;
    job.value.dispose();
  }
}

/** Begynner på verdenen til område i (zone.job): gjøres ferdig litt per bilde (prepareZone) eller med en gang (zoneWorld). */
function startWorld(v, list, i) {
  const zone = list[i], spec = zoneCity(list, i);
  const cityMade = zone.cityMade?.key === cityKey(citySpec(list, i)) ? zone.cityMade : null; // en nabo kan ha kommet til imens
  zone.job = new StepJob(worldSteps(zone.level, { anisotropy: v.anisotropy, waterQuality: false, waterDetail: v.settings.waterDetail, waterWaves: v.settings.waterWaves, prebuilt: zone.prebuilt, grass: v.grassDensity, cityAround: spec, cityMade }));
  zone.job.city = cityKey(spec);
  zone.prebuilt = zone.cityMade = null; // geometrien eier arrayene nå; kastes området, lages flatene på nytt i bakgrunnen
  return zone.job;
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
  const v = viewer, zone = list[i];
  const job = zone.job ?? startWorld(v, list, i);
  const world = job.now();
  zone.job = null;
  const spec = zoneCity(list, i);
  if (cityKey(spec) !== job.city) { // en nabo kom til mens verdenen ble satt sammen
    cityRemote(spec, [zone.level.w, zone.level.h]).then((made) => zone.world === world && world.setCityAround(spec, made));
  }
  world.zone = true;
  world.setGrime(noclipGrime(i + 1, NOCLIP_SEED));
  world.setBoost(1);
  world.setPower(v.walk.power ?? 1);
  world.setOutdoorView?.(true); // så himmel, gress og snø også forhåndskompileres av compileAsync før skjøten
  world.group.position.set(zone.offset[0], zone.y, zone.offset[1]); // y: områdene høyere eller lavere (trapper mellom nivåene)
  return world;
}
