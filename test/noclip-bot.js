// Roboten som går gjennom Noclip (test/noclip-bot-*.test.js): på hvert nivå går den fra inngangen til nivåets ting (sperren,
// gen/noclip-gates.js), «bruker» den når den er nær nok (GATE_VIEW.REACH), og går ut gjennom døren og gangen videre – med
// spillets egen gange og kollisjon (view3d/walker.js, world/collision.js), ikke bare rutenettet. Den åpner vanlige dører (E),
// kryper i krypegangene og går ikke gjennom låste dører (gen/noclip-things.js). Veien finnes i rutenettet (gen/zone-paths.js);
// står den fast i STUCK sekunder, eller når den ikke tingen, er det en feil: { depth, what, at }.
import { TILE, getTile } from '../src/core/level.js';
import { DOOR, doorInfo, setDoor } from '../src/core/doors.js';
import { getTheme } from '../src/core/themes.js';
import { objectPose } from '../src/core/object-pose.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { carriedLevel } from '../src/gen/city-cablecar.js'; // taubanen (91): kabinen bærer en over løpet
import { SEAM_KINDS } from '../src/gen/seam-kinds.js';
import { blocked, open, stepOk, footShare, FOOT_SHARE } from '../src/gen/zone-paths.js';
import { Walker } from '../src/view3d/walker.js';
import { diveCeilingAt } from '../src/core/dive.js';
import { GATE_VIEW } from '../src/view3d/noclip-gate.js';

const DT = 1 / 30;
export const BOT = { STUCK: 4, NEAR: 0.3, OPEN: 1.6, AROUND: 6, RETRY: 4 };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Korteste vei i rutenettet fra (sx, sz) til en rute der goal(i) er sann: [rute, …] eller null. */
function route(level, stop, [sx, sz], goal) {
  const { w, h } = level;
  const prev = new Int32Array(w * h).fill(-2);
  const rails = new Map();
  const start = sz * w + sx;
  prev[start] = -1;
  const queue = [start];
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    if (goal(i)) {
      const path = [];
      for (let j = i; j !== -1; j = prev[j]) path.push(j);
      return path.reverse();
    }
    const [cx, cz] = [i % w, Math.floor(i / w)];
    for (const [dx, dz] of DIRS) {
      const [nx, nz] = [cx + dx, cz + dz];
      const j = nz * w + nx;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h || prev[j] !== -2 || !open(level, nx, nz, stop) || !stepOk(level, rails, cx, cz, dx, dz)) continue;
      prev[j] = i;
      queue.push(j);
    }
  }
  return null;
}

/** Går veien med spillets gange. Returnerer null når den kom fram, ellers rutene der den stod fast. */
function walk(level, walker, path, theme) {
  const { w } = level;
  const input = { forward: 1, strafe: 0, running: false, jumping: false, diving: false, consumeLook: () => [0, 0] };
  let k = 1;
  let since = 0;
  while (k < path.length) {
    const [tx, tz] = [(path[k] % w) + 0.5, Math.floor(path[k] / w) + 0.5];
    // Dørene på veien: åpnes når man er nær (som E), unntatt de låste.
    for (const j of path.slice(k, k + 3)) {
      const [x, z] = [j % w, Math.floor(j / w)];
      if (getTile(level, x, z) !== TILE.DOOR || Math.hypot(x + 0.5 - walker.x, z + 0.5 - walker.z) > BOT.OPEN) continue;
      const info = doorInfo(level, x, z);
      if (info && info.state !== DOOR.OPEN && info.state !== DOOR.NONE) setDoor(level, x, z, DOOR.OPEN);
    }
    const here = getTile(level, Math.floor(walker.x), Math.floor(walker.z));
    walker.wantDown = here === TILE.CRAWL || getTile(level, tx - 0.5, tz - 0.5) === TILE.CRAWL;
    const under = path.slice(k, k + 3).some((j) => diveCeilingAt(level, j % w, Math.floor(j / w)) !== null)
      || diveCeilingAt(level, Math.floor(walker.x), Math.floor(walker.z)) !== null;
    input.diving = under && (!walker.diving || walker.diveEye > -1.35);
    input.jumping = !under && walker.diving;
    walker.yaw = Math.atan2(-(tx - walker.x), -(tz - walker.z));
    walker.update(DT, input, level, theme);
    since += DT;
    if (Math.hypot(tx - walker.x, tz - walker.z) < BOT.NEAR) {
      k++;
      since = 0;
    } else if (since > BOT.STUCK) return { x: +walker.x.toFixed(2), z: +walker.z.toFixed(2), toward: [tx - 0.5, tz - 0.5] };
  }
  return null;
}

