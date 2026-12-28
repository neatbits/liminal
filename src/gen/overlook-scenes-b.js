// Tre av utsiktsnivåene i andre halvdel av Noclip: det tømte bassenget (52), gymsalen (65) og pakkehallen (66). Gjenstandene er i
// core/object-catalog-halls.js. Ren logikk (ingen three.js).
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { basketSpots } from '../core/court.js';
import { buildOverlook, safeAdd, fillWater, addBlock, paintBelow, facing } from './overlook-kit.js';
import { trimHall } from './hall-trim.js';

/** Bassenget på 52: dekket rundt det tomme bassenget ligger DECK over bunnen (m), RIM ruter bredt. */
export const BASIN = { DECK: 2.8, RIM: 3 };
/** Båndene på 66: radene (z), farten (m/s, minus mot vest) og avstanden mellom eskene (m). BAYS: der de går i dagen, mellom gangbroene. */
export const BELTS = { LANES: [[13, 0.55], [19, -0.4], [25, 0.7]], BAYS: [[11, 21], [25, 41], [45, 55]], GAP: 5 };

export const OVERLOOK_B = {
  // 52 (pool:deep) – Det tømte bassenget (brev 52: lysene er under). En bro midt mellom to like bassenger: i sør når vannet opp, i nord er
  // det borte, og lyset fra bunnen skinner rett opp i taket.
  52(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'pool', variant: 'deep', w: 76, h: 46, floor: 5.5, height: 13.0,
      shape: (x, z, { cx, cz }) => Math.abs(z - cz) <= 1 || ([-14, 0, 14].some((d) => Math.abs(x - cx - d) <= 2) && Math.abs(z - cz) <= 3),
      fog: 0.24, bright: 1.0, hang: 4.0, poolGlow: '#1ca8c8', hallLamp: 0, ...opts, name,
    });
    const { DECK, RIM } = BASIN;
    const south = b.cz + 2;
    fillWater(level, b.x0, south, b.x1, b.z1, 28);
    addBlock(level, b.x0, b.z0, b.x1, b.cz - 2, DECK * 10);
    const dry = [b.bx0 + RIM - 1, b.z0 + RIM, b.bx1 - RIM + 1, b.cz - 5];
    addBlock(level, ...dry, 0);
    paintBelow(level, b.x0, b.z0, b.x1, b.cz - 2, FINISH.TILES);
    level.openEdges = rimEdges(level, dry); // en bassengkant har ikke rekkverk
    // Lysene i bunnen, i rader som de sorte stripene man svømmer etter.
    for (let z = dry[1] + 2; z <= dry[3] - 1; z += 4) for (let x = dry[0] + 2; x <= dry[2] - 1; x += 6) safeAdd(level, { id: 'basinlight', x, z, rot: 0 });
    for (const x of [dry[0] + 5, dry[2] - 5]) safeAdd(level, { id: 'poolladder', x, z: dry[1], rot: 0 });
    // Det som fløt, ligger der vannet la det fra seg.
    for (const [dx, dz] of [[-6, 4], [-4, 5], [9, 9]]) safeAdd(level, { id: 'dryduck', x: b.cx + dx, z: dry[1] + dz, rot: (dx + 8) & 3 });
    safeAdd(level, { id: 'plasticchair', x: b.cx + 3, z: dry[1] + 7, rot: 2 });
    for (const dx of [-18, -10, 10, 18]) safeAdd(level, { id: 'deckchair', x: b.cx + dx, z: b.z0 + 1, rot: 0 });
    safeAdd(level, { id: 'lifeguard', x: b.cx, z: b.z0 + 1, rot: 0 });
    // I sør det samme på vannet: ringene ligger helt stille ved siden av hverandre.
    for (let k = 0; k < 5; k++) safeAdd(level, { id: k % 2 ? 'ringpink' : 'ringyellow', x: b.cx + k * 3 - 6, z: b.cz + 10, rot: 0, vista: { kind: 'bob', phase: k * 1.25 } });
    for (const [dx, dz] of [[-21, 9], [-7, 9], [7, 9], [21, 9], [-21, 17], [-7, 17], [7, 17], [21, 17]]) level.tiles[(b.cz + dz) * level.w + b.cx + dx] = TILE.PILLAR;
    for (const dz of [5, 8, 12, 15]) safeAdd(level, { id: 'lanerope', x: b.cx, z: b.cz + dz, rot: 0, v: 40 });
    trimHall(level, [b.x0, b.z0, b.x1, b.z1], { from: 6, step: 8 });
    return level;
  },

  // 65 (school:old) – Gymsalen (brev 65: ikke følg summingen dit den er høyest). Tomme tribuner, og en rist midt på banen der ballene har
  // samlet seg, som om den puster inn.
  65(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'school', variant: 'old', w: 62, h: 40, floor: 4.5, height: 10.0, shape: (x, z, { z1 }) => z > z1 - 3,
      fog: 0.2, bright: 1.55, hallLamp: 0, ...opts, name,
    });
    const court = [b.x0 + 3, b.z0 + 5, b.x1 - 3, b.z1 - 3];
    paintBelow(level, b.x0, b.z0, b.x1, b.z1, FINISH.COURT);
    paintBelow(level, b.x0, b.z0, b.x1, court[1] - 1, FINISH.TILES);
    const cz = (court[1] + court[3]) >> 1;
    const lines = { id: 'courtlines', x: b.cx, z: cz, rot: 0, v: 1 };
    safeAdd(level, lines);
    for (const { x, z, face } of basketSpots(level, lines)) safeAdd(level, { id: 'hoopstand', x: Math.floor(x) - Math.sign(b.cx - x), z: Math.floor(z), rot: face ?? facing(b.cx - x, 0) });
    for (let x = b.x0 + 5; x <= b.x1 - 4; x += 4) safeAdd(level, { id: 'bleacher', x, z: b.z0, rot: 0 });
    safeAdd(level, { id: 'scoreboard', x: b.cx, z: b.z0, rot: 0, lift: 5 });
    safeAdd(level, { id: 'gymvent', x: b.cx, z: cz, rot: 0 });
    // Ballene: tett inntil risten, og noen på vei.
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4, r = 2.3 + (k / 26) ** 2 * 7;
      safeAdd(level, { id: 'basketball', x: Math.floor(b.cx + 0.5 + Math.cos(a) * r), z: Math.floor(cz + 0.5 + Math.sin(a) * r * 0.8), rot: 0, fixed: true });
    }
    // Tre løse basketballer oppe på galleriet for langskudd ned i kurvene.
    for (const dx of [-5, 0, 5]) safeAdd(level, { id: 'basketball', x: b.cx + dx, z: b.z1 - 1, rot: 0 });
    for (const x of [b.x0 + 4, b.x1 - 4]) safeAdd(level, { id: 'softslab', x, z: b.z1 - 5, rot: 1 });
    // Rader med lamper over banen; bare de over risten er helt mørke.
    for (let z = court[1] + 2; z <= court[3] - 1; z += 6) for (let x = b.x0 + 6; x <= b.x1 - 5; x += 6) {
      const near = Math.hypot(x - b.cx, z - cz) < 5;
      level.lights[z * level.w + x] = near ? LIGHT.BROKEN : LIGHT.ON;
    }
    for (let x = b.x0 + 5; x <= b.x1 - 4; x += 8) level.lights[(b.z0 + 4) * level.w + x] = LIGHT.ON; // over tribunen
    trimHall(level, [b.x0, b.z0, b.x1, b.z1], { from: 3, step: 6, pilasters: false });
    return level;
  },

  // 66 (supermarket:wholesale) – Pakkehallen (brev 66: «Thank you for shopping with us»): gangbroen svinger seg over tre bånd som fortsatt
  // går, med esker til noen, gjennom skannere og ut gjennom veggen.
  66(rand, name, opts) {
    const { LANES, BAYS, GAP } = BELTS;
    const { level, box: b } = buildOverlook({
      theme: 'supermarket', variant: 'wholesale', w: 67, h: 40, floor: 4.5, height: 10.0,
      shape: (x, z) => {
        const [inn, out] = [x >= BAYS[0][1] + 1 && x < BAYS[1][0], x > BAYS[1][1] && x < BAYS[2][0]];
        if (z >= 29 && z <= 31) return x < BAYS[1][0] || x > BAYS[1][1];
        if (z >= 6 && z <= 8) return x > BAYS[0][1] && x < BAYS[2][0];
        return (inn || out) && z >= 6 && z <= 31;
      },
      fog: 0.2, bright: 1.1, hallLamp: 0, ...opts, name,
    });
    for (const [z, speed] of LANES) {
      const [from, to] = [BAYS[0][0] + 0.5, BAYS[2][1] + 0.5];
      const line = { z0: z + 0.5, z1: z + 0.5, x0: speed > 0 ? from : to, x1: speed > 0 ? to : from };
      for (const [a, e] of BAYS) for (let x = a; x <= e; x += 2) safeAdd(level, { id: x === a || x === e ? 'conveyorgate' : 'conveyor', x, z, rot: 0 });
      for (let d = 2 + (z % 3); d < to - from; d += GAP) {
        const x = Math.floor(line.x0 + Math.sign(speed) * d);
        if (!BAYS.some(([a, e]) => x > a + 1 && x < e - 1)) continue; // under gangbroen eller i en skanner
        safeAdd(level, { id: d % 2 ? 'cardbox' : 'cardboxbig', x, z, rot: 0, vista: { kind: 'belt', ...line, speed: Math.abs(speed), phase: Math.abs(x + 0.5 - line.x0) } });
      }
    }
    // Pallreolene langs veggene, pallene som venter ved båndene, og kontoret til den som skulle passet på.
    for (let x = b.x0 + 5, n = 0; x <= b.x1 - 4; x += 3, n++) {
      safeAdd(level, { id: 'palletracktall', x, z: b.z0 + 1, rot: 0, v: n % 3 });
      safeAdd(level, { id: 'palletracktall', x, z: b.z1 - 1, rot: 2, v: (n + 1) % 3 });
    }
    for (const [x, z, v] of [[13, 16, 0], [19, 22, 1], [28, 16, 2], [29, 16, 0], [38, 22, 1], [33, 29, 2], [35, 29, 0], [31, 33, 1], [47, 16, 1], [52, 22, 0], [53, 28, 2]]) safeAdd(level, { id: 'palletstack', x, z, rot: 0, v });
    for (const [id, x, z, rot] of [['desk', 27, 33, 0], ['officechair', 27, 32, 0], ['luggagecart', 36, 16, 1], ['mopbucket', 15, 28, 0], ['shoppingcart', 39, 29, 1]]) safeAdd(level, { id, x, z, rot });
    for (const z of [4, 10, 16, 22, 28, 34]) for (let x = b.x0 + 5; x <= b.x1 - 4; x += 6) {
      const i = z * level.w + x;
      if (level.below[i]) level.lights[i] = z === 34 && x > b.cx + 6 ? LIGHT.BROKEN : LIGHT.ON;
    }
    trimHall(level, [b.x0, b.z0, b.x1, b.z1], { from: 7, step: 6, pilasters: false });
    return level;
  },
};

/** Kantene rundt et senket rektangel, fra dekket og inn («x,z,dx,dz», core/railings.js openEdges). */
function rimEdges(level, [x0, z0, x1, z1]) {
  const out = [];
  for (let x = x0; x <= x1; x++) out.push(`${x},${z0 - 1},0,1`, `${x},${z1 + 1},0,-1`);
  for (let z = z0; z <= z1; z++) out.push(`${x0 - 1},${z},1,0`, `${x1 + 1},${z},-1,0`);
  return out;
}
