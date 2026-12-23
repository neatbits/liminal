// Betongbyen rundt et vanlig nivå: et rom med vinduer i ytterveggen er én etasje i et tårn i byen fra flyturen (Noclip 39,
// world/flight-city.js). Byen står rundt, tårnet går ned til gatene, og vinduene er ekte glass (world/world-materials.js), så man
// ser den samme byen fra vinduene som fra terrassene. Gjelder alle temaer og moduser, unntatt der utsikten er noe annet med vilje:
// flyplassen (rullebanen, byen i horisonten: world/skyline.js), butikken (den vanlige verden), fjellene (Pool Day) og byutsiktene
// som allerede er byen langt nede (betongsalene, kjelleren, glassbroen). Landskapet (Meadow) får byen som en ring utenfor gjerdet.
// Ren logikk.
import { exterior } from '../gen/windows.js';
import { isOutdoor } from '../core/terrain.js';
import { storeyCount, storeyLevel } from '../core/storeys.js';
import { ceilingAt, floorAt } from '../core/heights.js';
import { houses } from '../core/houses.js';
import { OBJECTS } from '../core/objects.js';
import { skyCell } from '../core/sky-cells.js';
import { shellOf } from './city-shell.js';

export const CITY_AROUND = Object.freeze({
  GROUND: -62, // m: gatene, som i flyturen
  // Disen over byen (exp², som scenens tåke): betongsalenes tåke × flyturens (core/themes-more.js concrete, gen/flight.js).
  HAZE: 0.016 * 0.42,
  HAZE_COLOR: '#c2ada3', // world/flight-city.js CITY_HAZE
  SEED_STEP: 2311, // m: level.city.seed flytter rommet så langt bortover i byen
  // Landskapet (Meadow, parkeringsplassen ute): byen står som en ring et stykke utenfor gjerdet, ruvende over åsene, med tynnere dis
  // enn rundt et tårn (den ville tatt alt så langt ute) i tåkens farge.
  RING: 130, // m fra kanten av kartet til de første husene
  RING_GROUND: -14, // m: husene står nede i åsene (world/outdoor-ground.js), så bunnen ikke synes
  RING_HAZE: 0.0024,
  OUTSIDE: ['meadow', 'lot'], // landskapene med byen rundt (de sjeldne har sin egen verden)
  // Utsiktene som er noe annet enn byen med vilje (core/window-views.js), og temaene som har sin egen (landskapet: for seg).
  OTHER: ['airport', 'store', 'alpine', 'basement', 'concrete', 'skybridge'],
  CLAD: 0.3, // m: kledningen rundt naboene står så langt utenfor dem (utenfor hullet i byen, view3d/zone-clip.js)
});

/** Har nivået et vindu i ytterveggen (vegg ut til kanten av kartet bak glasset)? */
export function outerWindow(level) {
  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) if ((level.meta[z * level.w + x] & 1) && exterior(level, x, z)) return true;
  }
  return false;
}

/** Ser man ut i byen: et vindu i ytterveggen, eller ruter under åpen himmel (en terrasse, gen/terraces.js – vinduene der vender
 * inn mot terrassen, ikke ut)? */
export function looksOut(level) {
  return outerWindow(level) || level.ceilings.some((c, i) => skyCell(level, i));
}

/** Det øverste taket i rommet (m), med etasjene over (ikke ruter under åpen himmel). */
function roofOf(room, at) {
  let top = 0;
  for (let k = 0; k < storeyCount(room); k++) {
    const s = storeyLevel(room, k);
    for (let z = 0; z < s.h; z++) for (let x = 0; x < s.w; x++) if (!skyCell(s, z * s.w + x)) top = Math.max(top, (at[k] ?? 0) + ceilingAt(s, x, z));
  }
  return top;
}

/**
 * Så høyt et Noclip-område går (m over gulvet der det står), med god margin – også lufta over terrassene og etasjene over: hullet i
 * byen der naboen står (view3d/zone-clip.js), og kledningen rundt naboen har taket CLAD over det.
 */
export function zoneRoof(level) {
  let top = level.height ?? 3;
  for (const c of level.ceilings) top = Math.max(top, c / 10);
  // Et landskap har bakker, saltak og ting (lykter, kiosker) som går høyere enn takene (Noclip 12: engen stakk opp over kledningen).
  if (isOutdoor(level)) {
    for (let z = 0; z < level.h; z++) for (let x = 0; x < level.w; x++) top = Math.max(top, ceilingAt(level, x, z));
    for (const house of houses(level)) top = Math.max(top, house.eave + house.rise);
  }
  for (const o of level.objects ?? []) {
    const size = OBJECTS[o.id]?.size;
    if (size) top = Math.max(top, floorAt(level, o.x, o.z) + size[1] * (o.scale ?? 1));
  }
  return top + 1 + (level.storeys?.length ?? 0) * 8;
}

