// Nivå 38 i Noclip, modellbyen (brev 38: «THE ROOMS ARE NOT RANDOM. THEY ARE REMEMBERED. SOMEONE IS REMEMBERING THEM BADLY»): en
// utstillingshall høyt oppe i et tårn i et nyåpnet, tomt kjøpesenter (mall:opening), der den nye bydelen vises fram som
// arkitektmodeller av betongbyen på hvite bord – én stor modell midt i salen og fire mindre rundt, med ganger imellom (bordene:
// citymodel, world/props-model-city.js). Sørsiden er åpen ut mot den ekte byen, som ikke stemmer helt med modellen. Midt i den store
// modellen står én tomt tom; tårnet som manglet står på gulvet ved siden av, og en stol står vendt mot tomta. Byen rundt:
// world/flight-city.js (level.flight uten fly). Ren logikk.
import { airLevel, room, opening, put, KIT } from './city-kit.js';

export const MODEL = Object.freeze({
  W: 100, H: 52,
  FLOOR: 20, // dm: salen, i høyde med gangene (gen/city-levels.js)
  ROOF: 62, // dm: taket (4,2 m over gulvet)
  HALL: [7, 6, 80, 44], // tegnekontoret, åpent mot sør
  EAST: [81, 14, 92, 34],
  TABLE: 4, // m: ett modellbord (OBJECTS.citymodel)
  // Modellene: [x0, z0, bord på langs, bord på tvers] – den store i midten først, så fire mindre.
  MODELS: [[30, 16, 5, 3], [14, 9, 2, 2], [14, 31, 2, 2], [60, 9, 3, 2], [60, 31, 2, 2]],
  GONE: [2, 1], // bordet i den store modellen (kolonne, rad) der tomta står tom: midt i modellen
  BAND: [20, 28],
});

const m = (dm) => dm / 10;

/** Bordene: { x, z, v } – ruten bordet står i (midten ligger i x + 0,5) og varianten; v ≥ 1000 er bordet med den tomme tomta. */
export function modelTables() {
  const { MODELS, TABLE, GONE } = MODEL;
  const out = [];
  MODELS.forEach(([x0, z0, nx, nz], k) => {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const v = k * 16 + j * nx + i;
      const gone = k === 0 && i === GONE[0] && j === GONE[1];
      out.push({ x: x0 + i * TABLE + 2, z: z0 + j * TABLE + 2, v: gone ? 1000 + v : v });
    }
  });
  return out;
}

/** Tårnene utenfor i sør (den ekte byen), og et tårn i nord som salen står i. */
function city(blocks) {
  const G = KIT.GROUND;
  const { HALL, ROOF } = MODEL;
  blocks.push([HALL[0], m(ROOF) + 0.58, HALL[1], HALL[2] + 1, 92, HALL[3] + 1, 0]);
  blocks.push([12, G, 58, 34, 70, 80, 0], [42, G, 62, 62, 104, 86, 0], [70, G, 56, 96, 60, 78, 0]);
  return [[0, 44, 100, 56]];
}

/** 38: modellbyen i utstillingshallen, åpningsdagen uten folk. */
export function modelLevel(rand, name) {
  const { W, H, FLOOR, ROOF, HALL, EAST } = MODEL;
  const level = airLevel('mall', [W, H], m(ROOF), name); // kjøpesenteret (gen/noclip-plan.js)
  level.variant = 'opening';
  level.covered = true; // tårnet fortsetter over salen: ingen glasskuppel i taket (core/mall-roof.js)
  room(level, HALL, { floor: FLOOR, ceil: ROOF, step: 4, open: 'S' });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 4 });
  opening(level, [HALL[2], 22, EAST[0], 26], FLOOR, ROOF);
  for (const t of modelTables()) put(level, 'citymodel', t.x, t.z, 0, { v: t.v });
  const blocks = [];
  const keep = city(blocks);
  furnish(level);
  level.fog = 0.1;
  level.bright = 1.25;
  level.scene = 'city-model'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = MODEL.BAND;
  level.flight = { floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND, halls: [HALL, EAST], blocks, keep };
  level.spawn = { x: HALL[0] + 1.5, z: (MODEL.BAND[0] + MODEL.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Salgsdisken og benkene langs nordveggen, palmer, og ved den tomme tomta: tårnet på gulvet og en stol vendt mot den. */
function furnish(level) {
  const { HALL: [hx0, hz0, hx1, hz1], MODELS: [[bx0, bz0, , bnz]], GONE, TABLE, EAST } = MODEL;
  put(level, 'receptiondesk', 40, hz0 + 2, 0); // salgskontoret for de nye leilighetene
  put(level, 'deskbell', 40, hz0 + 2, 0);
  for (let x = hx0 + 6, k = 0; x < hx1 - 6; x += 8, k++) {
    if (Math.abs(x - 40) < 5) continue;
    put(level, k % 2 ? 'pottedpalm' : 'mallbench', x, hz0 + 1, 0);
  }
  for (let z = hz0 + 4; z < hz1 - 4; z += 6) {
    if (z >= MODEL.BAND[0] && z <= MODEL.BAND[1]) continue; // åpningen mot øst
    put(level, z % 12 < 6 ? 'mallbench' : 'pottedpalm', hx1 - 1, z, 1);
  }
  for (let z = hz0 + 3; z < MODEL.BAND[0] - 1; z += 4) put(level, 'stanchion', hx0 + 4, z, 1); // køen som aldri kom
  put(level, 'pottedplant', EAST[2] - 1, EAST[1] + 1, 0);
  put(level, 'trashcan', EAST[0] + 2, EAST[3] - 1, 0);
  // Den tomme tomta: tårnet står på gulvet i gangen nord for den store modellen, stolen i gangen sør for den, vendt mot tomta.
  const gx = bx0 + GONE[0] * TABLE + 2;
  put(level, 'modeltower', gx + 1, bz0 - 1, 0);
  put(level, 'cafechair', gx, bz0 + bnz * TABLE + 1, 2);
  for (const [x, z] of [[hx0 + 4, hz1 - 3], [hx1 - 4, hz1 - 3], [46, hz1 - 2]]) put(level, 'pottedpalm', x, z, 0);
}
