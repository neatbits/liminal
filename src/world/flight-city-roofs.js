// Det som står på takene i betongbyen under flyturen (world/flight-city.js): maskinrom, ventilasjonskasser, vanntanker og antennemaster
// – man ser takene mest ovenfra, og helt flate tak gjør byen enkel. De legges til som bokser (kind ROOF) og trommer (TANK) i byen, så
// flyet kan treffe dem også (cityHit). I tillegg: de røde varsellysene på toppen av de høyeste byggene og mastene
// (world/flight-city-extras.js tegner dem). Det som står i gatene: world/city-streets.js. Ren logikk.

export const ROOFS = Object.freeze({
  ROOF: 5, // kind for en boks på taket (world/flight-city-mesh.js: uten vinduer, maskinrom og lameller)
  TANK: 1, // siste tall i en tromme som er en vanntank ([x, z, r, y0, y1, TANK])
  EDGE: 1.6, // m fra takkanten: så nær står ingenting
  MIN: 9, // m: tak smalere enn dette får ingenting
  WARN: 100, // m over gatene: bygg og master høyere enn dette får rødt varsellys
});

/** Et tall i [0, 1) fra to heltall (samme hver gang). */
function hash(a, b) {
  let h = Math.imul(a | 0, 2654435761) ^ Math.imul(b | 0, 1597334677);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Plass til en boks med fot [x0, z0, x1, z1] blant de andre på det samme taket? */
const free = (taken, f) => taken.every((t) => f[2] + 0.8 < t[0] || t[2] + 0.8 < f[0] || f[3] + 0.8 < t[1] || t[3] + 0.8 < f[1]);

/**
 * Ting på taket av boksen b ([x0, y0, z0, x1, y1, z1, kind]), nummer n: legges i boxes og drums. Høyst ett maskinrom, en vanntank
 * eller to, noen ventilasjonskasser og på høye bygg en antennemast. Returnerer toppen av masten (for varsellyset) eller null.
 */
function furnishRoof(b, n, boxes, drums, ground, taken) {
  const [x0, , z0, x1, top, z1] = b;
  const [w, d] = [x1 - x0, z1 - z0];
  if (w < ROOFS.MIN || d < ROOFS.MIN) return null;
  const r = (s) => hash(n * 17 + s, 9157 + s * 31);
  const [ix0, iz0, ix1, iz1] = [x0 + ROOFS.EDGE, z0 + ROOFS.EDGE, x1 - ROOFS.EDGE, z1 - ROOFS.EDGE];
  const at = (s, size, lo, hi) => lo + (hi - lo - size) * r(s);
  const place = (s, sw, sd) => {
    for (let k = 0; k < 4; k++) {
      const [fx, fz] = [at(s + k * 7, sw, ix0, ix1), at(s + k * 7 + 3, sd, iz0, iz1)];
      const f = [fx, fz, fx + sw, fz + sd];
      if (free(taken, f)) return taken.push(f), f;
    }
    return null;
  };
  // Maskinrommet (heisen og ventilasjonen): en lav kasse, oftest på litt mer enn et kvart av taket.
  if (r(1) < 0.8) {
    const f = place(2, Math.min(w * 0.42, 4 + 6 * r(3)), Math.min(d * 0.42, 3.5 + 4 * r(4)));
    if (f) boxes.push([f[0], top, f[1], f[2], top + 2.8 + 1.4 * r(5), f[3], ROOFS.ROOF]);
  }
  // Vanntanker: en eller to runde på lave bein (her: rett på taket).
  if (r(6) < 0.45) {
    for (let t = 0; t < (r(7) < 0.4 ? 2 : 1); t++) {
      const rad = 1.3 + 1.1 * r(8 + t);
      const f = place(9 + t * 5, rad * 2, rad * 2);
      if (f) drums.push([(f[0] + f[2]) / 2, (f[1] + f[3]) / 2, rad, top, top + 3 + 2.5 * r(10 + t), ROOFS.TANK]);
    }
  }
  // Ventilasjonskasser og takluker.
  for (let k = 0, many = 1 + Math.floor(r(12) * 4); k < many; k++) {
    const s = 0.9 + 1.2 * r(13 + k);
    const f = place(14 + k * 3, s, s * (0.7 + 0.8 * r(15 + k)));
    if (f) boxes.push([f[0], top, f[1], f[2], top + 0.7 + 0.9 * r(16 + k), f[3], ROOFS.ROOF]);
  }
  // Antennemasten på de høye byggene.
  if (top - ground > ROOFS.WARN - 25 && r(20) < 0.55) {
    const f = place(21, 0.45, 0.45);
    if (f) {
      const h = 8 + 10 * r(22);
      boxes.push([f[0], top, f[1], f[2], top + h, f[3], ROOFS.ROOF]);
      return [(f[0] + f[2]) / 2, top + h, (f[1] + f[3]) / 2];
    }
  }
  return null;
}

/**
 * Legger tingene på takene inn i byen (city fra cityLayout, endres) og gir { warn: [[x, y, z]] } – de røde varsellysene: på mastene og
 * på hjørnene av de høyeste byggene og tårnene. Bare vanlige bygg (kind 0) og runde tårn får noe på taket.
 */
export function furnishRoofs(city, bare = new Set()) {
  const { ground } = city;
  const warn = [];
  const tall = (top) => top - ground > ROOFS.WARN;
  const buildings = city.boxes.filter((b) => b[6] === 0);
  buildings.forEach((b, n) => {
    if (bare.has(b)) return; // et tak man kan lande på: tomt
    // Et trinn som står på taket (muren: world/flight-city.js ridgeBoxes) tar plassen det står på.
    const steps = buildings.filter((o) => o !== b && o[1] === b[4] && o[0] < b[3] && b[0] < o[3] && o[2] < b[5] && b[2] < o[5]);
    const mast = furnishRoof(b, n, city.boxes, city.drums, ground, steps.map((o) => [o[0], o[2], o[3], o[5]]));
    if (mast && tall(mast[1])) warn.push(mast);
    else if (tall(b[4])) warn.push([b[0] + 0.6, b[4] + 0.3, b[2] + 0.6]);
  });
  // De runde tårnene: den øverste trommen i hver stabel får et lite maskinrom, og de høyeste et lys.
  const tops = new Map();
  for (const d of city.drums) if (d.length === 5 && (tops.get(`${d[0]},${d[1]}`)?.[4] ?? -Infinity) < d[4]) tops.set(`${d[0]},${d[1]}`, d);
  [...tops.values()].forEach(([x, z, r, , y1], n) => {
    const room = r > 4.5 && hash(n, 77) < 0.7;
    if (room) city.boxes.push([x - r * 0.35, y1, z - r * 0.3, x + r * 0.25, y1 + 2.6, z + r * 0.3, ROOFS.ROOF]);
    if (tall(y1)) warn.push([x, y1 + (room ? 2.9 : 0.3), z]);
  });
  return { warn };
}

/** Avstanden fra (x, z) til veien [[x, z, …], …] (m). */
function fromRoute(route, x, z) {
  let best = Infinity;
  for (let i = 0; i < route.length - 1; i++) {
    const [[ax, az], [bx, bz]] = [route[i], route[i + 1]];
    const [dx, dz] = [bx - ax, bz - az];
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(ax + dx * u - x, az + dz * u - z));
  }
  return best;
}

