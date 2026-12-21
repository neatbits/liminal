// Plassen for leiren i Noclip (core/camp.js, view3d/noclip-camp.js) og leiren lagt inn i nivået: campinglykta på gulvet, teltet bak den
// med døren mot lykta, luftmadrassen (puten er innebygd) på den ene siden og sekken på den andre. Leiren står i et felt på 3 × 5 ruter
// nær en (u: innover fra der man sitter, v: til siden); man sitter ved lykta på ruten foran den. Ren logikk.
import { TILE } from '../core/level.js';
import { floorAt, ceilingAt } from '../core/heights.js';
import { objectsAt } from '../core/objects.js';
import { FACING } from '../core/object-pose.js';
import { pillarContains } from '../core/pillars.js';
import { reachableCells } from './tapes.js';
import { CAMP } from '../core/camp.js';

export const SITE = Object.freeze({
  U: [-1, 3], // feltet langs retningen (−1: der man sitter, 3: bakerst i teltet)
  V: [-1, 1], // og på tvers
  NEAR: 4, // ruter fra der man står til lykta (i alle retninger)
  ROOM: 24, // m: lampene så nær lykta, uten en dør imellom, slukkes (rommet man er i)
  HEAD: 2.3, // m under taket i hele feltet
});

/**
 * Gjenstandene i leiren: [id, u, v, retning, forskyvning langs u (m), løft (m)]. Retning 'in': forsiden innover (mot teltet; puten i
 * madrassen ligger da innerst), 'out': mot der man står (lykta, teltdøren, sekken).
 */
const LAYOUT = [
  ['camplight', 0, 0, 'out', 0, 0],
  ['tent', 2, 0, 'out', 0, 0],
  ['campmat', 0, -1, 'in', -0.3, 0],
  ['campkit', -1, 1, 'out', 0.1, 0],
];
/** Gjenstandene man ikke går gjennom (resten ligger flatt): rutene de stenger, til sjekken av at leiren ikke stenger noe. */
const SOLID = [[0, 0], [1, -1], [1, 0], [1, 1], [2, -1], [2, 0], [2, 1], [3, -1], [3, 0], [3, 1], [-1, 1]];

/** Retningen innover (d) og til siden (s) for rot 0–3 (FACING: sør, vest, nord, øst). */
export const axes = (rot) => ({ d: FACING[rot & 3], s: FACING[(rot + 1) & 3] });

/** Ruten (u, v) i leiren med lykta i (x, z). */
export function siteCell({ x, z, rot }, u, v) {
  const { d, s } = axes(rot);
  return [x + d[0] * u + s[0] * v, z + d[1] * u + s[1] * v];
}

/** Et punkt (u, v i meter fra midten av lyktas rute) i verden. */
export function sitePoint({ x, z, rot }, u, v) {
  const { d, s } = axes(rot);
  return [x + 0.5 + d[0] * u + s[0] * v, z + 0.5 + d[1] * u + s[1] * v];
}

/** Retningen (rot) som er nærmest blikket (yaw: walker.yaw, fremover = (−sin, −cos)). */
export function facingOf(yaw) {
  const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
  let best = 0;
  FACING.forEach(([dx, dz], r) => { if (dx * fx + dz * fz > FACING[best][0] * fx + FACING[best][1] * fz) best = r; });
  return best;
}

/**
 * Hvorfor leiren ikke får plass, fra det som er lengst unna til det som er nærmest å gå: for trangt (vegg, vann, trapp), ved kanten
 * (skjøtgangene), ujevnt gulv, for lavt under taket, noe står i veien, på den andre siden av noe, eller den stenger veien.
 * campSearch gir den grunnen som kom lengst, så hintet sier hva som mangler der det nesten gikk.
 */
export const WHY = Object.freeze(['space', 'edge', 'uneven', 'low', 'things', 'reach', 'cuts']);

/** Det første som stopper leiren i site (en av WHY), eller null når den får plass. reach: rutene i rommet man står i (uten en dør imellom). */
function misfit(level, site, bounds, reach) {
  const base = floorAt(level, site.x, site.z);
  let worst = null; // det som stopper mest, av det som er i feltet
  const fail = (why) => { worst = worst && WHY.indexOf(worst) <= WHY.indexOf(why) ? worst : why; };
  for (let u = SITE.U[0]; u <= SITE.U[1]; u++) for (let v = SITE.V[0]; v <= SITE.V[1]; v++) {
    const [cx, cz] = siteCell(site, u, v);
    if (cx < 0 || cz < 0 || cx >= level.w || cz >= level.h) return 'space';
    const i = cz * level.w + cx;
    if (level.tiles[i] !== TILE.FLOOR || level.below?.[i]) return 'space';
    if (cx < bounds[0] || cx > bounds[1]) fail('edge');
    else if (Math.abs(floorAt(level, cx, cz) - base) > 0.01) fail('uneven');
    else if (ceilingAt(level, cx, cz) - base < SITE.HEAD) fail('low');
    else if (objectsAt(level, cx, cz).length || pillarContains(level, cx + 0.5, cz + 0.5, 0.75)) fail('things');
    else if (!reach[i]) fail('reach');
  }
  return worst;
}

/** Stenger leiren noe man nådde fra (px, pz)? Rutene med noe man ikke går gjennom, regnes som vegg. */
function cutsOff(level, site, px, pz, before) {
  const blocked = new Set(SOLID.map(([u, v]) => { const [cx, cz] = siteCell(site, u, v); return cz * level.w + cx; }));
  const after = reachableCells(level, px, pz, blocked);
  for (let i = 0; i < before.length; i++) if (before[i] && !after[i] && !blocked.has(i)) return true;
  return false;
}