/** Byen som en ring rundt et landskap: ingen hus nærmere enn RING fra kanten, ingen tårn under (man står på bakken). */
function ringSpec(room, origin) {
  const r = CITY_AROUND.RING;
  const seed = room.city?.seed ?? 0;
  return {
    ground: CITY_AROUND.RING_GROUND,
    keep: [[-r, -r, room.w + r, room.h + r]],
    blocks: [],
    origin: [origin[0] + seed * CITY_AROUND.SEED_STEP, origin[1]],
    ring: true,
  };
}

/**
 * Byen rundt rommet, eller null: { ground, keep, blocks, origin, top } som world/flight-city.js cityLayout tar (uten fly). Tårnet
 * (kind 1) går fra gatene opp til like under gulvet: rommet selv er etasjen. at: høyden til hver etasje (view3d/storeys.js).
 * level.city = false slår byen av, level.city = { seed } velger den (et annet sted i den samme byen).
 * o.origin: der rommet står i byen (Noclip: områdene på rad, view3d/zones.js), så naboene får de samme husene. o.near: naboene
 * [{ at: [dx, dy, dz], w, h, clad }] i rommets koordinater – de står på hvert sitt tårn, og ingen hus står der. clad: { top, cut, west }
 * kler naboen inn som et bygg opp til taket (top over gulvet), fra kanten til skjøten (x = cut) og åpent mot rommet: ellers så man
 * inn i den gjennom ytterveggene fra vinduene (veggene tegnes bare innenfra).
 */
export function cityAroundSpec(room, at = [0], { origin = [0, 0], near = [], span, open } = {}) {
  if (!room || room.flight || room.city === false) return null;
  if (isOutdoor(room)) return CITY_AROUND.OUTSIDE.includes(room.theme) ? ringSpec(room, origin) : null;
  if (CITY_AROUND.OTHER.includes(room.view ?? room.theme)) return null;
  const levels = Array.from({ length: storeyCount(room) }, (_, k) => storeyLevel(room, k));
  if (!levels.some(looksOut)) return null;
  const { w, h } = room;
  const seed = room.city?.seed ?? 0;
  const ground = CITY_AROUND.GROUND;
  const [sx0, sx1] = span ?? [0, w];
  const towers = [[[0, 0, 0], w, h], ...near.map((n) => [n.at, n.w, n.h])];
  const shellTop = roofOf(room, at) + 0.5;
  // Tårnene under rommet og naboene: i Noclip klippes både vårt eget tårn (span) og naboens tårn ved skjøten (cut),
  // ellers stakk naboens tårn 4 m inn i rommet og lå i samme plan som bassengveggene under vann (nivå 11).
  const towerBoxes = [
    [sx0, ground, 0, sx1, -0.05, h, 1],
    ...near.map(({ at: [x, y, z], w: tw, h: th, clad: c }) => [
      c && !c.west ? c.cut : x,
      ground,
      z,
      c?.west ? c.cut : x + tw,
      c ? y - 4.05 : y - 0.05,
      z + th,
      1,
    ]),
  ];
  const clad = near.filter((n) => n.clad).map(({ at: [x, y, z], w: tw, h: th, clad: { top, cut, west, gap } }) => {
    const box = [west ? x - CITY_AROUND.CLAD : cut, y - 4.05, z - CITY_AROUND.CLAD, west ? cut : x + tw + CITY_AROUND.CLAD, y + top + CITY_AROUND.CLAD, z + th + CITY_AROUND.CLAD, 1];
    box.open = west ? 1 : -1; // siden mot rommet har bare åpning der gangen går gjennom skjøten (world/flight-city-mesh.js)
    box.gap = gap ?? [y - 0.05, shellTop, 0, h];
    return box;
  });
  return {
    ground,
    keep: towers.map(([[x, , z], tw, th]) => [x, z, x + tw - 1, z + th - 1]),
    blocks: [...towerBoxes, ...clad],
    origin: [origin[0] + seed * CITY_AROUND.SEED_STEP, origin[1]],
    top: roofOf(room, at),
    shell: shellOf(room, shellTop, span, open), // rommets egen utside (world/city-shell.js); span: mellom skjøtene i Noclip
  };
}
