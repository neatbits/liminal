// Byen rundt områdene i Noclip (world/city-around.js): alle områdene står i den samme byen, på rad slik de henger sammen
// (gen/zones.js zoneOffset), så husene utenfor vinduene er de samme når man går over i neste område. Bare én by tegnes om gangen
// (view3d/zone-clip.js), og den har et tårn under hvert av naboene, og kler dem inn som et bygg (man ser dem fra vinduene).
import { TILE, getTile } from '../core/level.js';
import { cityAroundSpec, zoneRoof } from '../world/city-around.js';
import { cityRemote, cityKey } from '../world/city-remote.js';
import { zoneOffset, seamWest, seamEast } from '../gen/zones.js';
import { SEAM_KINDS } from '../gen/seam-kinds.js';
import { floorAt, ceilingAt } from '../core/heights.js';

const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];

/** Plassen i byen til område nr. i ({ at: [x, z], y }), regnet fra naboen som har en (det første området står i origo). */
export function placeInCity(list, i) {
  const zone = list[i];
  if (zone.city) return zone.city;
  const [prev, next] = [list[i - 1], list[i + 1]];
  if (prev?.city) zone.city = { at: add(prev.city.at, zoneOffset(prev, zone)), y: prev.city.y + (prev.lift ?? 0) };
  else if (next?.city) zone.city = { at: sub(next.city.at, zoneOffset(zone, next)), y: next.city.y - (zone.lift ?? 0) };
  else zone.city = { at: [0, 0], y: 0 };
  return zone.city;
}

/** Naboene som er laget (nivået finnes), plassert i byen. */
function neighbours(list, i) {
  return [i - 1, i + 1].filter((j) => list[j]?.level).map((j) => (placeInCity(list, j), list[j]));
}

/** Byen rundt område nr. i for world/build.js (cityAround), med tårnene under naboene som er laget. */
export function zoneCity(list, i) {
  const zone = list[i];
  const here = placeInCity(list, i);
  const found = neighbours(list, i);
  const near = found.map((n) => {
    const [dx, dz] = sub(n.city.at, here.at);
    const west = n === list[i - 1];
    // Flyturen (Noclip 39) er selve byen, med salene i lufta: den kles ikke inn.
    const row = west ? zone.entry : zone.exit;
    const kind = SEAM_KINDS[west ? zone.seams?.inn : zone.seams?.out];
    let gap = null;
    if (row !== null && kind) {
      // Mål gulv og tak på selve gangrutene (ikke dør-/veggkolonnen seamEast - 1, der takhøyden på trapper mangler løftet).
      const sx = west ? seamWest() : seamEast(zone.level);
      let y0 = Infinity;
      let y1 = -Infinity;
      for (let r = 0; r < kind.rows; r++) {
        const rz = row + r;
        if (getTile(zone.level, sx, rz) === TILE.WALL) continue;
        y0 = Math.min(y0, floorAt(zone.level, sx, rz));
        y1 = Math.max(y1, ceilingAt(zone.level, sx, rz));
      }
      if (y0 < Infinity) gap = [y0 - 0.1, y1 + 0.1, row, row + kind.rows];
    }
    const clad = n.level.flight ? null : { top: zoneRoof(n.level), cut: west ? seamWest() : seamEast(zone.level), west, gap };
    return { at: [dx, n.city.y - here.y, dz], w: n.level.w, h: n.level.h, clad };
  });
  const span = [zone.entry !== null ? seamWest() : 0, zone.last ? zone.level.w : seamEast(zone.level)]; // det området tegner selv
  const open = {
    west: zone.entry !== null && SEAM_KINDS[zone.seams?.inn] ? [zone.entry, zone.entry + SEAM_KINDS[zone.seams.inn].rows] : null,
    east: !zone.last && zone.exit !== null && SEAM_KINDS[zone.seams?.out] ? [zone.exit, zone.exit + SEAM_KINDS[zone.seams.out].rows] : null,
  };
  const spec = cityAroundSpec(zone.level, [0], { origin: here.at, near, span, open });
  zone.cityNear = spec ? found.length : null; // null: ingen by rundt (avhenger ikke av naboene)
  return spec;
}

/**
 * Et nytt område (nr. i) er laget: byen rundt naboene som allerede er bygget, og som ble bygget uten det, bygges på nytt – ellers
 * sto et hus der det nye området står, og det fikk ingen kledning (view3d/zones.js henter nivåene to områder fram, så det er sjelden).
 */
export function refreshCities(list, i) {
  for (const j of [i - 1, i + 1]) {
    const zone = list[j];
    if (!zone?.world?.city || zone.cityNear === null) continue;
    if (zone.cityNear !== undefined && zone.cityNear >= neighbours(list, j).length) continue;
    const world = zone.world;
    const spec = zoneCity(list, j);
    if (!spec) { world.setCityAround(null); continue; }
    const key = cityKey(spec);
    zone.cityRefresh = key;
    cityRemote(spec, [zone.level.w, zone.level.h]).then((made) => {
      if (zone.world === world && zone.cityRefresh === key) world.setCityAround(spec, made);
    });
  }
}
