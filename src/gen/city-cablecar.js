// Nivå 91 i Noclip, taubanen (brev 91: «My feet know the way now»): en stasjon i toppen av et tårn i betongbyen i morgengryet, med
// innsjekking, sperrer og en tavle med én avgang. Kabinen henger ved perrongen bak vernet; E tar en inn, den går 63 m over kløften
// mellom tårnene til stasjonen på den andre siden, og E slipper en ut på perrongen der (view3d/cable-car.js flytter den og en selv). Under er det bare lufta ned
// til gatene. Byen rundt: world/flight-city.js (level.flight uten fly). Ren logikk.
import { airLevel, room, put, KIT } from './city-kit.js';
import { carriedMetro } from './city-metro.js';

export const CABLE = Object.freeze({
  W: 128, H: 48,
  FLOOR: 20, // dm: stasjonene, i høyde med gangene (gen/city-levels.js); kabinen henger med gulvet her
  ROOF: 90, // dm: taket i stasjonene (vaieren og hjulhusene er under det)
  WEST: [7, 11, 30, 35], // perrongen i øst (x = 30, åpen mot kløften)
  EAST: [97, 11, 120, 35], // perrongen i vest (x = 97)
  LANE: [31, 22, 96, 24], // rutene kabinen går over (lufta)
  DOCK: [32.5, 95.5], // m: midten av kabinen ved hver stasjon (2,7 m lang, rett utenfor vernet)
  CAB: [1.35, 0.77], // m: halve lengden og bredden (modellen cable_car, core/object-catalog-seam.js)
  Z: 23.5, // m: midt i løpet
  CABLE_Y: 7.45, // m: vaieren (2 m gulv + 5,45 m opp til løpehjulet på opphenget)
  BAND: [20, 26],
});

const m = (dm) => dm / 10;

/** Tårnene langs kløften, vaierne, hjulhusene inne i stasjonene og tårnene stasjonene står på (de kommer fra halls). */
function city(blocks) {
  const { LANE, Z, CABLE_Y } = CABLE;
  const G = KIT.GROUND;
  blocks.push(
    [34, G, -14, 58, 74, 14, 0], [62, G, -18, 92, 96, 13, 0], // nord for kløften
    [36, G, 34, 60, 88, 62, 0], [66, G, 34, 90, 60, 64, 0], // sør for kløften
  );
  for (const dz of [0, -3.5]) blocks.push([26, CABLE_Y - 0.05 - (dz ? 0.2 : 0), Z + dz - 0.04, 101, CABLE_Y + 0.05 - (dz ? 0.2 : 0), Z + dz + 0.04, 2]);
  // Hjulhusene der vaierne snur, under taket i hver stasjon.
  blocks.push([25, CABLE_Y - 0.6, Z - 5, 29, CABLE_Y + 0.9, Z + 1.5, 2], [98, CABLE_Y - 0.6, Z - 5, 102, CABLE_Y + 0.9, Z + 1.5, 2]);
  return [[LANE[0], LANE[1] - 4, LANE[2], LANE[3] + 4]];
}

/** 91: taubanen mellom to tårn i daggry. */
export function cablecarLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST, LANE, DOCK, CAB, Z } = CABLE;
  const level = airLevel('airport', [W, H], m(ROOF), name); // flyplassen (gen/noclip-plan.js): innsjekking og ventesal
  level.variant = 'dawn';
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 6, open: 'E' });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 6, open: 'W' });
  const blocks = [];
  const keep = city(blocks);
  // Kabinen: midten i (DOCK[0], Z), med gulvet i høyde med perrongen; man går inn og ut med E (vernet står langs kanten).
  put(level, 'cablecab', Math.floor(DOCK[0]), Math.floor(Z), 0, { off: [DOCK[0] - Math.floor(DOCK[0]) - 0.5, 0], lift: m(FLOOR), moves: true, cable: true });
  level.cable = { lane: [LANE[0], LANE[1], LANE[2] + 1, LANE[3] + 1], dock: [...DOCK], z: Z, half: [...CAB], y: m(FLOOR) };
  furnish(level);
  level.fog = 0.14;
  level.bright = 1.15;
  level.scene = 'city-cablecar'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = CABLE.BAND;
  level.flight = { floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND, halls: [WEST, EAST], blocks, keep };
  level.spawn = { x: WEST[0] + 1.5, z: (CABLE.BAND[0] + CABLE.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Innsjekkingen, sperrene, tavla og ventebenkene i vest; benkene og trallene i øst. */
function furnish(level) {
  const [wx0, wz0, wx1, wz1] = CABLE.WEST;
  const [ex0, ez0, ex1, ez1] = CABLE.EAST;
  put(level, 'checkin', wx0 + 6, wz0 + 3, 0);
  put(level, 'checkin', wx0 + 10, wz0 + 3, 0);
  put(level, 'fids', wx0 + 14, wz0 + 1, 0);
  put(level, 'departureboard', wx1 - 6, wz0 + 1, 0);
  for (const z of [wz0 + 7, wz0 + 9]) for (let x = wx0 + 5; x <= wx0 + 13; x += 2) put(level, 'stanchion', x, z, 0);
  for (const z of [wz1 - 7, wz1 - 4]) for (const x of [wx0 + 6, wx0 + 10, wx0 + 14]) put(level, 'airportseats', x, z, 0);
  put(level, 'turnstile', wx1 - 4, 20, 1);
  put(level, 'turnstile', wx1 - 4, 26, 1);
  put(level, 'trashcan', wx1 - 2, wz0 + 4, 0);
  put(level, 'pottedplant', wx0 + 1, wz1 - 1, 0);
  for (const x of [ex0 + 6, ex0 + 10]) put(level, 'airportseats', x, ez1 - 4, 2);
  put(level, 'luggagecart', ex0 + 4, ez0 + 4, 1);
  put(level, 'fids', ex1 - 8, ez0 + 1, 0);
  put(level, 'pottedplant', ex1 - 1, ez0 + 1, 0);
  put(level, 'trashcan', ex0 + 3, ez1 - 2, 0);
}

/**
 * Nivået slik man kommer gjennom det med kabinen (testene, roboten): løpet er et gulv i perronghøyde, som om kabinen bar en hele
 * veien. T-banen på nivå 3 likedan (gen/city-metro.js carriedMetro). Andre nivåer kommer tilbake uendret.
 */
export function carriedLevel(level) {
  if (level.metro) return carriedMetro(level);
  if (!level.cable) return level;
  const [x0, z0, x1, z1] = level.cable.lane;
  const [floors, below] = [level.floors.slice(), level.below.slice()];
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) [floors[z * level.w + x], below[z * level.w + x]] = [Math.round(level.cable.y * 10), 0];
  return { ...level, floors, below };
}
