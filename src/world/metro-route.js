// T-banen på nivå 3 i Noclip (gen/city-metro.js): vogna går fra stasjonen under bakken inn i en mørk tunnel, står der en god stund
// mens lysene i tunnelen glir forbi utenfor og det rister (man merker ikke at den står), hopper i mørket over til den andre tunnelen
// og ruller ut på stasjonen ute i byen. Her er rutetabellen (hvor vogna er etter t sekunder), gjerdet (hvor man kan stå: perrongen,
// midtgangen og døråpningene) og ristingen. view3d/metro-ride.js bruker dem. Ren logikk.

export const RIDE = Object.freeze({
  V: 10, // m/s: farten i tunnelen
  ACCEL: 1.6, // m/s²: ut fra stasjonen
  BRAKE: 1.8, // m/s²: inn på stasjonen
  TUNNEL: 40, // s i mørket
  BOARD: 2.5, // s inne i vogna før dørene lukkes
  DOORS: 1.6, // s: dørene åpnes eller lukkes
  WAIT: 1.2, // s fra dørene er lukket til den går
  WALL: 0.06, // m: veggene i vogna
  SLIDE: 0.78, // m: hvor langt et dørblad glir til siden (world/object-slides.js)
  STREAK: 1.7, // lysene ute glir forbi så mye fortere enn vogna går (de er nær vinduene)
  JOINT: 18, // m mellom skinneskjøtene (dunkene)
});

/** Én etappe: akselerer (eller brems) jevnt opp til V, og kjør resten med V. D: lengden (m). */
function leg(D, a) {
  const A = Math.min(D, (RIDE.V * RIDE.V) / (2 * a));
  const acc = (RIDE.V * RIDE.V) / (2 * Math.max(A, 1e-6));
  const tA = RIDE.V / acc;
  return { D, A, acc, tA, T: tA + (D - A) / RIDE.V };
}

/** Hvor langt man er kommet etter t sekunder på etappen g (fra stillstand). */
const covered = (g, t) => (t < g.tA ? (g.acc * t * t) / 2 : Math.min(g.D, g.A + RIDE.V * (t - g.tA)));
const speedOn = (g, t) => (t < g.tA ? g.acc * t : RIDE.V);

/** Turen fra stasjon from (0 vest, 1 øst) til den andre: ut til mørket, tunnelen, og inn fra mørket i den andre tunnelen. */
export function ridePlan(spec, from) {
  const to = 1 - from;
  const out = leg(Math.abs(spec.dark[from] - spec.docks[from]), RIDE.ACCEL);
  const inn = leg(Math.abs(spec.docks[to] - spec.dark[to]), RIDE.BRAKE);
  return { from, to, dir: to > from ? 1 : -1, out, inn, T: out.T + RIDE.TUNNEL + inn.T };
}

/**
 * Vogna t sekunder ut i turen: x (midten), speed (m/s, den virkelige), flow (m/s: hvor fort det ser ut som den går – også i tunnelen,
 * der den står) og phase: 'out' | 'tunnel' | 'in' | 'done'.
 */
export function rideAt(spec, plan, t) {
  const { out, inn, dir, from, to } = plan;
  if (t < out.T) {
    const speed = speedOn(out, t);
    return { x: spec.docks[from] + dir * covered(out, t), speed, flow: speed, phase: 'out' };
  }
  t -= out.T;
  if (t < RIDE.TUNNEL) {
    const k = t / RIDE.TUNNEL;
    return { x: spec.dark[from], speed: 0, flow: RIDE.V * (1 + 0.12 * Math.sin(k * Math.PI * 3)), phase: 'tunnel', k };
  }
  t -= RIDE.TUNNEL;
  if (t < inn.T) {
    const left = inn.T - t; // tiden som er igjen til den står (bremsingen er en akselerasjon baklengs)
    const speed = speedOn(inn, left);
    return { x: spec.docks[to] - dir * covered(inn, left), speed, flow: speed, phase: 'in' };
  }
  return { x: spec.docks[to], speed: 0, flow: 0, phase: 'done' };
}

