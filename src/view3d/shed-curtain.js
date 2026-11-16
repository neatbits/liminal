// Den mørke enden av skuret i landskapet i Noclip (view3d/zone-clip.js): ute i feltet er nabonivået skjult (ellers stod det der,
// sett utenfra over gjerdet), og gjennom en åpen skurdør så man da tvers gjennom skuret og ut i landskapet. Mens naboen er skjult,
// står det en mørk vegg der skjøten er, som enden av et skur; inne i skuret (mellom veggene, innenfor døra) er den borte, og naboen synes.
import * as THREE from 'three';

const COLOR = '#17150f';
const INSET = 0.02; // m innenfor skjøten: området klippes der (world/clip.js), og veggen skal ikke klippes bort

/** Veggen ved skjøten mot vest (west) eller øst i området zone (i landskapet), laget første gang. corridor: { row, rows, ceil }. */
export function shedCurtain(zone, west, corridor, x) {
  zone.curtains ??= {};
  const key = west ? 'west' : 'east';
  let mesh = zone.curtains[key];
  if (mesh?.parent === zone.world.group) return mesh;
  const { row, rows, ceil } = corridor;
  // Planet står i XY med forsiden mot +z: dreies så forsiden vender inn mot skuret og feltet.
  const g = new THREE.PlaneGeometry(rows + 2, ceil).translate(0, ceil / 2, 0).rotateY(west ? Math.PI / 2 : -Math.PI / 2);
  g.translate(west ? x + INSET : x - INSET, 0, row + rows / 2);
  mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: COLOR }));
  mesh.name = 'shedCurtain';
  zone.world.group.add(mesh);
  zone.curtains[key] = mesh;
  return mesh;
}
