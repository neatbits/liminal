// Det som står i gatene i betongbyen (world/city-streets.js), som geometri i byens egen flate (world/flight-city-mesh.js): da får det
// den samme sola, skyggene og disen som byggene. Brutalistisk: lyktestolpene er firkantede betongsøyler med et flatt hode av betong ut
// over kjørebanen, og trærne står i lave betongkasser. Nøkkelen er [nummer, del, 7]; utseendet: world/city-street-glsl.js.

export const PROP = Object.freeze({
  KIND: 7, // aKey.z for alt i gatene
  POST: 0, // del: lyktestolpen
  HEAD: 1, // hodet
  PLANTER: 2, // betongkassen
  TRUNK: 3,
  CROWN: 4,
});

const FACES = [ // normal og hjørnene (andeler av boksen), som i world/flight-city-mesh.js; ingen bunn
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
  [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
  [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
];

function box(out, [x0, y0, z0, x1, y1, z1], key, under = false) {
  const half = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
  const centre = [x0 + half[0], y0 + half[1], z0 + half[2]];
  const faces = under ? [...FACES, [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]]] : FACES;
  for (const [n, corners] of faces) {
    const v = corners.map(([a, b, c]) => {
      const p = [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0];
      return out.vertex(p, n, p.map((q, k) => q - centre[k]), half, key);
    });
    out.quad(...v);
  }
}

const SIDES = 7; // rundt kronen

/** Kronen: en klump av to ringer mellom en spiss under og en over, litt skjev (hvert tre sitt). Normalene ut fra midten. */
function crown(out, x, z, r, y0, y1, key, seed) {
  const h = y1 - y0;
  const mid = [x, y0 + h * 0.5, z];
  const wobble = (k, s) => 0.85 + 0.3 * (((Math.sin(seed * 12.9898 + k * 78.233 + s * 37.719) * 43758.5453) % 1 + 1) % 1);
  const vert = (p) => {
    const d = p.map((q, k) => q - mid[k]);
    const l = Math.hypot(d[0], d[1] * 1.4, d[2]) || 1;
    return out.vertex(p, [d[0] / l, (d[1] * 1.4) / l, d[2] / l], [p[0] - x, p[1] - y0, p[2] - z], [r, h, r], key);
  };
  const ring = (y, rr, s) => Array.from({ length: SIDES }, (_, k) => {
    const a = ((k + s * 0.5) / SIDES) * Math.PI * 2;
    const w = rr * wobble(k, s);
    return vert([x + Math.cos(a) * w, y, z + Math.sin(a) * w]);
  });
  const lo = ring(y0 + h * 0.3, r, 0);
  const hi = ring(y0 + h * 0.68, r * 0.82, 1);
  const bottom = vert([x, y0, z]);
  const top = vert([x, y1, z]);
  for (let k = 0; k < SIDES; k++) {
    const j = (k + 1) % SIDES;
    out.index.push(bottom, lo[k], lo[j]);
    out.quad(lo[j], lo[k], hi[k], hi[j]);
    out.index.push(hi[j], hi[k], top);
  }
}

/** Legger lyktene og trærne (streetProps) i byens lister. ground: høyden på gatene. */
export function addStreetProps(out, { lamps, trees }, ground) {
  lamps.forEach(([x, z, dx, dz], i) => {
    const post = 0.17;
    box(out, [x - post, ground, z - post, x + post, ground + 6.45, z + post], [i, PROP.POST, PROP.KIND]);
    // Hodet: en betongplate fra stolpen og ut over kjørebanen, med lampen på undersiden (slukket).
    const [ax, az] = [x + dx * 2.3, z + dz * 2.3];
    const w = 0.28;
    const [hx0, hx1] = dx ? [Math.min(x, ax), Math.max(x, ax)] : [x - w, x + w];
    const [hz0, hz1] = dz ? [Math.min(z, az), Math.max(z, az)] : [z - w, z + w];
    box(out, [hx0, ground + 6.0, hz0, hx1, ground + 6.45, hz1], [i, PROP.HEAD, PROP.KIND], true);
  });
  trees.forEach(([x, z, s], i) => {
    const p = 0.75;
    box(out, [x - p, ground, z - p, x + p, ground + 0.55, z + p], [i, PROP.PLANTER, PROP.KIND]);
    const t = 0.12;
    box(out, [x - t, ground + 0.55, z - t, x + t, ground + 2.4 * s, z + t], [i, PROP.TRUNK, PROP.KIND]);
    crown(out, x, z, 1.9 * s, ground + 1.9 * s, ground + 6.2 * s, [i, PROP.CROWN, PROP.KIND], i + x * 0.37 + z * 0.11);
  });
}
