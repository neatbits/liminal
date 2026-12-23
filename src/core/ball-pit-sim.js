// Posisjonsbasert 3D-fysikk (PBD) for tusenvis av ekte ballbingeballer (ren logikk, ingen Three.js).
// Baller i ro «sover» og koster 0 ms; bare baller rundt spilleren (og naboer de støter borti) våkner.
// 3D-romlig hash-nett med cellestørrelse 2r gir O(1) nabosøk uten minneallokering per bilde.
import { TILE, WATER_SURFACE, getTile } from './level.js';
import { floorAt } from './heights.js';

const GRAVITY = 14.5;
const AIR_DAMP = 0.985;
const FLOOR_FRIC = 0.86;
const BOUNCE = 0.44;
const WALL_BOUNCE = 0.52;
const SLEEP_V2 = 0.018; // m²/s²: under dette regnes ballen som rolig
const SLEEP_FRAMES = 20;
const HASH_BITS = 14;
const HASH_SIZE = 1 << HASH_BITS; // 16384 bøtter
const HASH_MASK = HASH_SIZE - 1;
const PIT_BED = WATER_SURFACE - 0.16; // bunden under de to synlige ball-lagene i bingen

function hashCell(ix, iy, iz) {
  return (((ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791)) & HASH_MASK);
}

export class BallPitSim {
  /**
   * @param balls Array<{ x, y, z, chunk, slot }> (flat liste over alle baller i rommet)
   * @param level nivået (tiles, w, h, floors)
   * @param radius ballradius (m)
   * @param numChunks antall instans-grupper
   */
  constructor(balls, level, radius, numChunks = 1) {
    const n = balls.length;
    this.n = n;
    this.level = level;
    this.r = radius;
    this.d = radius * 2;
    this.invCell = 1 / this.d;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.z = new Float32Array(n);
    this.rx = new Float32Array(n);
    this.ry = new Float32Array(n);
    this.rz = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
    this.vz = new Float32Array(n);
    this.awake = new Uint8Array(n);
    this.still = new Uint8Array(n);
    this.supported = new Uint8Array(n);
    this.chunk = new Int32Array(n);
    this.slot = new Int32Array(n);
    this.dirtyChunks = new Uint8Array(Math.max(1, numChunks));
    this.head = new Int32Array(HASH_SIZE);
    this.next = new Int32Array(n);
    this.awakeCount = 0;
    this.clatter = 0; // sterkeste kollisjon i siste steg (til plastklakk-lyd)

    for (let i = 0; i < n; i++) {
      const b = balls[i];
      this.x[i] = this.rx[i] = b.x;
      this.y[i] = this.ry[i] = b.y;
      this.z[i] = this.rz[i] = b.z;
      this.chunk[i] = b.chunk ?? 0;
      this.slot[i] = b.slot ?? i;
    }
    this._rebuildGrid();
  }

  _rebuildGrid() {
    const { head, next, x, y, z, invCell, n } = this;
    head.fill(-1);
    for (let i = 0; i < n; i++) {
      const h = hashCell(Math.floor(x[i] * invCell), Math.floor(y[i] * invCell), Math.floor(z[i] * invCell));
      next[i] = head[h];
      head[h] = i;
    }
  }

  _wake(i) {
    if (!this.awake[i]) {
      this.awake[i] = 1;
      this.awakeCount++;
    }
    this.still[i] = 0;
  }

  /** Nullstiller alle baller tilbake til utgangsposisjonene. */
  reset() {
    this.x.set(this.rx);
    this.y.set(this.ry);
    this.z.set(this.rz);
    this.vx.fill(0);
    this.vy.fill(0);
    this.vz.fill(0);
    this.awake.fill(0);
    this.still.fill(0);
    this.awakeCount = 0;
    this.dirtyChunks.fill(1);
    this._rebuildGrid();
  }

