// Klippingen av områdene i Noclip (view3d/zones.js) og hva som synes av naboene. Hvert område tegnes mellom skjøten inn og
// skjøten ut (world/clip.js). Står man i et landskap (under åpen himmel, core/terrain.js), ville naboene stått der, sett utenfra
// over gjerdet: da er de skjult, unntatt inne i skuret rundt gangen dit (gen/zones.js shedFront), og skuret har en mørk ende så lenge
// (view3d/shed-curtain.js). Bakken utenfor landskapet går under naboene, så den vises bare i området man er i.
import * as THREE from 'three';
import { clipWorld } from '../world/clip.js';
import { SEAM, seamWest, seamEast } from '../gen/zones.js';
import { SEAM_KINDS } from '../gen/seam-kinds.js';
import { isOutdoor } from '../core/terrain.js';
import { shedCurtain } from './shed-curtain.js';
import { zoneRoof } from '../world/city-around.js';

export const FAR = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e6); // klipper ingenting
// m øst for skjøten: der klippes begge områdene, så østsiden av karmen i døråpningen rett vest for skjøten (gen/zones.js corridor)
// bare tegnes av det vestre området – ellers lå begge områdenes flater i samme plan og flimret.
const PAST = 0.01;

/** Plassen til planene hvert område har: skjøten inn og ut (clipZone). */
export const zonePlanes = () => Array.from({ length: 2 }, () => FAR.clone());

/** Gangen fra området man står i (here, i origo) til naboen på den ene siden: { row, rows, ceil }. */
function corridorTo(here, west) {
  const kind = SEAM_KINDS[west ? here.seams.inn : here.seams.out];
  return { row: west ? here.entry : here.exit, rows: kind.rows, ceil: kind.ceil / 10 };
}

/**
 * Planene i verdens koordinater for område nr. i, når man står i område nr. c (here). Kalles når et område bygges og etter
 * hvert bytte.
 */
export function clipZone(zone, i, here, c) {
  const [ox] = zone.offset;
  const [west, east] = zone.planes;
  if (zone.entry !== null) west.set(new THREE.Vector3(1, 0, 0), -(ox + seamWest() + PAST));
  if (!zone.last) east.set(new THREE.Vector3(-1, 0, 0), ox + seamEast(zone.level) + PAST);
  zone.world.setOuterGround?.(zone === here);
  if (!zone.clipped) clipWorld(zone.world, zone.planes);
  zone.clipped = true;
}

/**
 * Er man inne i skuret rundt gangen inn (west) eller ut av landskapet – mellom veggene, innenfor døra? Da synes naboen hel (og bakken
 * utenfor landskapet skjules: den ville gått gjennom gulvet der). Ellers er den skjult: utenfor skuret ville den stått der, sett utenfra
 * – også rett utenfor skurveggen (før telte raden utenfor veggen som inne, og nabonivået sto midt i landskapet).
 */
function inShed(here, west, x, z) {
  const { row, rows } = corridorTo(here, west);
  const into = west ? SEAM.S + 1 - x : x - (here.level.w - SEAM.S - 1); // m innenfor fronten av skuret (døra står i fronten)
  return into > 0 && z >= row && z <= row + rows;
}

/** Hullet i byen går så høyt (world/city-around.js zoneRoof; kledningen rundt naboen har taket litt over). */
function zoneTop(zone) {
  zone.top ??= zoneRoof(zone.level);
  return zone.top;
}

/**
 * Byen under flyturen (Noclip 39, world/flight-city-mesh.js, og nivåene man går i byen) går hundrevis av meter ut, også dit nabonivåene står: der den synes
 * sammen med dem, får den et hull der hvert av dem er. Den synes også fra naboene, gjennom salene (ellers var det tomt ut fra
 * balkongen sett fra gangen).
 */
function cityAround(list, here) {
  // Flere områder kan ha byen (flyturen, nivåene man går i byen, gen/city-levels.js, og alle med vinduer ut mot den,
  // world/city-around.js): bare én av dem tegnes – den der man er, ellers den første naboen som synes. To byer oppå hverandre ville
  // gått gjennom hverandre.
  // Byen som en ring rundt et landskap henger sammen med bakken utenfor det (begge er 'groundFar'): den synes bare derfra, ellers
  // ville åsene stukket opp gjennom gulvet i naboen.
  const cities = list.filter((zone) => zone?.world?.city && (zone === here || !isOutdoor(zone.level)));
  const flight = cities.includes(here) ? here : cities.find((zone) => zone.world.group.visible);
  for (const zone of cities) if (zone !== flight) zone.world.setOuterGround?.(false);
  if (!flight) return;
  const shown = flight === here || flight.world.group.visible;
  if (flight !== here) flight.world.setOuterGround?.(shown);
  if (!shown) return;
  const holes = [];
  for (const zone of list) {
    if (!zone?.world || zone === flight || !zone.world.group.visible || !zone.offset) continue;
    const [dx, dy, dz] = [zone.offset[0] - flight.offset[0], (zone.y ?? 0) - (flight.y ?? 0), zone.offset[1] - flight.offset[1]];
    // Bare den delen naboen tegner selv (mellom skjøtene), trukket 5 cm inn fra skjøten så verken skallet eller
    // kledningen på x = cut havner akkurat på kanten av discard-hullet i shaderen (som ellers ga GPU-flimmer).
    const HOLE_INSET = 0.05;
    const [x0, x1] = [zone.entry !== null ? seamWest() + HOLE_INSET : 0, zone.last ? zone.level.w : seamEast(zone.level) - HOLE_INSET];
    holes.push([dx + x0, dy - 4, dz, dx + x1, dy + zoneTop(zone), dz + zone.level.h]);
  }
  flight.world.city.setHoles(holes);
}

/** Hver ramme: i et landskap synes bare naboene, og bare fra skuret (se inShed); ellers alltid, hele. (x, z): der man står. */
export function showNeighbours(list, c, x, z) {
  const here = list[c];
  const open = isOutdoor(here.level) || !!here.level.flight; // flyturen (Noclip 39): byen rundt, naboene ville hengt i lufta
  let inside = false;
  list.forEach((zone, i) => {
    if (!zone?.world || zone === here) return;
    const near = open && Math.abs(i - c) === 1;
    // Ute synes bare naboen, og bare fra skuret: områdene lenger unna ville stått i disen bak kaien (havet, nivå 78).
    const shown = !open || (near && inShed(here, i < c, x, z));
    zone.world.group.visible = shown;
    // Bakken utenfor et landskap (world/outdoor-ground.js) går hundrevis av meter ut, og åsene ville stukket opp gjennom gulvet
    // i nivåene ved siden av: den synes bare når man står i landskapet selv.
    if (isOutdoor(zone.level)) zone.world.setOuterGround?.(false);
    if (near && shown) inside = true;
  });
  // Inne i skuret synes naboen hel, og bakken utenfor landskapet ville gått under den (som en flate oppe i et basseng der).
  if (open && !here.level.flight) here.world?.setOuterGround?.(!inside); // byen under flyturen står der alltid
  cityAround(list, here);
  // Ute i feltet, med naboen skjult (eller ikke laget ennå): en mørk ende i skuret, så man ikke ser gjennom det (view3d/shed-curtain.js).
  if (!open || !here.world) return;
  for (const west of [true, false]) {
    if (west ? here.entry === null : here.last) continue;
    const next = list[c + (west ? -1 : 1)];
    const hidden = !next?.world || !inShed(here, west, x, z);
    shedCurtain(here, west, corridorTo(here, west), west ? seamWest() : seamEast(here.level)).visible = hidden;
  }
}
