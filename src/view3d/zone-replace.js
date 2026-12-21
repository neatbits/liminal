// Området man står i, bygget på nytt fra et endret nivå (view3d/zones.js): leiren i Noclip (view3d/noclip-camp.js) legger teltet og bålet
// inn i nivået og baker lyset på nytt – lampene i rommet i sin egen kanal og bålet i sin. Gjøres mens skjermen er svart: nivået byttes,
// den gamle verdenen kastes, den nye legges der den gamle sto, og gåingen går videre i den (storeys.adopt) uten at man flytter seg.
import { buildWorld } from '../world/build.js';
import { noclipGrime } from '../gen/noclip.js';
import { NOCLIP_SEED } from '../gen/noclip-levels.js';
import { zoneCity } from './zone-city.js';

/** Bytter nivået i området man er i (zones.c) og bygger verdenen på nytt (gjenstandene bakes etterpå: view3d/objects-ready.js). */
export function replaceZone(zones, level) {
  const v = zones.v;
  const zone = zones.zone;
  if (!zones.active || !zone) return;
  const i = zones.c;
  zone.level = level;
  zone.prebuilt = null;
  const world = buildWorld(level, { anisotropy: v.anisotropy, waterQuality: false, waterDetail: v.settings.waterDetail, waterWaves: v.settings.waterWaves, grass: v.grassDensity, cityAround: zoneCity(zones.list, i) });
  world.zone = true;
  world.setGrime(noclipGrime(i + 1, NOCLIP_SEED));
  world.setBoost(1);
  world.setPower(v.walk.power ?? 1);
  world.group.position.set(zone.offset[0], zone.y ?? 0, zone.offset[1]);
  const old = zone.world;
  if (old) {
    v.scene.remove(old.group);
    old.dispose();
  }
  zone.world = world;
  zone.clipped = false;
  zone.reveal = null;
  v.scene.add(world.group);
  zones._clip(zone);
  v.storeys.adopt(level, world);
}