  /** Spillerens kropp (beina) dytter, sparker og vekker baller både i bingen og på gulvet. */
  pushPlayer(px, py, pz, pvx = 0, pvy = 0, pvz = 0, bodyR = 0.32) {
    if (!this.n) return;
    const { head, next, x, y, z, vx, vy, vz, r, invCell } = this;
    const reach = bodyR + r;
    const r2 = reach * reach;
    const speed = Math.hypot(pvx, pvz);
    const ix0 = Math.floor((px - reach) * invCell), ix1 = Math.floor((px + reach) * invCell);
    const iy0 = Math.floor((py - 0.4) * invCell), iy1 = Math.floor((py + 1.0) * invCell);
    const iz0 = Math.floor((pz - reach) * invCell), iz1 = Math.floor((pz + reach) * invCell);

    for (let iz = iz0; iz <= iz1; iz++) {
      for (let iy = iy0; iy <= iy1; iy++) {
        for (let ix = ix0; ix <= ix1; ix++) {
          for (let i = head[hashCell(ix, iy, iz)]; i >= 0; i = next[i]) {
            const dy = y[i] - py;
            if (dy < -0.35 || dy > 0.95) continue;
            const dx = x[i] - px;
            const dz = z[i] - pz;
            const d2 = dx * dx + dz * dz;
            if (d2 >= r2) continue;
            const dist = Math.sqrt(d2);
            const nx = dist > 1e-4 ? dx / dist : Math.cos(i * 1.7);
            const nz = dist > 1e-4 ? dz / dist : Math.sin(i * 1.7);
            const pen = reach - dist;
            this._wake(i);
            x[i] += nx * pen * 0.95;
            z[i] += nz * pen * 0.95;
            const kick = 0.9 + speed * 0.85;
            vx[i] = vx[i] * 0.4 + nx * kick + pvx * 0.65;
            vz[i] = vz[i] * 0.4 + nz * kick + pvz * 0.65;
            vy[i] = Math.max(vy[i], 0.45 + speed * 0.32 + Math.max(0, -pvy) * 0.35);
            this.dirtyChunks[this.chunk[i]] = 1;
            this.clatter = Math.max(this.clatter, Math.min(1, 0.25 + speed * 0.25));
          }
        }
      }
    }
  }

  /** Plask (hopp / landing fra sklie): sender ballene rundt (sx, sz) utover og oppover. */
  splash(sx, sz, strength = 1.4) {
    if (!this.n) return;
    const { head, next, x, y, z, vx, vy, vz, invCell } = this;
    const reach = 0.85 + Math.min(0.6, strength * 0.25);
    const r2 = reach * reach;
    const ix0 = Math.floor((sx - reach) * invCell), ix1 = Math.floor((sx + reach) * invCell);
    const iy0 = Math.floor((PIT_BED - 0.1) * invCell), iy1 = Math.floor(0.8 * invCell);
    const iz0 = Math.floor((sz - reach) * invCell), iz1 = Math.floor((sz + reach) * invCell);

    for (let iz = iz0; iz <= iz1; iz++) {
      for (let iy = iy0; iy <= iy1; iy++) {
        for (let ix = ix0; ix <= ix1; ix++) {
          for (let i = head[hashCell(ix, iy, iz)]; i >= 0; i = next[i]) {
            const dx = x[i] - sx;
            const dz = z[i] - sz;
            const d2 = dx * dx + dz * dz;
            if (d2 >= r2) continue;
            const dist = Math.sqrt(d2);
            const f = (1 - dist / reach) * Math.min(2.2, strength);
            const nx = dist > 1e-4 ? dx / dist : Math.cos(i * 2.3);
            const nz = dist > 1e-4 ? dz / dist : Math.sin(i * 2.3);
            this._wake(i);
            vx[i] += nx * (1.8 * f);
            vz[i] += nz * (1.8 * f);
            vy[i] += (1.6 + (i % 5) * 0.18) * f;
            this.dirtyChunks[this.chunk[i]] = 1;
            this.clatter = Math.max(this.clatter, Math.min(1, f * 0.7));
          }
        }
      }
    }
  }

