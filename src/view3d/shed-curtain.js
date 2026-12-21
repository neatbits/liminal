// Den mørke enden av skuret i landskapet i Noclip (view3d/zone-clip.js): ute i feltet er nabonivået skjult (ellers stod det der,
// sett utenfra over gjerdet), og gjennom en åpen skurdør så man da tvers gjennom skuret og ut i landskapet. Mens naboen er skjult,
// står det en mørk vegg der skjøten er, som enden av et skur; inne i skuret (mellom veggene, innenfor døra) er den borte, og naboen synes.
import * as THREE from 'three';
import { floorAt } from '../core/heights.js';

const COLOR = '#17150f';
// m innenfor skjøten: området klippes der (world/clip.js), og veggen skal ikke klippes bort. Ikke 0,02: der ligger dørbladet og
// karmen i døra ved skjøten, og flatene flimret om hverandre.
const INSET = 0.03;

/** Veggen ved skjøten mot vest (west) eller øst i området zone (i landskapet), laget første gang. corridor: { row, rows, ceil }. */
export function shedCurtain(zone, west, corridor, x) {
  zone.curtains ??= {};
  const key = west ? 'west' : 'east';
  let mesh = zone.curtains[key];
  if (mesh?.parent === zone.world.group) return mesh;
  const { row, rows, ceil } = corridor;
  // Gangen ligger ikke alltid på 0: på flyturen (Noclip 39) er den løftet opp til gulvet i salene (gen/zones.js zoneBase), og
  // veggen stod da under gangen, så man så rett ut i byen gjennom enden. Den går fra gangens gulv (litt under) til over taket.
  const level = zone.level;
  const col = west ? 0 : level.w - 1;
  let base = -Infinity;
  for (let z = row; z < row + rows; z++) base = Math.max(base, floorAt(level, col, z));
  if (!Number.isFinite(base)) base = 0;
  const g = new THREE.PlaneGeometry(rows + 2, ceil + 1).translate(0, ceil / 2, 0).rotateY(west ? Math.PI / 2 : -Math.PI / 2);
  g.translate(west ? x + INSET : x - INSET, base, row + rows / 2);
  mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: COLOR }));
  mesh.name = 'shedCurtain';
  zone.world.group.add(mesh);
  zone.curtains[key] = mesh;
  return mesh;
}
