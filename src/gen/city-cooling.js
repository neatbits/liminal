// Nivå 75 i Noclip, inne i kjøletårnet (brev 75: «going in circles»): et av de hyperbolske kjøletårnene i betongbyen, sett innenfra.
// Man kommer gjennom et maskinrom i veggen og ut på en gangbro til et firkantet stillas som henger rundt hele tårnet, 16 m over
// bunnen. Skallet går opp i natta med et hull mot himmelen øverst (world/flight-city-lathe.js), nede ligger kjølefyllet i rader, og
// gangbroen ut er på motsatt side: man går rundt for å komme dit. Et vaktskur på stillaset er låst (gen/noclip-things.js lockDoor).
// Byen rundt: world/flight-city.js (level.flight uten fly). Ren logikk.
import { LIGHT, TILE } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { airLevel, room, opening, deck, put, each, slabUnder } from './city-kit.js';
import { CONCRETE_DRUM } from '../world/flight-city-landmarks.js';

export const COOLING = Object.freeze({
  W: 96, H: 64,
  FLOOR: 20, // dm: maskinrommene, broene og stillaset, i høyde med gangene (gen/city-levels.js)
  ROOF: 52, // dm: taket i maskinrommene (3,2 m over gulvet)
  GROUND: -14, // m: bunnen av tårnet (og gatene utenfor)
  CENTRE: [48.5, 32.5], // m: midt i tårnet
  WEST: [7, 26, 16, 38],
  EAST: [79, 26, 88, 38],
  BRIDGE_W: [17, 31, 27, 33],
  BRIDGE_E: [69, 31, 78, 33],
  RING: [28, 12, 68, 52], // stillaset: to ruter bredt rundt et hull
  HUT: [44, 7, 53, 11], // vaktskuret nord på stillaset, døra i (48, 11)
  // Skallet (y, radius) nedenfra: bredt nede, smalest i livet, litt utsvingt i toppen.
  PROFILE: [[-14, 36], [-4, 34], [2, 32.2], [12, 29.5], [24, 27], [36, 25.5], [46, 25.6], [56, 26.8], [64, 28]],
  BAND: [29, 35],
});

const m = (dm) => dm / 10;

/** Skallet med hull der maskinrommene står, bunnen, kjølefyllet i rader og søylene under stillaset. */
function tower(blocks, drums) {
  const { CENTRE: [cx, cz], GROUND, PROFILE, RING } = COOLING;
  const gap = Math.asin(6.8 / 32); // halve bredden på maskinrommet (z 26–39) sett fra midten
  const holes = [[Math.PI - gap, Math.PI + gap, -0.4, m(COOLING.ROOF) + 0.8], [-gap, gap, -0.4, m(COOLING.ROOF) + 0.8]];
  drums.push([cx, cz, PROFILE[0][1] - 0.5, GROUND, GROUND + 0.4, CONCRETE_DRUM]); // bunnen
  // Kjølefyllet: lave rader av plater over bunnen, innenfor skallet.
  for (let z = cz - 28; z <= cz + 28; z += 2.6) {
    const half = Math.sqrt(Math.max(0, 30 * 30 - (z - cz) ** 2));
    if (half > 4) blocks.push([cx - half, GROUND + 0.4, z - 0.12, cx + half, GROUND + 3.2, z + 0.12, 2]);
  }
  // Søylene under stillaset (fra bunnen til platen under gulvet), i hjørnene og midt på hver side.
  const [x0, z0, x1, z1] = RING;
  for (const [x, z] of [[x0, z0 + 0.4], [x1, z0 + 0.4], [x0, z1], [x1, z1], [(x0 + x1) / 2, z0 + 0.4], [(x0 + x1) / 2, z1], [x0, (z0 + z1) / 2 - 4], [x1, (z0 + z1) / 2 + 4]]) {
    blocks.push([x + 0.2, GROUND, z + 0.2, x + 1.0, -0.4, z + 1.0, 2]);
  }
  return { x: cx, z: cz, profile: PROFILE, holes };
}

