// Klippingen av områdene i Noclip (view3d/zones.js) og hva som synes av naboene. Hvert område tegnes mellom skjøten inn og
// skjøten ut (world/clip.js). Står man i et landskap (under åpen himmel, core/terrain.js), ville naboene stått der, sett utenfra
// over gjerdet: da er de skjult, unntatt inne i skuret rundt gangen dit (gen/zones.js shedFront), og skuret har en mørk ende så lenge
// (view3d/shed-curtain.js). Bakken utenfor landskapet går under naboene, så den vises bare i området man er i.
import * as THREE from 'three';
import { clipWorld } from '../world/clip.js';
import { SEAM, seamWest, seamEast } from '../gen/zones.js';
import { SEAM_KINDS } from '../gen/seam-kinds.js';
import { isOutdoor } from '../core/terrain.js';
import { openRoof, skyCell } from '../core/sky-cells.js';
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
function cityAround(list, here, c) {
  // Flere områder kan ha byen (flyturen, nivåene man går i byen, gen/city-levels.js, og alle med vinduer ut mot den,
  // world/city-around.js): bare én av dem tegnes – den der man er, ellers nærmeste synlige nabo (høyst 1 unna, siden et
  // område 2 unna ikke har oss i near/clad og ellers ville satt kledningen sin rett tvers over skjøten).
  // Byen som en ring rundt et landskap henger sammen med bakken utenfor det (begge er 'groundFar'): den synes bare derfra, ellers
  // ville åsene stukket opp gjennom gulvet i naboen.
  const cities = list.filter((zone, i) => zone?.world?.city && (zone === here || (!isOutdoor(zone.level) && Math.abs(i - c) <= 1)));
  const flight = cities.includes(here) ? here : cities.find((zone) => zone.world.group.visible);
  for (const zone of list) if (zone?.world?.city && zone !== flight) zone.world.setOuterGround?.(false);
  if (!flight) return;
  const shown = flight === here || flight.world.group.visible;
  if (flight !== here) flight.world.setOuterGround?.(shown);
  if (!shown) return;
  const holes = [];
  for (const zone of list) {
    if (!zone?.world || zone === flight || !zone.world.group.visible || !zone.offset) continue;
    const [dx, dy, dz] = [zone.offset[0] - flight.offset[0], (zone.y ?? 0) - (flight.y ?? 0), zone.offset[1] - flight.offset[1]];
    // Bare på skjøten som faktisk grenser mot flight trekkes hullet 5 cm inn (så kledningen/skallet på x = cut ikke havner
    // akkurat på discard-kanten og flimrer). På den andre siden av naboen utvides hullet litt så tilstøtende nabo-hull overlapper
    // rent over skjøten uten en 10 cm betongsprekke mellom dem (f.eks. nivå 15 ↔ 16 sett med byen fra nivå 14).
    const HOLE_INSET = 0.05;
    const HOLE_OVER = 0.2;
    const westTrim = dx > 0 ? HOLE_INSET : -HOLE_OVER;
    const eastTrim = dx < 0 ? HOLE_INSET : -HOLE_OVER;
    const [x0, x1] = [zone.entry !== null ? seamWest() + westTrim : 0, zone.last ? zone.level.w : seamEast(zone.level) - eastTrim];
    holes.push([dx + x0, dy - 4, dz, dx + x1, dy + zoneTop(zone), dz + zone.level.h]);
  }
  flight.world.city.setHoles(holes);
}

/** Hver ramme: naboene skjules ute i landskap og når man står/flyr ute under åpen himmel (terrasse/bydekk/over byen), unntatt gjennom skur-/gangdøra. */
export function showNeighbours(list, c, x, z, yaw = 0, y = null) {
  const here = list[c];
  const outdoor = isOutdoor(here.level);
  const cx = Math.floor(x), cz = Math.floor(z);
  const inGrid = cx >= 0 && cz >= 0 && cx < here.level.w && cz < here.level.h;
  const aboveRoof = !!here.level.flight && y !== null && y > here.level.flight.roof;
  const underSky = !inGrid || aboveRoof || skyCell(here.level, cz * here.level.w + cx);
  // I by-/flynivåer og terrassenivåer skjules naboene bare når man faktisk er ute under åpen himmel — inne i hallene synes hele neste nivå gjennom døra.
  const open = outdoor || ((!!here.level.flight || openRoof(here.level) !== null) && underSky);
  const lookX = -Math.sin(yaw); // +1 mot øst, -1 mot vest
  let hideOuter = false;
  list.forEach((zone, i) => {
    if (!zone?.world || zone === here) return;
    const near = open && Math.abs(i - c) === 1;
    const west = i < c;
    const shown = !open || (near && inShed(here, west, x, z));
    zone.world.group.visible = shown;
    // Bakken utenfor et landskap (world/outdoor-ground.js) går hundrevis av meter ut, og åsene ville stukket opp gjennom gulvet
    // i nivåene ved siden av: den synes bare når man står i landskapet selv.
    if (isOutdoor(zone.level)) zone.world.setOuterGround?.(false);
    // Skjul bakken/byen rundt enga bare når man står INNE i skuret OG ser inn mot nabonivået —
    // ser man ut av skurdøra mot enga, skal åsene og byen alltid synes!
    if (near && inShed(here, west, x, z) && (west ? lookX < -0.15 : lookX > 0.15)) hideOuter = true;
  });
  if (outdoor) here.world?.setOuterGround?.(!hideOuter);
  cityAround(list, here, c);
  // Ute i feltet, med naboen skjult (eller ikke laget ennå): en mørk ende i skuret, så man ikke ser gjennom det (view3d/shed-curtain.js).
  if ((!outdoor && !here.level.flight) || !here.world) return;
  for (const west of [true, false]) {
    if (west ? here.entry === null : here.last) continue;
    const next = list[c + (west ? -1 : 1)];
    const hidden = !next?.world || (open && !inShed(here, west, x, z));
    shedCurtain(here, west, corridorTo(here, west), west ? seamWest() : seamEast(here.level)).visible = hidden;
  }
}
