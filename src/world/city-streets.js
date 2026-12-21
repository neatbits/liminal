// Gatene i betongbyen (world/flight-city.js): kjørebanen og fortauene ligger i rutenettet av tomter (PITCH), og byggene holder seg
// bak fortauet (cityLayout krymper tomtene). Her står det som står i gatene – brutalistisk: firkantede lyktestolper av betong med et
// flatt hode ut over kjørebanen og trær i betongkasser på fortauet (ingen biler: gatene er tomme). Kjørebanen, kantsteinen,
// overgangene og hellene males i shaderen (cityGround i world/basement-city-surfaces.js) etter de samme målene, og lysflekkene under
// lyktene der lyktene står. Alt er i nivåets koordinater; mønsteret ligger fast i den store byen (flight.origin), så to Noclip-områder
// får de samme lyktene og trærne. Ren logikk.

export const STREET = Object.freeze({
  ROAD: 3.5, // m: halve kjørebanen
  WALK: 2.5, // m: fortauet
  LAMP_STEP: 26, // m mellom lyktene langs en gate, annenhver gang på hver side
  LAMP_SIDE: 2.2, // m fra midten av gata: hodet (lyset)
  LAMP_POST: 4.1, // m fra midten: stolpen (ytterst på fortauet ved kantsteinen)
  LAMP_HEIGHT: 6, // m over gatene: hodet
  LAMP_REACH: 300, // m fra midten av nivået: så langt ut står lyktene (lyset)
  POST_REACH: 200, // m: så langt ut står stolpene som geometri (lenger ut er de tynnere enn en piksel)
  TREE_STEP: 9, // m mellom trærne
  TREE_SIDE: 4.85, // m fra midten av gata
  TREE_SHARE: 0.45, // andelen gater med trær
  TREE_REACH: 230,
});

/** Det byggene må holde seg unna midten av gata (m). */
export const CORRIDOR = STREET.ROAD + STREET.WALK;

/** Gangen med disse i x og z: rutenettet, lysflekkene og annenhver side går opp (cityGround må ha det samme mønsteret). */
export const shiftPeriod = ([px, pz]) => [lcm(px, STREET.LAMP_STEP * 2), lcm(pz, STREET.LAMP_STEP * 2)];

function lcm(a, b) {
  const gcd = (x, y) => (y ? gcd(y, x % y) : x);
  return (a * b) / gcd(a, b);
}

const mod = (a, n) => ((a % n) + n) % n;

/**
 * Forskyvningen [sx, sz] mellom nivået og gatemønsteret: shaderen tegner gatene i (x + sx, z + sz), der de går ved hele PITCH.
 * Liten (under shiftPeriod), så flyttallene i shaderen holder.
 */
export function streetShift(origin, pitch) {
  const [ox, oz] = origin ?? [0, 0];
  const [qx, qz] = shiftPeriod(pitch);
  return [mod(ox, qx), mod(oz, qz)];
}

/** Et tall i [0, 1) fra to heltall (samme hver gang). */
function hash(a, b) {
  let h = Math.imul(a | 0, 2246822519) ^ Math.imul(b | 0, 3266489917);
  h = Math.imul(h ^ (h >>> 15), 668265263);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/**
 * Det som står i gatene nær nivået: { lamps: [[x, z, dx, dz]] (stolpen, og retningen hodet stikker ut), heads: [[x, y, z]] (lyset),
 * trees: [[x, z, størrelse]] }. index: cityIndex (byggene), city: cityLayout (origin, centre, clear:
 * der nivået står og ingenting skal stå).
 */
export function streetProps(index, city, pitch) {
  const [px, pz] = pitch;
  const [cx, cz] = city.centre;
  const [ox, oz] = city.origin ?? [0, 0];
  const [sx, sz] = streetShift(city.origin, pitch);
  const clear = city.clear ?? [];
  const blocked = (x, z, m) => clear.some((r) => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m)
    || index.at(x, z).some((b) => (b.length === 7 ? x > b[0] - m && x < b[3] + m && z > b[2] - m && z < b[5] + m : Math.hypot(x - b[0], z - b[1]) < b[2] + m));
  const out = { lamps: [], heads: [], trees: [] };
  const R = Math.max(STREET.LAMP_REACH, STREET.TREE_REACH);
  // Gatene langs z (ved x = gx·px − sx) og langs x (ved z = gz·pz − sz). u: langs gata i mønsterets koordinater, v: på tvers.
  const streets = [];
  for (let g = Math.ceil((cx + sx - R) / px); g * px - sx < cx + R; g++) streets.push({ axis: 'z', line: g * px - sx, world: g + Math.round((ox - sx) / px), shift: sz, cross: pz, crossShift: sz, lo: cz - R, hi: cz + R });
  for (let g = Math.ceil((cz + sz - R) / pz); g * pz - sz < cz + R; g++) streets.push({ axis: 'x', line: g * pz - sz, world: 7919 + g + Math.round((oz - sz) / pz), shift: sx, cross: px, crossShift: sx, lo: cx - R, hi: cx + R });
  for (const s of streets) {
    const at = (u, v) => (s.axis === 'z' ? [s.line + v, u - s.shift] : [u - s.shift, s.line + v]); // (u i mønsteret, v på tvers) → [x, z]
    const dir = (v) => (s.axis === 'z' ? [Math.sign(v), 0] : [0, Math.sign(v)]);
    const junction = (u, m) => Math.abs(u - Math.round(u / s.cross) * s.cross) < CORRIDOR + m; // u nær en tverrgate
    const near = (x, z, reach) => Math.hypot(x - cx, z - cz) < reach;
    const u0 = s.lo + s.shift;
    const u1 = s.hi + s.shift;
    for (let k = Math.floor(u0 / STREET.LAMP_STEP); k * STREET.LAMP_STEP < u1; k++) {
      const u = (k + 0.5) * STREET.LAMP_STEP;
      if (junction(u, 0.5)) continue;
      const side = mod(k, 2) ? STREET.LAMP_SIDE : -STREET.LAMP_SIDE;
      const [hx, hz] = at(u, side);
      if (!near(hx, hz, STREET.LAMP_REACH) || blocked(hx, hz, 0.5)) continue;
      out.heads.push([hx, index.ground + STREET.LAMP_HEIGHT, hz]);
      const post = at(u, Math.sign(side) * STREET.LAMP_POST);
      if (near(post[0], post[1], STREET.POST_REACH) && !blocked(post[0], post[1], 0.4)) out.lamps.push([...post, ...dir(-side)]);
    }
    const trees = hash(s.world, 31) < STREET.TREE_SHARE;
    for (let k = Math.floor(u0 / STREET.TREE_STEP); trees && k * STREET.TREE_STEP < u1; k++) {
      const u = (k + 0.5) * STREET.TREE_STEP;
      if (junction(u, 2) || lampNear(u)) continue;
      for (const side of [-1, 1]) {
        const [x, z] = at(u, side * STREET.TREE_SIDE);
        if (near(x, z, STREET.TREE_REACH) && !blocked(x, z, 1.2)) out.trees.push([x, z, 0.8 + 0.4 * hash(s.world * 131 + k, side + 7)]);
      }
    }
  }
  return out;

  /** Står en lykt nær u (på en av sidene)? Trærne holder avstand. */
  function lampNear(u) {
    const k = Math.round(u / STREET.LAMP_STEP - 0.5);
    return Math.abs(u - (k + 0.5) * STREET.LAMP_STEP) < 2.5;
  }
}