  /** Ett fysikksteg (dt i sekunder). Returnerer clatter-styrke (0–1). */
  step(dt) {
    this.clatter *= 0.5;
    if (dt <= 0 || this.awakeCount === 0) return this.clatter;
    const h = Math.min(dt, 1 / 30);
    const { n, x, y, z, vx, vy, vz, awake, still, r, d, invCell } = this;
    const d2Max = d * d;

    // 1. Integrer våkne baller.
    this.supported.fill(0);
    for (let i = 0; i < n; i++) {
      if (!awake[i]) continue;
      vy[i] -= GRAVITY * h;
      vx[i] *= AIR_DAMP;
      vy[i] *= AIR_DAMP;
      vz[i] *= AIR_DAMP;
      x[i] += vx[i] * h;
      y[i] += vy[i] * h;
      z[i] += vz[i] * h;
      this.dirtyChunks[this.chunk[i]] = 1;
    }

    this._rebuildGrid();

    // 2. Kule-mot-kule PBD-kollisjoner (2 iterasjoner for stabil stabling).
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < n; i++) {
        if (!awake[i]) continue;
        const cx = Math.floor(x[i] * invCell);
        const cy = Math.floor(y[i] * invCell);
        const cz = Math.floor(z[i] * invCell);
        for (let dz = -1; dz <= 1; dz++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              for (let j = this.head[hashCell(cx + dx, cy + dy, cz + dz)]; j >= 0; j = this.next[j]) {
                if (j === i || (awake[j] && j < i)) continue;
                const ox = x[j] - x[i], oy = y[j] - y[i], oz = z[j] - z[i];
                const dist2 = ox * ox + oy * oy + oz * oz;
                if (dist2 >= d2Max || dist2 < 1e-8) continue;
                const dist = Math.sqrt(dist2);
                const pen = d - dist;
                const nx = ox / dist, ny = oy / dist, nz = oz / dist;
                const rvx = vx[j] - vx[i], rvy = vy[j] - vy[i], rvz = vz[j] - vz[i];
                const vn = rvx * nx + rvy * ny + rvz * nz;

                // Marker støtte når en ball hviler oppå en annen (så øverste lag også sovner).
                if (ny < -0.35) this.supported[i] = 1;
                else if (ny > 0.35) this.supported[j] = 1;

                // Vekk sovende nabo hvis støtet er tydelig.
                if (!awake[j] && (pen > 0.012 || vn < -0.32)) this._wake(j);
                const wj = awake[j] ? 0.5 : 0;
                const wi = 1 - wj;
                x[i] -= nx * pen * wi;
                y[i] -= ny * pen * wi;
                z[i] -= nz * pen * wi;
                if (wj > 0) {
                  x[j] += nx * pen * wj;
                  y[j] += ny * pen * wj;
                  z[j] += nz * pen * wj;
                  this.dirtyChunks[this.chunk[j]] = 1;
                }
                if (iter === 0 && vn < 0) {
                  const rest = -vn < 0.75 ? 0 : BOUNCE; // rolig hvilekontakt spretter ikke
                  const imp = -(1 + rest) * vn * (wj > 0 ? 0.5 : 1);
                  vx[i] -= nx * imp;
                  vy[i] -= ny * imp;
                  vz[i] -= nz * imp;
                  if (wj > 0) {
                    vx[j] += nx * imp;
                    vy[j] += ny * imp;
                    vz[j] += nz * imp;
                  }
                  if (-vn > 0.8) this.clatter = Math.max(this.clatter, Math.min(1, (-vn - 0.6) * 0.25));
                }
              }
            }
          }
        }
      }
    }

    // 3. Gulv, bingekant, vegger og soving.
    for (let i = 0; i < n; i++) {
      if (!awake[i]) continue;
      const grounded = this._worldCollide(i) || this.supported[i] === 1;
      if (this.supported[i]) {
        if (vy[i] < 0 && vy[i] > -0.4) vy[i] = 0;
        vx[i] *= 0.9;
        vz[i] *= 0.9;
      }
      const v2 = vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i];
      if (grounded && v2 < SLEEP_V2 * 2) {
        if (++still[i] >= SLEEP_FRAMES) {
          vx[i] = vy[i] = vz[i] = 0;
          awake[i] = 0;
          this.awakeCount--;
        }
      } else {
        still[i] = 0;
      }
    }

    return this.clatter;
  }

  _worldCollide(i) {
    const { level, x, y, z, vx, vy, vz, r } = this;
    const cx = Math.floor(x[i]);
    const cz = Math.floor(z[i]);
    const tile = getTile(level, cx, cz);
    const isPit = tile === TILE.WATER;
    const minY = (isPit ? PIT_BED : floorAt(level, cx, cz)) + r;
    let grounded = false;

    if (y[i] <= minY) {
      y[i] = minY;
      if (vy[i] < -0.5) vy[i] = -vy[i] * BOUNCE;
      else { vy[i] = 0; grounded = true; }
      vx[i] *= FLOOR_FRIC;
      vz[i] *= FLOOR_FRIC;
    }

    // Sjekk fire naboruter for vegger eller bingekant (hvis ballen er under gulvnivået ved kanten).
    const solidAt = (nx, nz) => {
      const t = getTile(level, nx, nz);
      if (t === TILE.WALL || t === TILE.PILLAR) return true;
      if (isPit && t !== TILE.WATER && y[i] - r < floorAt(level, nx, nz) - 0.03) return true;
      return false;
    };
    const lx = x[i] - cx;
    const lz = z[i] - cz;
    if (lx < r && solidAt(cx - 1, cz)) { x[i] = cx + r; if (vx[i] < 0) vx[i] = -vx[i] * WALL_BOUNCE; }
    else if (lx > 1 - r && solidAt(cx + 1, cz)) { x[i] = cx + 1 - r; if (vx[i] > 0) vx[i] = -vx[i] * WALL_BOUNCE; }
    if (lz < r && solidAt(cx, cz - 1)) { z[i] = cz + r; if (vz[i] < 0) vz[i] = -vz[i] * WALL_BOUNCE; }
    else if (lz > 1 - r && solidAt(cx, cz + 1)) { z[i] = cz + 1 - r; if (vz[i] > 0) vz[i] = -vz[i] * WALL_BOUNCE; }
    return grounded;
  }
}
