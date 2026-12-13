// Tingene de fysiske hendelsene i Noclip rører (gen/noclip-kinetic.js), lagt der man faktisk går: langs hovedveien gjennom
// området, et lite stykke foran stedet hendelsen utløses og litt til siden for veien, så den ses midt i synsfeltet. Står det
// allerede en passende løs ting der (en kontorstol på nivå 2), merkes den; ellers settes en inn. Uten dette sto tingene ofte
// for langt unna eller ikke i det hele tatt i nærheten (nivå 3 og 9 hadde ingenting langs veien), og hendelsen skjedde aldri.
// Merket: o.kinetic = 1 (den første hendelsen) eller 2 (den andre). Ren logikk, uten tilfeldige tall.
import { getTile, TILE } from '../core/level.js';
import { OBJECTS, objectFits, objectsAt } from '../core/objects.js';
import { blocked, open, stepOk } from './zone-paths.js';
import { KINETIC_PLAN, hasLineOfSight, isKineticProp, kineticView } from './noclip-kinetic.js';
import { SEAM } from './zone-corridor.js';

/** Hvor langt foran utløsningen (ruter langs veien) tingen står, og hvor langt til siden. */
export const KINETIC_PLACE = { AHEAD: [4, 12], SIDE: [1, 2], NEAR: 2, SEEN: 10, HIDDEN: [2, 6] }; // de nærmeste først (et basseng eller en ballbinge kan ligge der)
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Korteste vei til fots fra start til en rute der goal(i) er sann: [rute, …] eller null. */
function mainRoute(level, [sx, sz], goal) {
  const { w, h } = level;
  const stop = blocked(level);
  const prev = new Int32Array(w * h).fill(-2);
  const rails = new Map();
  const first = sz * w + sx;
  prev[first] = -1;
  const queue = [first];
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    if (goal(i)) {
      const path = [];
      for (let j = i; j !== -1; j = prev[j]) path.push(j);
      return path.reverse();
    }
    const [cx, cz] = [i % w, Math.floor(i / w)];
    for (const [dx, dz] of DIRS) {
      const [nx, nz] = [cx + dx, cz + dz];
      const j = nz * w + nx;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h || prev[j] !== -2 || !open(level, nx, nz, stop) || !stepOk(level, rails, cx, cz, dx, dz)) continue;
      prev[j] = i;
      queue.push(j);
    }
  }
  return null;
}

/** Det som hører hjemme på en pult eller et bord: merkes om det står der, men settes aldri inn på gulvet. */
const TABLETOP = new Set(['desklamp', 'mug', 'laptop', 'coffeebrewer', 'bankerslamp', 'tablelamp']);

/** De ønskede som kan stå på gulvet, i rekkefølge (lekeballene får bare ligge i ballbingen: da prøves den neste). */
const floorIds = (prefer) => prefer.filter((id) => OBJECTS[id] && !TABLETOP.has(id) && (OBJECTS[id].loose?.radius || (OBJECTS[id].loose?.mass ?? 0) >= 2 || OBJECTS[id].soft));

/** En løs ting i en naborute: den nye ville kilt seg fast i den (en myk kloss inntil en annen rørte seg ikke av støtet). */
const crowded = (level, x, z) => [-1, 0, 1].some((dz) => [-1, 0, 1].some((dx) => objectsAt(level, x + dx, z + dz).some((o) => OBJECTS[o.id]?.loose || OBJECTS[o.id]?.soft)));

/**
 * Ses (x, z) slik hendelsen krever (gen/noclip-kinetic.js kineticView) fra en av de SEEN rutene på veien fra k0, med blikket
 * dit veien går? Uten dette ble ting lagt bak en vegg (nærmeste rute i luftlinje var i rommet ved siden av) eller der veien
 * svingte, så man gikk rett forbi dem og hendelsen tok noe langt unna i stedet (nivå 55). Brak rundt hjørnet: innenfor
 * avstanden, men uten fri sikt (bak en vegg eller rundt hjørnet).
 */
function seenFromPath(level, path, k0, kind, x, z) {
  const { minD, maxD, minDot } = kineticView(kind);
  const at = (i) => [(i % level.w) + 0.5, Math.floor(i / level.w) + 0.5];
  for (let k = Math.max(1, k0); k < Math.min(path.length - 1, k0 + KINETIC_PLACE.SEEN); k++) {
    const [px, pz] = at(path[k]);
    const [ax, az] = at(path[k - 1]);
    const [bx, bz] = at(path[Math.min(path.length - 1, k + 2)]);
    const [dx, dz] = [x + 0.5 - px, z + 0.5 - pz];
    const dist = Math.hypot(dx, dz);
    const look = Math.hypot(bx - ax, bz - az) || 1;
    if (dist < minD + 0.3 || dist > maxD - 1) continue;
    if ((dx * (bx - ax) + dz * (bz - az)) / (dist * look) < minDot + 0.1) continue;
    if (hasLineOfSight(level, px, pz, x + 0.5, z + 0.5) !== (kind === 'cornerCrash')) return true;
  }
  return false;
}