/** Fri sikt fra (x, z) til tingen: ingen vegg eller søyle på veien (de siste 0,45 m er tingen selv, også på en vegg). */
function clearTo(level, x, z, p) {
  const d = Math.hypot(p.x - x, p.z - z);
  for (let s = 0; s < d - 0.45; s += 0.1) {
    const t = getTile(level, Math.floor(x + ((p.x - x) * s) / d), Math.floor(z + ((p.z - z) * s) / d));
    if (t === TILE.WALL || t === TILE.PILLAR) return false;
  }
  return true;
}

/** Går rett mot tingen i høyst 3 s: true når den er nær nok til å bruke den (GATE_VIEW.REACH, som view3d/noclip-gate.js). */
function approach(level, walker, p, theme) {
  const input = { forward: 1, strafe: 0, running: false, jumping: false, consumeLook: () => [0, 0] };
  for (let t = 0; t < 3; t += DT) {
    if (Math.hypot(walker.x - p.x, walker.z - p.z) < GATE_VIEW.REACH - 0.05) return true;
    walker.yaw = Math.atan2(-(p.x - walker.x), -(p.z - walker.z));
    walker.update(DT, input, level, theme);
  }
  return false;
}

/** Ett nivå: { depth, ok, fails: [{ what, at }] }. */
export function runLevel(index) {
  const depth = index + 1;
  const zone = makeZone({ index, letter: index });
  const level = carriedLevel(zone.level);
  const theme = getTheme(level.theme);
  const fails = [];
  const locks = new Set(level.locks ?? []);
  // Det som stenger: faste gjenstander og låste dører – men ikke krypegangene (blocked regner dem som stengt; roboten kryper).
  const stop = new Set([...blocked(level)].filter((i) => level.tiles[i] !== TILE.CRAWL));
  for (const i of locks) stop.add(i);
  const walker = new Walker();
  const inMid = Math.floor(((SEAM_KINDS[zone.seams?.inn]?.rows ?? SEAM.ROWS) - 1) / 2);
  const from = index ? [SEAM.S / 2 + 1.5, zone.entry + inMid + 0.5] : [level.spawn.x, level.spawn.z];
  walker.reset(level, { x: from[0], z: from[1], a: 0 });
  const cell = () => [Math.floor(walker.x), Math.floor(walker.z)];
  // Det meste av området skal nås til fots, ikke ligge på et platå uten vei opp (gen/zone-paths.js footShare).
  // Flyturen (gen/flight.js): lufta mellom salene er «gulv» uten vei ned – den regnes ikke.
  const share = level.flight ? 1 : footShare(level, index ? [SEAM.S + 0.5, zone.entry + inMid + 0.5] : from);
  if (share < FOOT_SHARE) fails.push({ what: `only ${Math.round(share * 100)} % of the floor reachable on foot`, at: from });
  // Står den fast mot noe rutenettet ikke ser (en skliestøtte), går den rundt: ruten den ikke kom til, regnes som stengt.
  const go = (what, goal, extra = stop) => {
    const around = new Set(extra);
    for (let k = 0; k <= BOT.AROUND; k++) {
      const path = route(level, around, cell(), goal);
      if (!path) return fails.push({ what: `${what}: no way in the grid`, at: cell() }), false;
      const stuck = walk(level, walker, path, theme);
      if (!stuck) return true;
      if (k === BOT.AROUND) return fails.push({ what: `${what}: stuck`, at: stuck }), false;
      around.add(stuck.toward[1] * level.w + stuck.toward[0]);
    }
    return false;
  };
  // Tingen: til en rute nær nok, og så nær nok med kroppen.
  const token = level.gate ? level.objects.find((o) => o.gate === level.gate.depth) : null;
  const door = level.gate?.door;
  const doorStop = new Set(stop);
  if (door !== undefined) doorStop.add(door); // låst til tingen er brukt
  // På et galleri (gen/galleries.js, et dekke): rutenettet ser ikke dekkene, så veien dit sjekkes av galleritestene.
  const deck = token && level.decks[token.z * level.w + token.x] > 0;
  if (token && !deck) {
    const p = objectPose(level, token);
    // En rute omtrent innen rekkevidde og med fri sikt (ikke gjennom en vegg), så rett mot tingen (som en spiller som går helt
    // inntil) til den er nær nok for E.
    // tried: ruter der den ikke kom nær nok (et lavt gjerde imellom, som sikten ikke ser): da går den rundt, som en spiller.
    const tried = new Set();
    const near = (i) => {
      const [x, z] = [(i % level.w) + 0.5, Math.floor(i / level.w) + 0.5];
      return !tried.has(i) && Math.hypot(x - p.x, z - p.z) < GATE_VIEW.REACH + 0.6 && clearTo(level, x, z, p);
    };
    // Bak en låst dør: hent nøkkelen først (gen/noclip-things.js lockDoor), så er døren åpen.
    if (!route(level, doorStop, cell(), near)) {
      for (const key of level.objects.filter((o) => o.id === 'key' && locks.has(o.opens))) {
        const k = objectPose(level, key);
        if (!go('to the key', (i) => Math.hypot((i % level.w) + 0.5 - k.x, Math.floor(i / level.w) + 0.5 - k.z) < GATE_VIEW.REACH + 0.6, doorStop)) break;
        doorStop.delete(key.opens);
        stop.delete(key.opens);
      }
    }
    for (let k = 0; !fails.length && k < BOT.RETRY; k++) {
      if (!go('to the gate item', near, doorStop)) break;
      const [x, z] = cell();
      if (approach(level, walker, p, theme)) break;
      if (k === BOT.RETRY - 1) fails.push({ what: 'gate item out of reach', at: [+walker.x.toFixed(2), +walker.z.toFixed(2)], item: token.id });
      tried.add(z * level.w + x);
    }
  }
  // Ut: gjennom døren (nå åpen) og gangen videre.
  // Hvilken som helst rad i gangens vestre kolonne: i den smale gangen står sperredøren i den nederste raden (gen/noclip-gates.js).
  const rows = SEAM_KINDS[zone.seams?.out]?.rows ?? SEAM.ROWS;
  const atWayOut = (i) => i % level.w === level.w - SEAM.S && Math.floor(i / level.w) - zone.exit >= 0 && Math.floor(i / level.w) - zone.exit < rows;
  // Flyturen: til flyet, og så (flyturen selv prøves i test/flight.test.js) videre fra landingsbalkongen.
  const f = level.flight?.plane && level.flight; // bynivåene (gen/city-levels.js) har byen, men ikke fly
  if (f && !fails.length && go('to the plane', (i) => Math.hypot((i % level.w) + 0.5 - f.plane.x, Math.floor(i / level.w) + 0.5 - f.plane.z) < 1.5)) {
    walker.reset(level, { x: (f.landing[0] + f.landing[2] + 1) / 2, z: f.landing[1] + 2.5, a: 0 });
  }
  if (!fails.length) go('to the way out', atWayOut);
  return { depth, ok: !fails.length, fails };
}