/** Er (x, z) inne i vogna med midten i tx (innenfor veggene)? */
export function inCar(spec, tx, x, z) {
  const [hx, hz] = spec.half;
  return Math.abs(x - tx) < hx - RIDE.WALL && Math.abs(z - spec.z) < hz - RIDE.WALL;
}

/** Flatene man kan stå på i vogna og ved den, som bokser [x0, x1, z0, z1] for midten av en med radius r. */
export function walkBoxes(spec, tx, open, r) {
  const [hx, hz] = spec.half;
  const [zi0, zi1] = [spec.z - hz + RIDE.WALL + r, spec.z + hz - RIDE.WALL + r * -1];
  const [xi0, xi1] = [tx - hx + RIDE.WALL + r, tx + hx - RIDE.WALL - r];
  const edge = spec.lane[1]; // perrongkanten (sporet begynner her)
  const boxes = [
    [-Infinity, Infinity, -Infinity, edge - r], // perrongen (og alt nord for sporet: der stenger rutenettet)
    [xi0, xi1, spec.z - spec.aisle + r, spec.z + spec.aisle - r], // midtgangen mellom setene
  ];
  for (const d of spec.doors) {
    const [d0, d1] = [tx + d - spec.doorHalf + r, tx + d + spec.doorHalf - r];
    boxes.push([d0, d1, zi0, zi1]); // ved dørene: hele bredden
    if (open) boxes.push([d0, d1, edge - r - 0.05, spec.z]); // åpen: ut og inn over kanten
  }
  return boxes;
}

const inBox = ([x0, x1, z0, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
const clampTo = ([x0, x1, z0, z1], x, z) => [Math.min(x1, Math.max(x0, x)), Math.min(z1, Math.max(z0, z))];

/**
 * Gjerdet: står man (x, z) et sted man ikke kan (gjennom en vegg i vogna, i sporet, gjennom setene), settes man tilbake innenfor
 * flaten man sto på i forrige bilde (px, pz). Returnerer [x, z].
 */
export function fence(spec, tx, open, [px, pz], [x, z], r) {
  const boxes = walkBoxes(spec, tx, open, r);
  if (boxes.some((b) => inBox(b, x, z))) return [x, z];
  const home = boxes.find((b) => inBox(b, px, pz));
  if (home) return clampTo(home, x, z);
  // Ingen (vogna kom, eller man ble satt her): den nærmeste.
  let best = null;
  for (const b of boxes) {
    const c = clampTo(b, x, z);
    const d = Math.hypot(c[0] - x, c[1] - z);
    if (!best || d < best.d) best = { c, d };
  }
  return best.c;
}

/** Bærer gulvet i vogna en her (inne i den, eller i døråpningene over kanten)? */
export function onCarFloor(spec, tx, x, z) {
  const [hx, hz] = spec.half;
  return Math.abs(x - tx) < hx && z >= spec.lane[1] - 0.05 && z < spec.z + hz;
}

/**
 * Ristingen i vogna ved farten flow (m/s), etter time sekunder og distance meter: { y (m), roll (rad) } – et lavt skjelv, og et dunk
 * ved hver skinneskjøt.
 */
export function shake(flow, time, distance) {
  const k = Math.min(1.2, flow / RIDE.V);
  const a = 0.0025 + 0.006 * k;
  const joint = ((distance % RIDE.JOINT) + RIDE.JOINT) % RIDE.JOINT; // meter siden forrige skjøt
  const bump = k > 0.05 ? Math.exp(-joint * 3) * 0.012 * k : 0;
  return {
    y: a * (Math.sin(time * 23) + 0.6 * Math.sin(time * 37 + 1.3)) - bump,
    roll: a * 0.5 * Math.sin(time * 5.1) + a * 0.3 * Math.sin(time * 13.7),
  };
}