/** Rutene rundt en rute på veien der en ny ting kan stå: rett ved siden av, eller lenger unna for braket rundt hjørnet. */
function offsets(kind) {
  if (kind !== 'cornerCrash') {
    const out = [];
    for (let s = KINETIC_PLACE.SIDE[0]; s <= KINETIC_PLACE.SIDE[1]; s++) out.push(...DIRS.map(([dx, dz]) => [dx * s, dz * s]));
    return out;
  }
  const [r0, r1] = KINETIC_PLACE.HIDDEN;
  const out = [];
  for (let dz = -r1; dz <= r1; dz++) for (let dx = -r1; dx <= r1; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) >= r0) out.push([dx, dz]);
  return out.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
}

/** Én hendelse (spec) med merket n: finner eller setter inn spec.count ting. */
function placeFor(level, path, spec, n) {
  const span = Math.max(1, level.w - SEAM.S * 2);
  const k0 = path.findIndex((i) => ((i % level.w) - SEAM.S) / span >= (spec.minX ?? 0.25));
  if (k0 < 0) return 0;
  const ahead = path.slice(k0 + KINETIC_PLACE.AHEAD[0], k0 + KINETIC_PLACE.AHEAD[1] + 1);
  if (!ahead.length) return 0;
  const onPath = new Set(path);
  const want = spec.count ?? 1;
  const reach = spec.kind === 'cornerCrash' ? KINETIC_PLACE.HIDDEN[1] : KINETIC_PLACE.NEAR;
  const near = (x, z) => ahead.some((i) => Math.hypot((i % level.w) - x, Math.floor(i / level.w) - z) <= reach)
    && seenFromPath(level, path, k0, spec.kind, x, z);
  // Det som alt står der.
  let got = 0;
  level.objects = level.objects.map((o) => {
    if (got >= want || o.kinetic || !(spec.prefer ?? []).includes(o.id) || !isKineticProp(o, { fixedOk: true }) || onPath.has(o.z * level.w + o.x) || !near(o.x, o.z)) return o;
    if (getTile(level, o.x, o.z) !== TILE.FLOOR) return o; // ikke ballene i ballbingen
    if (OBJECTS[o.id].soft && objectsAt(level, o.x, o.z).length > 1) return o; // ikke en kloss i en stabel
    got++;
    return { ...o, kinetic: n }; // ny gjenstand: listen og objektene endres aldri på stedet
  });
  if (spec.markOnly) return got; // et nivå bygget for hånd: ingenting nytt settes inn
  const ids = floorIds(spec.prefer ?? []);
  // Resten: på gulvet ved siden av veien (aldri på den), med forsiden mot veien.
  const around = offsets(spec.kind);
  for (const i of ahead) {
    if (got >= want) break;
    const [px, pz] = [i % level.w, Math.floor(i / level.w)];
    for (const [dx, dz] of around) {
      const [x, z] = [px + dx, pz + dz];
      if (onPath.has(z * level.w + x) || getTile(level, x, z) !== TILE.FLOOR || objectsAt(level, x, z).length || crowded(level, x, z)) continue;
      if (x <= SEAM.S || x >= level.w - SEAM.S - 1 || !seenFromPath(level, path, k0, spec.kind, x, z)) continue;
      // Mot veien (core/object-pose.js: 0 sør, 1 vest, 2 nord, 3 øst).
      const rot = Math.abs(dz) >= Math.abs(dx) ? (dz < 0 ? 0 : 2) : dx > 0 ? 1 : 3;
      const o = ids.map((id) => ({ id, x, z, rot, kinetic: n })).find((c) => objectFits(level, c, [...level.objects, c]));
      if (!o) continue;
      level.objects = [...level.objects, o];
      got++;
      break; // én ting per rute på veien, så de spres
    }
  }
  return got;
}

/**
 * Tingene til nivåets fysiske hendelser (KINETIC_PLAN), langs veien fra start til gangen ut (exitCell). Returnerer antallet
 * merkede ting per hendelse ([første, andre]), eller null uten hendelse.
 */
export function placeKinetic(level, depth, start, exitCell) {
  const spec = KINETIC_PLAN[depth];
  if (!spec) return null;
  const goal = exitCell[1] * level.w + exitCell[0];
  const path = mainRoute(level, start, (i) => i === goal);
  if (!path) return null;
  return [spec, spec.secondary].filter(Boolean).map((s, k) => placeFor(level, path, s, k + 1));
}
