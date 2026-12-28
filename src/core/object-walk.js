// Gjenstander man kan gå på (katalogens `walk`, f.eks. stupebrettet): en stripe langs midten av
// gjenstanden, fra bakenden til tuppen, med et trinn bak (`climb` m der flaten stiger fra gulvet til
// `top`). Gange og kollisjon (world/collision.js, view3d/walker.js) bruker høyden herfra. `bounce` er en trampoline: duken gir
// etter når man står på den, og man spretter høyt (view3d/walker.js TRAMPOLINE). Ren logikk.
import { OBJECTS } from './object-catalog.js';
import { FACING, poser } from './object-pose.js';
import { TILE, getTile, WATER_SURFACE } from './level.js';
import { groundAt } from './heights.js';

// Den som svømmer, har kroppen i vannflaten, ikke på bunnen: så langt under (m) og hodet så langt over.
export const SWIM_BODY = { DOWN: 1.2, UP: 0.35 };

/** Stripene i rommet: { x, z, fx, fz, len, half, y, top, climb, spring } (midtpunkt, retning fram, …). */
function strips(level) {
  const out = [];
  let pose = null;
  for (const o of level.objects ?? []) {
    const walk = OBJECTS[o.id]?.walk;
    if (!walk) continue;
    pose ??= poser(level);
    const p = pose(o);
    const [fx, fz] = FACING[p.rot];
    out.push({ x: p.x, z: p.z, fx, fz, len: fx ? p.w : p.d, half: walk.width / 2, y: p.y, top: walk.top, climb: walk.climb ?? 0, spring: !!walk.spring, bounce: !!walk.bounce });
  }
  return out;
}

/** Avstand fra bakenden langs stripen (u) og ut til siden (v) for punktet (x, z). */
function local(s, x, z) {
  const dx = x - s.x;
  const dz = z - s.z;
  return [dx * s.fx + dz * s.fz + s.len / 2, Math.abs(dx * s.fz - dz * s.fx)];
}

/** Høyden på stripen u meter fra bakenden (over gulvet gjenstanden står på). */
const heightAt = (s, u) => (u < s.climb ? (s.top * u) / s.climb : s.top);

/**
 * Den høyeste gangflaten under punktet (x, z) som ikke ligger høyere enn `reach`, som
 * { y, spring, bounce } – eller null. spring: et stupebrett (man hopper høyere fra det); bounce: en trampoline.
 */
export function objectGround(level, x, z, reach = Infinity) {
  let best = null;
  if (!level.objects?.length) return best;
  for (const s of strips(level)) {
    const [u, v] = local(s, x, z);
    if (u < 0 || u > s.len || v > s.half) continue;
    const y = s.y + heightAt(s, u);
    if (y <= reach && (!best || y > best.y)) best = { y, spring: s.spring, bounce: s.bounce };
  }
  return best;
}

/**
 * Bokser [x0, z0, x1, z1] for den delen av gangflatene i ruten (cx, cz) som ligger for høyt til å gå
 * rett opp på fra høyden base (mer enn stepUp over). Er man over flaten, eller den over hodet, er
 * den ingen hindring. Svømmer man (under vannflaten i en vannrute), regnes kroppen i flaten (SWIM_BODY): en brygge stenger,
 * et stupebrett svømmer man under.
 */
export function walkBlockers(level, cx, cz, base, stepUp, body, diving = false) {
  const out = [];
  if (!level.objects?.length) return out;
  const inPool = getTile(level, cx, cz) === TILE.WATER;
  let top = base + body;
  if (!diving && inPool && base <= 0.05) {
    // climbBase returnerer 0 i vann så man kommer opp på kanten; faktisk hodehøyde følger bunnen eller svømmeflaten.
    const floor = groundAt(level, cx + 0.5, cz + 0.5, base);
    top = Math.max(floor + body, WATER_SURFACE + SWIM_BODY.UP);
    if (floor + body < WATER_SURFACE) base = WATER_SURFACE - SWIM_BODY.DOWN;
  }
  for (const s of strips(level)) {
    // Et stupebrett (spring) henger fritt over vannet i høyden s.y + s.top: man svømmer og dykker rett under det.
    const low = s.spring && inPool ? s.y + s.top - 0.12 : s.y;
    if (s.y + s.top <= base + stepUp || low >= top) continue;
    const rise = base + stepUp - s.y; // høyeste del av trinnet man kommer opp på
    const u0 = rise <= 0 ? 0 : (s.climb * rise) / s.top;
    // Hjørnene i verden: bakenden + fram u, ± til siden.
    const px = -s.fz;
    const pz = s.fx;
    const at = (u, v) => [s.x + s.fx * (u - s.len / 2) + px * v, s.z + s.fz * (u - s.len / 2) + pz * v];
    const [ax, az] = at(u0, -s.half);
    const [bx, bz] = at(s.len, s.half);
    const box = [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)];
    if (box[0] < cx + 1 && box[2] > cx && box[1] < cz + 1 && box[3] > cz) out.push(box);
  }
  return out;
}
