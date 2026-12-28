// Endene i Pool Day (gen/pool-day.js): en rundgang. I bassengene flyter de rundt litt på måfå – hver har sin egen vandring, og et
// svakt strømmønster som endrer seg over tid fører dem videre – men det trekker svakt mot munningen på sklien (det øvre) og der båndet
// går ned i vannet (det store), og sterkere jo nærmere de er, så det skjer jevnlig uten at de går i formasjon. Inn i sklien glir de fra
// der de er: rennen er fylt med vann til den er ute av bassenget, så de flyter på vannet til kanten og faller ned i rennen. Båndet
// går ned under vannet: de flyter inn over det og løftes opp når beltet kommer opp, og faller av i toppen ned i det øvre. De skyver
// på hverandre og på den som vasser (pushers), og holder seg unna sklien og båndet der det stikker opp. Ren logikk: view3d/pool-day.js
// tegner dem.
import { WATER_SURFACE } from '../core/level.js';
import { BOAT, along, cumulative, spillDepth, steerBoat, turn } from './duck-motion.js';
import { steer, ringSlots } from './duck-traits.js';

export { BOAT, SPILL, along, cumulative, spillDepth } from './duck-motion.js'; // samlet her for dem som importerer fra duck-loop.js

export const DUCKS = Object.freeze({
  COUNT: 96, // flest (kontrollbordet i Pool Day slipper ut én om gangen: view3d/pool-controls.js)
  R: 0.15, // halv bredde: så nær kan to ender ligge
  WANDER: 0.07, // m/s: hver and sin egen vandring
  FIELD: 0.045, // m/s: strømmønsteret som flytter seg
  PULL: { upper: 0.068, lower: 0.064 }, // m/s: trekket mot sklien / båndet langt unna …
  NEAR: { boost: 3.3, reach: 2 }, // … og hvor mye sterkere det er helt inntil (avtar over reach meter)
  CAPTURE: 0.42, // så nær munningen / båndet før det tar anda
  BLEND: 0.8, // m: inn i sklien og på båndet glir de over fra der de var
  SLIDE: { wet: 0.6, g: 6, max: 6.5, gap: 0.9 }, // fart i den fylte rennen, tyngde langs fallet, toppfart, luke
  BELT: { speed: 0.62, gap: 0.36 },
  GRAVITY: 9.8,
  PUSH: 2.2, // hvor hardt den som vasser, skyver
});

const inside = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