/**
 * Takene man kan lande på ute i byen (høyst PADS.COUNT): store, flate tak på vanlige bygg (ikke muren), i en høyde man når, ikke for
 * langt fra veien lysene viser og godt spredt. De får ingenting på seg (furnishRoofs), men en malt ring og lys (world/flight-city-extras.js).
 */
export function pickPads(city, route, ridge) {
  const { ground } = city;
  const [rx0, rx1] = ridge ? [ridge[0] - 4, ridge[1] + 4] : [Infinity, -Infinity];
  const fits = (b) => b[6] === 0 && b[3] - b[0] >= PADS.SIZE[0] && b[5] - b[2] >= PADS.SIZE[1] && b[4] - ground >= PADS.LOW && b[4] - ground <= PADS.HIGH &&
    (b[3] < rx0 || b[0] > rx1);
  const centre = (b) => [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2];
  // Fri luft rundt: ingenting som står tett inntil og rager over taket (tomtene kan overlappe litt).
  const clear = (b) => city.boxes.every((o) => o === b || o[4] <= b[4] || o[0] > b[3] + 6 || o[3] < b[0] - 6 || o[2] > b[5] + 6 || o[5] < b[2] - 6) &&
    city.drums.every((d) => d[4] <= b[4] || d[0] + d[2] < b[0] - 6 || d[0] - d[2] > b[3] + 6 || d[1] + d[2] < b[2] - 6 || d[1] - d[2] > b[5] + 6);
  const near = city.boxes.filter((b) => fits(b) && clear(b)).map((b) => ({ b, d: fromRoute(route, ...centre(b)) })).filter((o) => o.d > 25 && o.d < PADS.REACH);
  near.sort((a, b) => a.d - b.d);
  const out = [];
  for (const { b } of near) {
    const [x, z] = centre(b);
    if (out.every((o) => Math.hypot(x - centre(o)[0], z - centre(o)[1]) > PADS.APART)) out.push(b);
    if (out.length >= PADS.COUNT) break;
  }
  return out;
}

export const PADS = Object.freeze({
  COUNT: 6,
  SIZE: [18, 22], // m: så store må takene være (x, z: man lander langs z; byggene er smalere i x for gatene, world/city-streets.js)
  LOW: 34, // m over gatene: høyden takene ligger i
  HIGH: 96,
  REACH: 170, // m: så langt fra veien
  APART: 70, // m mellom dem
});
