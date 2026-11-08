// Klippingen av områdene i Noclip (view3d/zones.js) og hva som synes av naboene. Hvert område tegnes mellom skjøten inn og
// skjøten ut (world/clip.js). Står man i et landskap (under åpen himmel, core/terrain.js), ville naboene stått der, sett utenfra
// over gjerdet: da er de skjult, unntatt inne i skuret rundt gangen dit og rett foran døra (gen/zones.js shedFront) – og da
// tegnes bare tverrsnittet av gangen. Bakken utenfor landskapet går under naboene, så den vises bare i området man er i.
import * as THREE from 'three';
import { clipWorld } from '../world/clip.js';
import { SEAM, seamWest, seamEast } from '../gen/zones.js';
import { SEAM_KINDS, LIFT } from '../gen/seam-kinds.js';
import { isOutdoor } from '../core/terrain.js';

export const FAR = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e6); // klipper ingenting
const DOORSTEP = 2.5; // m foran døra i skuret der naboen fortsatt synes (man ser inn gjennom gangen)

/** Plassen til planene hvert område har: skjøten inn og ut, og tre som klipper naboene ned til gangen (clipZone). */
export const zonePlanes = () => Array.from({ length: 5 }, () => FAR.clone());

/** Gangen fra området man står i (here, i origo) til naboen på den ene siden: { row, rows, ceil }. */
function corridorTo(here, west) {
  const kind = SEAM_KINDS[west ? here.seams.inn : here.seams.out];
  return { row: west ? here.entry : here.exit, rows: kind.rows, ceil: kind.ceil / 10 };
}

/**
 * Planene i verdens koordinater for område nr. i, når man står i område nr. c (here). Kalles når et område bygges og etter
 * hvert bytte; tverrsnittet av gangen (prism) settes hver ramme av showNeighbours.
 */
export function clipZone(zone, i, here, c) {
  const [ox] = zone.offset;
  const [west, east] = zone.planes;
  if (zone.entry !== null) west.set(new THREE.Vector3(1, 0, 0), -(ox + seamWest()));
  if (!zone.last) east.set(new THREE.Vector3(-1, 0, 0), ox + seamEast(zone.level));
  prism(zone, null);
  zone.world.setOuterGround?.(zone === here);
  if (!zone.clipped) clipWorld(zone.world, zone.planes);
  zone.clipped = true;
}

/** Naboen klippet ned til tverrsnittet av gangen dit (corridor), eller ikke (null). */
function prism(zone, corridor) {
  const [, , zLo, zHi, top] = zone.planes;
  if (!corridor) {
    for (const p of [zLo, zHi, top]) p.copy(FAR);
    return;
  }
  const { row, rows, ceil } = corridor;
  zLo.set(new THREE.Vector3(0, 0, 1), -(row - 1));
  zHi.set(new THREE.Vector3(0, 0, -1), row + rows + 1);
  top.set(new THREE.Vector3(0, -1, 0), ceil + LIFT + 0.5);
}

/**
 * Hvor man står i forhold til gangen inn (west) eller ut av landskapet: 'in' inne i skuret (naboen synes hel – ellers ville
 * gulvet utenfor tverrsnittet manglet, og bakken utenfor landskapet synes der), 'step' rett foran døra (bare tverrsnittet:
 * ellers stod naboen der, sett utenfra), ellers null (skjult).
 */
function inShed(here, west, x, z) {
  const { row, rows } = corridorTo(here, west);
  if (z < row - 1 || z > row + rows + 1) return null;
  const into = west ? SEAM.S + 1 - x : x - (here.level.w - SEAM.S - 1); // m innenfor fronten av skuret (døra står i fronten)
  return into > 0 ? 'in' : into > -DOORSTEP ? 'step' : null;
}

/** Hver ramme: i et landskap synes naboene bare fra skuret (se inShed); ellers alltid, hele. (x, z): der man står. */
export function showNeighbours(list, c, x, z) {
  const here = list[c];
  const open = isOutdoor(here.level);
  let inside = false;
  list.forEach((zone, i) => {
    if (!zone?.world || zone === here) return;
    const near = open && Math.abs(i - c) === 1;
    const where = near ? inShed(here, i < c, x, z) : 'in';
    zone.world.group.visible = where !== null;
    prism(zone, where === 'step' ? corridorTo(here, i < c) : null);
    if (near && where === 'in') inside = true;
  });
  // Inne i skuret synes naboen hel, og bakken utenfor landskapet ville gått under den (som en flate oppe i et basseng der).
  if (open) here.world?.setOuterGround?.(!inside);
}