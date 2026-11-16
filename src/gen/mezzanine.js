// Mezzaninen (et fast nivå i Noclip, nivå MEZZANINE.DEPTH; gen/noclip-levels.js FIXED_LAYOUTS): en smal gang av gult Level 0
// langs alle fire veggene, høyt oppe i en stor, tom sal med høyt tak. Man kommer inn på mezzaninen og går hele veien rundt på den;
// vernet langs kanten (core/railings.js) holder en der, og det er ingen vei ned. Nede på gulvet står en seng der ekspeditøren fra
// butikken ligger og hviler (han som ble igjen – kassen er tom i slutten, gen/noclip-ending.js), én stol midt i salen vendt mot
// senga, som om noen har sittet der, og den høye ved hodeenden som en vakt (borte når man har sett ham og ser bort,
// view3d/tall-one.js). Brev 97 forteller om det (gen/letters-text-2.js).
// Gangene inn og ut (gen/zones.js) ligger oppe på mezzaninen: området har gulvet sitt FLOOR m under dem (zoneBase). Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { TIP } from '../core/object-tip.js';
import { yawFromDir } from '../core/spawn.js';
import { fillRect } from './util.js';
import { FACING } from '../core/object-pose.js';

/** Den av de fire retningene (rot) som peker mest mot (dx, dz). */
const facing = (dx, dz) => FACING.reduce((best, [fx, fz], k) => (fx * dx + fz * dz > FACING[best][0] * dx + FACING[best][1] * dz ? k : best), 0);

export const MEZZANINE = {
  DEPTH: 97,
  FLOOR: 5, // m: mezzaninen over gulvet i salen
  HEIGHT: 9, // m: taket over gulvet i salen
  WIDTH: 3, // ruter: mezzaninen
  SIZE: [64, 38], // ruter, med gangene i hver ende
  LAMP: 4, // ruter mellom lampene på mezzaninen
  HALL: 4, // ruter mellom lampene over salen
  HANG: 3.2, // m: lyset bakes som en søyle fra taket ned hit (world/lighting.js; ellers fra 8 m, og gulvet nede ble mørkt)
  NEAR: 5, // ruter fra kanten av mezzaninen til senga: man går forbi den et stykke unna
  BED: 0.5, // m: madrassen i senga (core/object-catalog-rooms.js double_bed), der ekspeditøren ligger
  FOG: 0.25, // ganget med temaets og stemningens tåke
  BRIGHT: 1.25,
};

/**
 * Nivået. margin: ruter i hver ende til gangene i Noclip (mezzaninen begynner der, så gangene inn og ut ender på den, uansett
 * hvilken rad de kommer i). rand velger hvor den høye står.
 */
export function mezzanineLevel(rand, name, { margin = 8 } = {}) {
  const { FLOOR, HEIGHT, WIDTH, SIZE: [w, h], LAMP, HALL, NEAR, BED } = MEZZANINE;
  const level = createLevel({ theme: 'backrooms', w, h, height: HEIGHT, name });
  const [x0, x1, z0, z1] = [margin, w - margin - 1, 1, h - 2]; // salen med mezzaninen rundt
  fillRect(level, x0, z0, x1, z1, TILE.FLOOR);
  const up = (x, z) => x < x0 + WIDTH || x > x1 - WIDTH || z < z0 + WIDTH || z > z1 - WIDTH;
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * w + x;
      level.ceilings[i] = HEIGHT * 10;
      if (up(x, z)) level.floors[i] = FLOOR * 10;
    }
  }
  // Lysene: langs midten av mezzaninen, og over salen hver HALL. rute (de henger høyt; tettere, ellers ble gulvet nede for mørkt).
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const ring = up(x, z) && (x === x0 + 1 || x === x1 - 1 || z === z0 + 1 || z === z1 - 1) && (x + z) % LAMP === 0;
      const hall = !up(x, z) && (x - x0) % HALL === 2 && (z - z0) % HALL === 2;
      if (ring || hall) level.lights[z * w + x] = LIGHT.ON;
    }
  }
  // Nede: senga et stykke ut mot en av langsidene (man går forbi den der oppe), med fotenden mot stolen midt i salen. Ekspeditøren
  // ligger på ryggen i den med hodet mot hodegavlen (tip BACK legger hodet mot −z, som gavlen; inBed: han står ikke «i» senga,
  // core/objects.js objectFits), urørlig (still). Den høye står ved hodeenden, på siden, og ser samme vei som senga: ut i salen.
  const [cx, cz] = [Math.floor((x0 + x1) / 2), Math.floor((z0 + z1) / 2)];
  const side = rand() < 0.5 ? -1 : 1;
  const bx = cx + side * (6 + Math.floor(rand() * 4));
  const bz = rand() < 0.5 ? z0 + WIDTH + NEAR : z1 - WIDTH - NEAR;
  const rot = facing(cx - bx, cz - bz);
  const [fx, fz] = FACING[rot];
  const guard = [bx - fx + fz * 2 * side, bz - fz - fx * 2 * side]; // ved hodeenden, to ruter til siden
  level.objects = [
    { id: 'double_bed', x: bx, z: bz, rot },
    { id: 'cashier', x: bx, z: bz, rot, tip: TIP.BACK, lift: BED, still: true, inBed: 'double_bed' },
    { id: 'woodenchair', x: cx, z: cz, rot: facing(bx - cx, bz - cz) },
    { id: 'tallone', x: guard[0], z: guard[1], rot, vanish: true },
  ];
  // Salen er utenfor rekkevidde for det som plasseres der man går (gen/tapes.js reachableCells: tingen i sperren, radioen, brevet).
  level.below = new Uint8Array(w * h);
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (!up(x, z)) level.below[z * w + x] = 1;
  level.spawn = { x: x0 + 1.5, z: h / 2, a: yawFromDir(1, 0) };
  // Klar luft og litt mer lys: man skal se over hele salen og ned på gulvet, også i den tette stemningen så langt inne.
  level.fog = MEZZANINE.FOG;
  level.bright = MEZZANINE.BRIGHT;
  level.hang = MEZZANINE.HANG; // lyset i salen bakes som fra lamper et stykke over gulvet (world/lighting.js), ellers var gulvet mørkt
  level.mezzanine = { floor: FLOOR, hall: [x0 + WIDTH, z0 + WIDTH, x1 - WIDTH, z1 - WIDTH] };
  return level;
}