/** 75: stillaset inne i kjøletårnet, om natta. */
export function coolingLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST, BRIDGE_W, BRIDGE_E, RING, HUT } = COOLING;
  const level = airLevel('basement', [W, H], m(ROOF), name); // kjelleren (gen/noclip-plan.js): betong, kaldt lys i maskinrommene
  level.variant = 'cold';
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 5 });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 5 });
  opening(level, [WEST[2], BRIDGE_W[1], WEST[2], BRIDGE_W[3]], FLOOR, ROOF);
  opening(level, [EAST[0], BRIDGE_E[1], EAST[0], BRIDGE_E[3]], FLOOR, ROOF);
  for (const r of [BRIDGE_W, BRIDGE_E]) deck(level, r, FLOOR);
  const [x0, z0, x1, z1] = RING;
  each(level, RING, (x, z) => { if (x <= x0 + 1 || x >= x1 - 1 || z <= z0 + 1 || z >= z1 - 1) deck(level, [x, z, x, z], FLOOR); });
  // Vaktskuret: et lite rom med dør ut på stillaset, og et lys som blafrer.
  room(level, HUT, { floor: FLOOR, ceil: 45, step: 0 });
  const door = [(HUT[0] + HUT[2]) >> 1, HUT[3]];
  level.tiles[door[1] * W + door[0]] = TILE.DOOR;
  setDoor(level, door[0], door[1], DOOR.CLOSED);
  level.lights[(HUT[1] + 2) * W + HUT[0] + 3] = LIGHT.FLICKER;
  const blocks = [];
  const drums = [];
  const shell = tower(blocks, drums);
  for (const r of [BRIDGE_W, BRIDGE_E, HUT, [x0, z0, x1, z0 + 1], [x0, z1 - 1, x1, z1], [x0, z0 + 2, x0 + 1, z1 - 2], [x1 - 1, z0 + 2, x1, z1 - 2]]) blocks.push(slabUnder(r));
  furnish(level);
  level.fog = 0.24; // dampen inne i tårnet
  level.bright = 1.1;
  level.scene = 'city-cooling'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = COOLING.BAND;
  level.flight = {
    floor: m(FLOOR), roof: m(ROOF), ground: COOLING.GROUND, halls: [WEST, EAST], blocks, drums, lathes: [shell],
    keep: [[12, -4, 84, 68]], // ingen hus inne i tårnet
  };
  level.spawn = { x: WEST[0] + 1.5, z: (COOLING.BAND[0] + COOLING.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Lyktene i hjørnene av stillaset, maskinrommene og skuret (der nøkkelen ikke er). */
function furnish(level) {
  const { RING: [x0, z0, x1, z1], HUT, WEST, EAST } = COOLING;
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) put(level, 'snowlamp', x, z, 0);
  put(level, 'snowlamp', x0, (z0 + z1) >> 1, 0);
  put(level, 'snowlamp', x1, (z0 + z1) >> 1, 0);
  put(level, 'trafficcone', x0 + 1, z0 + 9, 0);
  put(level, 'mopbucket', x1 - 1, z1 - 6, 0);
  put(level, 'desk', HUT[0] + 2, HUT[1] + 1, 0);
  put(level, 'desklamp', HUT[0] + 2, HUT[1] + 1, 0);
  put(level, 'filecabinet', HUT[2] - 1, HUT[1] + 1, 0);
  for (const [hx0, hz0, hx1, hz1] of [WEST, EAST]) {
    put(level, 'boiler', hx0 + 2, hz0 + 2, 0);
    put(level, 'fusebox', hx0 + 4, hz0 + 1, 0);
    put(level, 'metalshelf', hx1 - 1, hz1 - 1, 2);
    put(level, 'extinguisher', hx0 + 1, hz1 - 1, 2);
  }
}
