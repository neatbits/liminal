// Flere planløsninger i Poolrooms (valgt i gen/layouts.js, ikke i Noclip: gen/noclip-levels.js LAYOUT_ORDER): konkurransehallen
// med baner, startpaller og tribune, badehuset med garderober, dusjer, boblebad, badstuer og fotbad, og strandbassenget der dybden
// øker sakte fra stranden, med bølgesklien. Vannflaten ligger alltid i samme høyde, så det som varierer, er dybden. Ren logikk.
import { TILE, getTile, DEPTH_MIN, DEPTH_MAX } from '../core/level.js';
import { randInt } from '../core/rng.js';
import { fillZone } from '../core/zones.js';
import { placeStairs } from '../core/stairs.js';
import { addSlide, slidePath, SLIDE_COLORS } from '../core/slides.js';
import { frame, carve, flood, raise, corridorRows } from './floorplan.js';
import { put } from './furnish-sets.js';
import { rotOf } from './room-tools.js';

const at = (level, [x, z]) => z * level.w + x;

/** Konkurransehallen: et langt basseng med baner på to meter, banetau, startpaller, stupegrop i den dype enden og en tribune. */
export function competition(ctx, rect) {
  const { level, rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  carve(ctx, rect);
  const lanes = Math.max(4, Math.min(8, Math.floor((V - 9) / 2)));
  const [v0, v1] = [3, 3 + lanes * 2 - 1];
  const u0 = 4;
  let u1 = Math.min(U - 4, u0 + 49); // 50 m der det er plass, ellers så langt det går
  if ((u1 - u0) % 2) u1--; // et oddetall ruter: tauene står midt i bassenget
  const length = u1 - u0 + 1;
  flood(ctx, f.box(u0, v0, u1, v1), 2);
  flood(ctx, f.box(u1 - Math.min(6, Math.floor(length / 4)) + 1, v0, u1, v1), DEPTH_MAX); // stupegropen (stupebrettene: gen/diving.js)
  const along = f.along(1);
  const um = (u0 + u1) / 2;
  for (let k = 1; k < lanes; k++) {
    const [x, z] = f.at(um, v0 + 2 * k);
    level.objects.push({ id: 'lanerope', x, z, rot: along[0] ? 0 : 1, v: length }); // langs bassenget (world/props-pool.js)
  }
  for (let k = 0; k < lanes; k++) put(level, 'startblock', ...f.at(u0 - 1, v0 + 1 + 2 * k), rotOf(along));
  // Tribunen: tre trinn på 0,4 m langs den ene langsiden, med benker som vender mot bassenget.
  const rows = Math.min(3, V - 2 - (v1 + 3));
  for (let r = 0; r < rows; r++) {
    const v = v1 + 3 + r;
    const cells = [];
    for (let u = u0; u <= u1; u++) cells.push(at(level, f.at(u, v)));
    fillZone(level, 'floor', cells, 0.4 * (r + 1));
    for (let u = u0 + 2; u < u1 - 1; u += 5) put(level, 'indoorbench', ...f.at(u, v), rotOf(f.across(-1)));
  }
  raise(ctx, rect, 7 + randInt(rand, 0, 20) / 10);
}

/**
 * Badehuset: rader av små rom langs gangene – garderober, dusjrom, boblebad og badstuer – og fotbad på tvers av gangene.
 * Rommene møbleres etter funksjonen (gen/furnish-baths.js, garderobene som på skolen).
 */
export function bathhouse(ctx, rect) {
  const { level, rand } = ctx;
  const kinds = ['changing', 'showers', 'plunge', 'showers', 'sauna', 'plunge', 'changing'];
  const first = level.plan.length;
  const rooms = corridorRows(ctx, rect, { room: 4, width: [3, 5], kind: (r) => kinds[Math.floor(r() * kinds.length)] });
  // corridorRows noterer rommene i samme rekkefølge som den returnerer dem.
  rooms.forEach(({ rect: r, door }, i) => {
    const kind = level.plan[first + i]?.kind;
    // Avstanden innover fra døren, målt bare på tvers av rommet (døren står i langveggen mot gangen).
    const acrossZ = door[1] < r.z0 || door[1] > r.z1;
    const cells = [];
    for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) cells.push([x, z, acrossZ ? Math.abs(z - door[1]) : Math.abs(x - door[0])]);
    if (kind === 'plunge') { // boblebadet: alt unntatt raden innenfor døren
      const water = cells.filter(([, , d]) => d >= 2);
      for (const [x, z] of water) level.tiles[z * level.w + x] = TILE.WATER;
      fillZone(level, 'depth', water.map(([x, z]) => z * level.w + x), 1.1);
    } else if (kind === 'sauna') { // trinnene mot bakveggen
      for (const [x, z, d] of cells) if (d >= 3) fillZone(level, 'floor', [z * level.w + x], d >= 4 ? 0.8 : 0.4);
    }
  });
  // Fotbad: grunt vann tvers over gangene, hver sjuende rute.
  const inRoom = (x, z) => rooms.some(({ rect: r }) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
  const f = frame(rect);
  for (let u = 5; u < f.U - 5; u += 7) {
    for (let v = 0; v < f.V; v++) {
      const [x, z] = f.at(u, v);
      if (getTile(level, x, z) === TILE.FLOOR && !inRoom(x, z)) flood(ctx, { x0: x, z0: z, x1: x, z1: z }, DEPTH_MIN);
    }
  }
}

/** Strandbassenget: én stor hall der dybden øker sakte fra stranden (0,3 m, det grunneste) til den dype enden (3 m), et par øyer og bølgesklien. */
export function beach(ctx, rect) {
  const { level, rand } = ctx;
  level.waves = 1; // svake dønninger mot stranden (world/swell.js; Waves i editoren)
  const f = frame(rect);
  const { U, V } = f;
  carve(ctx, rect);
  const shore = randInt(rand, 4, 6);
  const end = U - 3;
  // Brede trinn på 0,3 m (som i badeland), ikke en kant for hver rute.
  const depthAt = (u) => Math.round(Math.round((DEPTH_MIN + (DEPTH_MAX - DEPTH_MIN) * ((u - shore) / (end - shore)) ** 1.4) / 0.3) * 3) / 10;
  for (let u = shore; u <= end; u++) flood(ctx, f.box(u, 1, u, V - 2), depthAt(u));
  // Øyer der det er grunt nok til å vasse: to og to ruter tørt gulv.
  for (let n = Math.max(1, Math.floor((U * V) / 450)); n > 0; n--) {
    const [u, v] = [randInt(rand, shore + 3, Math.floor((shore + end) / 2)), randInt(rand, 3, V - 5)];
    carve(ctx, f.box(u, v, u + 1, v + 1));
  }
  const height = waveSlide(ctx, f, shore, depthAt);
  raise(ctx, rect, Math.max(6, height + 3));
}

/**
 * Bølgesklien fra en plattform på stranden (2,4 eller 3 m) ut i vannet der det er minst en meter dypt, med trapp opp langs
 * siden. Prøver flere steder på tvers; returnerer plattformens høyde, eller 0 når den ikke fikk plass.
 */
function waveSlide(ctx, f, shore, depthAt) {
  const { level, rand } = ctx;
  const { U, V } = f;
  const height = rand() < 0.5 ? 2.4 : 3;
  const steps = Math.round(height / 0.6);
  const out = Math.max(2 + 10, ...Array.from({ length: U }, (_, u) => u).filter((u) => u > shore && depthAt(u) < 1)) + 1;
  if (out > U - 3) return 0;
  const colors = Object.keys(SLIDE_COLORS);
  for (const vc of [Math.floor(V / 2), 3, V - 4 - steps, Math.floor(V / 3)]) {
    if (vc - 1 < 1 || vc + 1 + steps > V - 2) continue;
    const deck = [];
    for (let u = 0; u <= 2; u++) for (let v = vc - 1; v <= vc + 1; v++) deck.push(at(level, f.at(u, v)));
    const stairs = Array.from({ length: steps }, (_, k) => f.at(1, vc + 2 + k));
    const touched = [...deck, ...stairs.map((c) => at(level, c))];
    if (touched.some((i) => level.tiles[i] !== TILE.FLOOR)) continue;
    const saved = touched.map((i) => [i, level.tiles[i], level.floors[i], level.meta[i]]);
    fillZone(level, 'floor', deck, height);
    placeStairs(level, stairs[steps - 1], stairs[0]);
    addSlide(level, [f.at(2, vc), f.at(out, vc)], 'wave', rand() < 0.5 ? 'green' : colors[Math.floor(rand() * colors.length)]);
    if (!slidePath(level, level.slides[level.slides.length - 1]).problem) return height;
    level.slides = level.slides.slice(0, -1); // fikk ikke plass: alt tilbake
    for (const [i, t, fl, m] of saved) [level.tiles[i], level.floors[i], level.meta[i]] = [t, fl, m];
  }
  return 0;
}