/**
 * Plassen for leiren nær en som står i (x, z) og ser yaw: { site: { x, z, rot } (lyktas rute, retningen innover) eller null, why: en
 * av WHY når det ikke er plass }. Alle plassene med lykta innen SITE.NEAR ruter prøves, i alle retninger, de nærmeste og de man ser
 * mot først; man står aldri der teltet, lykta eller sekken kommer. bounds: [x0, x1], rutene leiren kan stå i (ikke i gangene mellom
 * områdene).
 */
export function campSearch(level, x, z, yaw, bounds = [0, level.w - 1]) {
  const [px, pz] = [Math.floor(x), Math.floor(z)];
  const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
  const ahead = facingOf(yaw), here = floorAt(level, px, pz);
  const tries = [];
  for (let dz = -SITE.NEAR; dz <= SITE.NEAR; dz++) for (let dx = -SITE.NEAR; dx <= SITE.NEAR; dx++) for (let rot = 0; rot < 4; rot++) {
    const site = { x: px + dx, z: pz + dz, rot };
    const [sx, sz] = sitePoint(site, -1.05, 0); // der man sitter ved lykta
    const dist = Math.hypot(sx - x, sz - z), [tx, tz] = [px + dx + 0.5 - x, pz + dz + 0.5 - z];
    const away = 1 - (tx * fx + tz * fz) / (Math.hypot(tx, tz) || 1); // 0: rett fram, 2: bak en
    const step = Math.abs(floorAt(level, site.x, site.z) - here) < 0.01 ? 0 : 2; // helst på gulvet man står på
    tries.push({ site, score: dist + away * 1.5 + (rot === ahead ? 0 : 0.4) + step });
  }
  tries.sort((a, b) => a.score - b.score);
  const reach = reachableCells(level, x, z), room = campRoom(level, { x: px, z: pz }); // leiren står i rommet man er i, aldri bak en dør
  let why = 'space';
  for (const { site } of tries) {
    const solid = SOLID.some(([u, v]) => { const [cx, cz] = siteCell(site, u, v); return cx === px && cz === pz; });
    const miss = solid ? 'space' : misfit(level, site, bounds, room) ?? (cutsOff(level, site, x, z, reach) ? 'cuts' : null);
    if (!miss) return { site, why: null };
    if (WHY.indexOf(miss) > WHY.indexOf(why)) why = miss;
  }
  return { site: null, why };
}

/** Bare plassen (campSearch), eller null. */
export const campSpot = (level, x, z, yaw, bounds) => campSearch(level, x, z, yaw, bounds).site;

/** Rommet rundt lykta: rutene man når fra den uten å gå gjennom en dør, innen SITE.ROOM m (Uint8Array, 1 = i rommet). */
export function campRoom(level, { x, z }) {
  const { w, h } = level;
  const room = new Uint8Array(w * h);
  const queue = [z * w + x];
  room[queue[0]] = 1;
  const r2 = SITE.ROOM * SITE.ROOM;
  while (queue.length) {
    const i = queue.pop(), cx = i % w, cz = (i / w) | 0;
    for (const [dx, dz] of FACING) {
      const [nx, nz] = [cx + dx, cz + dz];
      if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
      const j = nz * w + nx, t = level.tiles[j];
      if (room[j] || t === TILE.WALL || t === TILE.DOOR || t === TILE.CRAWL || (nx - x) ** 2 + (nz - z) ** 2 > r2) continue;
      room[j] = 1;
      queue.push(j);
    }
  }
  return room;
}

/** Gjenstandene i leiren (camp: true), for leiren i site. */
export function campObjects(site) {
  const { d } = axes(site.rot);
  return LAYOUT.map(([id, u, v, way, shift, lift]) => {
    const [cx, cz] = siteCell(site, u, v);
    const rot = way === 'in' ? site.rot & 3 : (site.rot + 2) & 3;
    return { id, x: cx, z: cz, rot, off: [d[0] * shift, d[1] * shift], ...(lift ? { lift } : {}), camp: true };
  });
}

/**
 * Nivået med leiren i site: en kopi med gjenstandene, og level.camp (rommet rundt lykta og kanalene, world/lighting.js) og
 * fireGroup (lyktas lys i sin kanal). Lagene deles med nivået; de endres ikke.
 */
export function campLevel(level, site) {
  const camp = { x: site.x, z: site.z, rot: site.rot & 3, fire: CAMP.FIRE, dim: CAMP.DIM, room: campRoom(level, site) };
  return { ...level, objects: [...(level.objects ?? []), ...campObjects(site)], camp, fireGroup: CAMP.FIRE };
}

/** Nivået når leiren er pakket: uten leiren og lyset dens (alt er med i sekken). */
export function packedLevel(level) {
  const { camp: _camp, fireGroup: _group, ...rest } = level;
  return { ...rest, objects: level.objects.filter((o) => !o.camp) };
}

/** Der man sitter ved lykta (på ruten nærmest der man sto, mot lykta) og der man ligger (hodet på puten): { x, z, yaw (blikket) }. */
export function campSeats(site) {
  const { d } = axes(site.rot);
  const yawIn = Math.atan2(-d[0], -d[1]); // blikket innover (core/spawn.js yawFromDir)
  const [sx, sz] = sitePoint(site, -1.05, 0);
  const [lx, lz] = sitePoint(site, 0.55, -1);
  return { sit: { x: sx, z: sz, yaw: yawIn }, lie: { x: lx, z: lz, yaw: yawIn + Math.PI } };
}