export class DuckLoop {
  /**
   * @param pd level.poolDay (gen/pool-day.js)
   * @param samples slidePath(level, slide).samples: [{ x, y, z, s }] – y er bunnen av rennen
   * @param rand tilfeldigheter (fast frø: samme rundgang for alle)
   */
  constructor(pd, samples, rand, count = DUCKS.COUNT) {
    const { basin, lower, belt } = pd;
    this.basin = basin; // møtet: ringen midt i det øvre (world/duck-traits.js)
    const [nx, nz] = basin.notch ?? [basin.x0, basin.z0];
    this.slide = samples.map((p) => [p.x, p.y, p.z]);
    this.slideLengths = samples.map((p) => p.s);
    this.slideLength = this.slideLengths[this.slideLengths.length - 1];
    // Rennen er fylt med vann så lenge den er i bassenget eller hakket: der flyter endene.
    const wet = (x, z) => inside({ x0: basin.x0, z0: basin.z0, x1: basin.x1 + 1, z1: basin.z1 + 1 }, x, z) || inside({ x0: nx, z0: nz, x1: nx + 1, z1: nz + 1 }, x, z);
    this.slideWet = samples.find((p) => !wet(p.x, p.z))?.s ?? 0;
    this.spillH0 = basin.water - along(this.slide, this.slideLengths, this.slideWet).y; // vanndybden i rennen ved kanten
    this.belt = belt;
    this.beltLengths = cumulative(belt);
    this.beltLength = this.beltLengths[this.beltLengths.length - 1];
    const trough = { x0: nx - 0.1, x1: samples[0].x + 0.05, z0: samples[0].z - 0.55, z1: samples[0].z + 0.55 }; // sklien i bassenget
    // Båndet stikker opp av vannet der rekkverket (0,2 m over beltet) kommer over vannflaten.
    const [a, b] = belt;
    const out = a[0] + ((WATER_SURFACE - 0.2 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
    const rails = { x0: out, x1: lower.x1 + 1, z0: a[2] - 0.35, z1: a[2] + 0.35 };
    this.pools = {
      upper: { x0: basin.x0, z0: basin.z0, x1: basin.x1 + 1, z1: basin.z1 + 1, y: basin.water, to: pd.mouth, avoid: trough, seed: 1.7 },
      lower: { x0: lower.x0, z0: lower.z0, x1: lower.x1 + 1, z1: lower.z1 + 1, y: WATER_SURFACE, to: pd.intake, avoid: rails, seed: 4.1 },
    };
    this.rand = rand;
    this.time = 0;
    this.drift = [0, 0]; // m/s i det store bassenget: endene driver med dønningene (view3d/pool-day.js, world/swell.js)
    this.flow = 1; // strømmen mot sklien og båndet (kontrollbordet): 0,5 sakte, 2 fort
    this.beltSpeed = 1; // båndet (0: står – endene samler seg i det store bassenget)
    this.lift = () => 0; // (x, z) → vannflaten i det store bassenget over den vanlige (dønningene): endene flyter, lander og tas av båndet der
    this.splashes = []; // [{ pool, x, z, s }]: der en and lander i vannet (view3d/pool-day.js lager ringer og tømmer listen)
    this.slid = 0; // ender som har gått inn i sklien
    this.ferried = 0; // ender lekebåten har dyttet inn i sklien eller på båndet (_ferry)
    this.ducks = Array.from({ length: count }, (_, i) => this._spawn(i < count * 0.45 ? 'upper' : 'lower', i));
    this.boat = null; // lekebåten (launchBoat)
    this.helm = null; // roret når noen styrer båten: { throttle, steer }
  }

  _spawn(state, i) {
    const p = this.pools[state];
    let x, z;
    do {
      x = p.x0 + DUCKS.R + this.rand() * (p.x1 - p.x0 - 2 * DUCKS.R);
      z = p.z0 + DUCKS.R + this.rand() * (p.z1 - p.z0 - 2 * DUCKS.R);
    } while (inside(p.avoid, x, z));
    const heading = this.rand() * Math.PI * 2;
    return { i, state, x, y: p.y, z, vx: 0, vy: 0, vz: 0, s: 0, v: 0, yaw: heading, heading, pace: 0.6 + this.rand() * 0.8, phase: this.rand() * 10, from: null };
  }

  /**
   * Flere ender: n stykker slippes ned i det øvre bassenget fra litt over vannet, spredt (kontrollbordet). Høyst DUCKS.COUNT
   * til sammen. Returnerer de nye.
   */
  add(n) {
    const room = Math.max(0, DUCKS.COUNT - this.ducks.length);
    const added = Array.from({ length: Math.min(n, room) }, (_, k) => {
      const d = this._spawn('upper', this.ducks.length + k);
      return Object.assign(d, { state: 'drop', into: 'upper', y: d.y + 0.9 + this.rand() * 0.7, vx: (this.rand() - 0.5) * 0.4, vz: (this.rand() - 0.5) * 0.4, vy: 0 });
    });
    this.ducks.push(...added);
    return added;
  }

  /** Endene og båten, om den er satt ut. */
  get all() {
    return this.boat ? [...this.ducks, this.boat] : this.ducks;
  }

  /** Lekebåten ut i bassenget (state 'upper' eller 'lower') i (x, z), med baugen mot yaw. */
  launchBoat(state, x, z, yaw = 0) {
    this.boat = Object.assign(this._spawn(state, -1), { boat: true, r: BOAT.R, x, z, yaw, heading: yaw });
    this.boat.y = this._surface(state, x, z);
    return this.boat;
  }

  /** Er det plass på sklien / båndet i s (ingen and nærmere enn gap)? */
  _free(state, s, gap) {
    return !this.all.some((d) => d.state === state && Math.abs(d.s - s) < gap);
  }

  /** Hvor langt opp båndet punktet (x, z) ligger (projisert på første stykke). */
  _beltAt(x, z) {
    const [a, b] = this.belt;
    const [ux, uz] = [b[0] - a[0], b[2] - a[2]];
    const t = Math.max(0, ((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz));
    return t * this.beltLengths[1];
  }

  /** dt i sekunder; pushers: [{ x, y, z, r }] – den som vasser (skyver ender i samme høyde unna). */
  update(dt, pushers = []) {
    dt = Math.min(dt, 0.1);
    this.time += dt;
    this.ring = this.meeting ? ringSlots(this.ducks, this.basin) : null; // andemøtet (world/duck-traits.js)
    for (const d of this.all) {
      if (d.away || d.state === 'held' || d.state === 'thrown' || d.state === 'landed') continue; // borte eller løftet/kastet av spilleren
      if (d.state === 'upper' || d.state === 'lower') this._float(d, dt, pushers);
      else if (d.state === 'slide') this._slide(d, dt);
      else if (d.state === 'belt') this._belt(d, dt);
      else this._drop(d, dt);
    }
    this._separate();
    for (const d of this.all) if (d.state === 'upper' || d.state === 'lower') d.y = this._surface(d.state, d.x, d.z); // der de ble skjøvet
  }

  _float(d, dt, pushers) {
    const p = this.pools[d.state];
    const s = steer(this, d, p); // personlighetene og møtet (world/duck-traits.js); ellers mot munningen/båndet
    const [tx, tz] = s.to;
    const [ox, oz] = [tx - d.x, tz - d.z];
    const dist = Math.hypot(ox, oz) || 1e-3;
    const t = this.time;
    d.heading += (this.rand() - 0.5) * dt * 2.5; // vandringen skifter retning sakte
    const wander = DUCKS.WANDER * d.pace * s.calm;
    const fx = Math.sin(d.z * 0.6 + t * 0.23 + p.seed) + 0.5 * Math.sin(d.x * 1.1 - t * 0.31);
    const fz = Math.cos(d.x * 0.5 - t * 0.19 + p.seed) + 0.5 * Math.cos(d.z * 0.9 + t * 0.27);
    const pull = DUCKS.PULL[d.state] * this.flow * (0.4 + DUCKS.NEAR.boost * Math.exp(-dist / DUCKS.NEAR.reach)) * s.strength * (s.keep && dist < s.keep ? 0 : s.sign);
    const [sx, sz] = d.state === 'lower' ? this.drift : [0, 0];
    const wx = Math.sin(d.heading) * wander + fx * DUCKS.FIELD * s.calm + (ox / dist) * pull + sx; // calm: også strømmønsteret
    const wz = Math.cos(d.heading) * wander + fz * DUCKS.FIELD * s.calm + (oz / dist) * pull + sz;
    const k = Math.min(1, dt * 0.9);
    if (d.boat && this.helm) steerBoat(d, this.helm, dt, sx, sz); // båten med roret: farten og retningen derfra (world/duck-motion.js)
    else {
      d.vx += (wx - d.vx) * k;
      d.vz += (wz - d.vz) * k;
    }
    for (const q of pushers) {
      const [px, pz] = [d.x - q.x, d.z - q.z];
      const l = Math.hypot(px, pz);
      if (l < q.r && Math.abs(q.y - p.y) < 1.2 && l > 1e-4) {
        d.vx += (px / l) * DUCKS.PUSH * (1 - l / q.r) * dt * 6;
        d.vz += (pz / l) * DUCKS.PUSH * (1 - l / q.r) * dt * 6;
      }
    }
    d.x += d.vx * dt;
    d.z += d.vz * dt;
    this._keepIn(d, p);
    d.y = this._surface(d.state, d.x, d.z);
    d.phase += dt;
    if (Math.hypot(d.vx, d.vz) > 0.02 && !(d.boat && this.helm)) d.yaw = turn(d.yaw, Math.atan2(d.vx, d.vz), dt * 1.5);
    if (s.face && Math.hypot(d.vx, d.vz) < 0.05) d.yaw = turn(d.yaw, Math.atan2(s.face[0] - d.x, s.face[1] - d.z), dt);
    if (!s.capture || Math.hypot(tx - d.x, tz - d.z) >= DUCKS.CAPTURE) return;
    if (d.state === 'upper' && this._free('slide', 0, DUCKS.SLIDE.gap)) {
      Object.assign(d, { state: 'slide', s: 0, v: DUCKS.SLIDE.wet, from: [d.x, d.z] });
      if (!d.boat) this.slid++; // tavla i Pool Day (view3d/pool-keep.js)
      this._ferry(d);
    }
    else if (d.state === 'lower' && this.beltSpeed > 0) {
      const s = this._beltAt(d.x, d.z);
      if (this._free('belt', s, DUCKS.BELT.gap)) {
        Object.assign(d, { state: 'belt', s, s0: s, from: [d.x, d.z] });
        this._ferry(d);
      }
    }
  }

  /** Gikk anda inn i sklien eller på båndet med lekebåten tett bak seg (noen styrer den)? Da telles den (tavla i Pool Day). */
  _ferry(d) {
    if (!d.boat && this.helm && this.boat && Math.hypot(this.boat.x - d.x, this.boat.z - d.z) < BOAT.FERRY) this.ferried++;
  }

  /** I bassenget, og ikke oppi sklien eller båndet: myk kant, så skyves den ut. */
  _keepIn(d, p) {
    const r = d.r ?? DUCKS.R; // båten er lengre
    for (const [lo, hi, pos, vel] of [[p.x0, p.x1, 'x', 'vx'], [p.z0, p.z1, 'z', 'vz']]) {
      if (d[pos] < lo + r) [d[pos], d[vel]] = [lo + r, Math.abs(d[vel]) * 0.3];
      if (d[pos] > hi - r) [d[pos], d[vel]] = [hi - r, -Math.abs(d[vel]) * 0.3];
    }
    const a = p.avoid;
    if (!inside({ x0: a.x0 - r, x1: a.x1 + r, z0: a.z0 - r, z1: a.z1 + r }, d.x, d.z)) return;
    const exits = [[d.x - (a.x0 - r), 'x', a.x0 - r], [a.x1 + r - d.x, 'x', a.x1 + r], [d.z - (a.z0 - r), 'z', a.z0 - r], [a.z1 + r - d.z, 'z', a.z1 + r]];
    const [, axis, to] = exits.sort((u, v) => u[0] - v[0])[0];
    d[axis] = to;
  }

  /** Den nye plassen glir over fra der anda var (from), over de første BLEND metrene. */
  _blend(d, p, s) {
    const k = d.from ? Math.min(1, s / DUCKS.BLEND) : 1;
    d.x = d.from ? d.from[0] + (p.x - d.from[0]) * k : p.x;
    d.z = d.from ? d.from[1] + (p.z - d.from[1]) * k : p.z;
    if (k >= 1) d.from = null;
  }

  _slide(d, dt) {
    const a = along(this.slide, this.slideLengths, d.s);
    if (d.s < this.slideWet) d.v = Math.max(d.v, DUCKS.SLIDE.wet); // med vannet ut av bassenget
    else {
      const b = along(this.slide, this.slideLengths, d.s + 0.3);
      d.v = Math.min(DUCKS.SLIDE.max, d.v + DUCKS.SLIDE.g * Math.max(0.04, (a.y - b.y) / 0.3) * dt);
    }
    d.s += d.v * dt;
    if (d.s >= this.slideLength) {
      // Ut over kanten med farten den hadde: faller i en bue ned i det store bassenget (_drop).
      const end = along(this.slide, this.slideLengths, this.slideLength);
      Object.assign(d, { state: 'drop', into: 'lower', vx: end.dx * d.v * 0.85, vz: end.dz * d.v * 0.85, vy: -0.3, s: 0, from: null });
      return;
    }
    const p = along(this.slide, this.slideLengths, d.s);
    this._blend(d, p, d.s);
    // I den fylte rennen flyter den; over kanten følger den vannet ned til hinnen på bunnen (spillDepth, samme flate som vannet).
    d.y = p.y + Math.max(0.02, spillDepth(d.s - this.slideWet, this.spillH0));
    d.yaw = turn(d.yaw, Math.atan2(p.dx, p.dz), dt * 6);
  }

  _belt(d, dt) {
    d.s += DUCKS.BELT.speed * this.beltSpeed * dt;
    const p = along(this.belt, this.beltLengths, Math.min(d.s, this.beltLength));
    this._blend(d, p, d.s - d.s0);
    d.y = Math.max(p.y, this._surface('lower', d.x, d.z)); // flyter til beltet løfter den
    d.yaw = turn(d.yaw, Math.atan2(p.dx, p.dz), dt * 3);
    if (d.s >= this.beltLength) Object.assign(d, { state: 'drop', into: 'upper', vx: p.dx * 0.5, vz: p.dz * 0.5, vy: 0.3, s: 0, from: null });
  }

  _drop(d, dt) {
    d.vy -= DUCKS.GRAVITY * dt;
    d.x += d.vx * dt;
    d.z += d.vz * dt;
    d.y += d.vy * dt;
    const into = d.into ?? 'upper';
    const p = this.pools[into];
    const top = this._surface(into, d.x, d.z);
    if (d.y > top) return;
    // I vannet: farten bremses kraftig (fra sklien kommer den fort), og et plask.
    const brake = into === 'lower' ? 0.25 : 0.4;
    Object.assign(d, { state: into, y: top, vy: 0, vx: d.vx * brake, vz: d.vz * brake, into: null });
    this._keepIn(d, p);
    this.splashes.push({ pool: into, x: d.x, z: d.z, s: into === 'lower' ? 0.5 : 0.4 });
  }

  /** Vannflaten i bassenget (det store kan ha dønninger: lift). */
  _surface(state, x, z) {
    return this.pools[state].y + (state === 'lower' ? this.lift(x, z) : 0);
  }

  /** Ender (og båten) i samme basseng som ligger oppå hverandre, skyves fra hverandre (halvparten hver). */
  _separate() {
    const ds = this.all;
    for (let a = 0; a < ds.length; a++) {
      const p = ds[a];
      if (p.state !== 'upper' && p.state !== 'lower') continue;
      for (let b = a + 1; b < ds.length; b++) {
        const q = ds[b];
        if (q.state !== p.state) continue;
        const min = (p.r ?? DUCKS.R) + (q.r ?? DUCKS.R);
        const [dx, dz] = [q.x - p.x, q.z - p.z];
        const l2 = dx * dx + dz * dz;
        if (l2 >= min * min) continue;
        const l = Math.sqrt(l2) || 1e-3;
        const push = (min - l) / 2;
        const [ux, uz] = l2 > 1e-8 ? [dx / l, dz / l] : [1, 0];
        p.x -= ux * push;
        p.z -= uz * push;
        q.x += ux * push;
        q.z += uz * push;
      }
    }
  }
}
