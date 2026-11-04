// Lysstråler fra vinduene (world/shaft-mesh.js): solen gjennom glasset som en svak, lysende kasse i lufta, fra
// åpningen i veggen ned til solflekken på gulvet (core/windows.js, sunPatch). Flekkens hjørner er åpningens hjørner
// flyttet langs solstrålen, så kassen er nøyaktig det lyset som slipper inn – den går aldri gjennom en vegg, siden
// flekken ikke gjør det. Fire sider per vindu (bunn, topp, venstre, høyre). Ren logikk.
import { sunPatch, skyOf } from '../core/windows.js';
import { windowPanes } from '../core/window-panes.js';

/** Solstrålens retning langs gulvet og hvor langt den går per meter høyde (som i sunPatch). */
function sunRay(win, sun) {
  const [nx, nz] = win.n;
  const [ux, uz] = [-nz, nx];
  return {
    dir: [nx * Math.cos(sun.side) + ux * Math.sin(sun.side), nz * Math.cos(sun.side) + uz * Math.sin(sun.side)],
    reach: 1 / Math.tan(sun.elev),
  };
}

/**
 * Sidene i strålene: [{ pts: [[x, y, z] × 4], t: [0 ved vinduet … 1 ved gulvet] × 4, u: [0 … 1 på tvers] × 4 }], tomt
 * når solen ikke står på (natt, overskyet) eller ingen flekk når gulvet.
 */
export function shaftQuads(level) {
  const sun = skyOf(level).sun;
  if (!sun) return [];
  const out = [];
  for (const win of windowPanes(level)) {
    const patch = sunPatch(level, win, sun);
    if (!patch) continue;
    const { dir, reach } = sunRay(win, sun);
    const low = win.sill - win.floor;
    const top = low + patch.top * (win.head - win.sill);
    const heights = [low, low, top, top]; // samme rekkefølge som flekkens hjørner
    const floorAt = patch.points.map(([x, z]) => [x, win.floor + 0.004, z]);
    const glass = patch.points.map(([x, z], k) => [x - dir[0] * heights[k] * reach, win.floor + heights[k], z - dir[1] * heights[k] * reach]);
    for (const [a, b] of [[0, 1], [3, 2], [0, 3], [1, 2]]) {
      out.push({ pts: [glass[a], glass[b], floorAt[b], floorAt[a]], t: [0, 0, 1, 1], u: [0, 1, 1, 0] });
    }
  }
  return out;
}
